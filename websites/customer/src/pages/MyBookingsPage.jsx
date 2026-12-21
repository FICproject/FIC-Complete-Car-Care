import React, { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import {
  Calendar,
  Clock,
  MapPin,
  Car,
  Search,
  Eye,
  Trash2,
  X,
  CheckCircle2,
  AlertTriangle,
  Download,
  Star,
  RefreshCw,
  Wrench,
  CreditCard,
  FileText,
  Navigation,
} from 'lucide-react';
import { useCustomer } from '../context/CustomerContext';

const STATUS_TABS = [
  'All',
  'Upcoming',
  'Pending',
  'Confirmed',
  'In Progress',
  'Completed',
  'Cancelled',
];

const TRACKING_STAGES = [
  'Booking Confirmed',
  'Vehicle Received',
  'Service in Progress',
  'Quality Inspection',
  'Ready for Delivery',
  'Service Completed',
];

function getStageIndex(status) {
  switch (status) {
    case 'Pending':
      return 0;
    case 'Confirmed':
      return 1;
    case 'In Progress':
    case 'Waiting for Approval':
      return 2;
    case 'Quality Inspection':
      return 3;
    case 'Ready for Delivery':
      return 4;
    case 'Completed':
      return 5;
    default:
      return 0;
  }
}

function getStatusBadgeClass(status) {
  switch (status) {
    case 'Confirmed':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    case 'Pending':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'In Progress':
    case 'Waiting for Approval':
      return 'bg-purple-50 text-purple-700 border-purple-200';
    case 'Completed':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'Cancelled':
      return 'bg-red-50 text-[#E5091B] border-red-200';
    default:
      return 'bg-neutral-100 text-neutral-700 border-neutral-200';
  }
}

export default function MyBookingsPage() {
  const { bookings, setBookings, syncCustomerData, emergencyRequests, vehicles, updateBooking, deleteBooking } = useCustomer();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = STATUS_TABS.includes(searchParams.get('tab')) ? searchParams.get('tab') : 'All';

  const [activeTab, setActiveTab] = useState(initialTab);
  const [bookingTypeFilter, setBookingTypeFilter] = useState('All Bookings');
  const [searchId, setSearchId] = useState('');
  const [vehicleFilter, setVehicleFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('');

  const [detailBooking, setDetailBooking] = useState(null);
  const [cancelModal, setCancelModal] = useState(null);
  const [cancelReasonType, setCancelReasonType] = useState('Change of plans');
  const [cancelReasonNote, setCancelReasonNote] = useState('');
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    const bid = searchParams.get('bookingId');
    if (bid && bookings.length > 0) {
      const match = bookings.find((b) => b.id === bid || b._id === bid || b.bookingCode === bid);
      if (match) setDetailBooking(match);
    }
  }, [searchParams, bookings]);
  const [rescheduleBooking, setRescheduleBooking] = useState(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleTime, setRescheduleTime] = useState('10:00 AM');
  const [cancelBooking, setCancelBooking] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [rateBooking, setRateBooking] = useState(null);
  const [rating, setRating] = useState(5);
  const [feedback, setFeedback] = useState('');
  const [payRemainingBooking, setPayRemainingBooking] = useState(null);
  const [payRemainingMethod, setPayRemainingMethod] = useState('UPI');
  const [payingRemaining, setPayingRemaining] = useState(false);
  const [toast, setToast] = useState(location.state?.toast || '');

  const handlePayRemaining = async () => {
    if (!payRemainingBooking) return;
    setPayingRemaining(true);
    const total = Number(payRemainingBooking.totalAmount || payRemainingBooking.amount || 0);
    const remaining = Number(payRemainingBooking.balanceDue ?? payRemainingBooking.remainingAmount ?? 0);
    const txnId = `TXN-BAL-${Date.now()}`;
    const paidAt = new Date().toISOString();
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    try {
      const targetId = payRemainingBooking._id || payRemainingBooking.id;
      const token =
        localStorage.getItem('cccp_customer_token') ||
        localStorage.getItem('cccp_token') ||
        localStorage.getItem('token');
      const res = await fetch(`/api/v1/bookings/${targetId}`, {
        method: 'PATCH',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          advancePaid: total,
          paidAmount: total,
          balanceDue: 0,
          remainingAmount: 0,
          paymentMethod: payRemainingMethod,
          paymentStatus: 'Paid',
          transactionId: txnId,
          finalPaidAt: paidAt,
        }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        console.error('Failed to persist remaining payment:', res.status, errData);
      } else if (typeof syncCustomerData === 'function') {
        syncCustomerData();
      }
    } catch {
      // fallback to local state update (handles timeouts/network errors cleanly)
    } finally {
      clearTimeout(timeoutId);
      setPayingRemaining(false);
    }
    const paymentPatch = {
      advancePaid: total,
      paidAmount: total,
      balanceDue: 0,
      remainingAmount: 0,
      paymentMethod: payRemainingMethod,
      paymentStatus: 'Paid',
      transactionId: txnId,
      finalPaidAt: paidAt,
    };
    if (typeof updateBooking === 'function') {
      updateBooking(payRemainingBooking.id, paymentPatch);
    }
    try {
      const stored = JSON.parse(localStorage.getItem('cccp_paid_bookings_v1') || '{}');
      stored[payRemainingBooking.id] = paymentPatch;
      if (payRemainingBooking._id) stored[payRemainingBooking._id] = paymentPatch;
      localStorage.setItem('cccp_paid_bookings_v1', JSON.stringify(stored));
    } catch {
      // ignore storage errors
    }
    if (typeof setBookings === 'function') {
      setBookings((prev) =>
        prev.map((b) =>
          b.id === payRemainingBooking.id || b._id === payRemainingBooking._id
            ? { ...b, ...paymentPatch }
            : b
        )
      );
    }
    if (detailBooking?.id === payRemainingBooking.id) {
      setDetailBooking((prev) => (prev ? { ...prev, ...paymentPatch } : null));
    }
    setPayRemainingBooking(null);
    showToast(`Remaining payment of ₹${remaining.toLocaleString('en-IN')} completed!`);
  };

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const mergedBookings = useMemo(() => {
    let paidMap = {};
    try {
      paidMap = JSON.parse(localStorage.getItem('cccp_paid_bookings_v1') || '{}');
    } catch {
      paidMap = {};
    }
    const regular = (bookings || []).map((b) => {
      const override = paidMap[b.id] || paidMap[b._id];
      return {
        ...b,
        ...(override || {}),
        bookingType: b.bookingType || 'regular',
      };
    });
    const emergency = (emergencyRequests || []).map((sos) => ({
      ...sos,
      id: sos.bookingId || sos.id || sos._id,
      bookingType: 'emergency',
      serviceName: sos.serviceType || sos.serviceName || 'Emergency / SOS Assistance',
      vehicleName: sos.vehicleName || sos.vehicle || 'Vehicle',
      regNumber: sos.regNumber || sos.vehicleReg || '',
      date:
        sos.date ||
        (sos.createdAt ? new Date(sos.createdAt).toISOString().slice(0, 10) : ''),
      timeSlot:
        sos.timeSlot ||
        (sos.createdAt
          ? new Date(sos.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          : ''),
      centerName: sos.location || sos.pickupLocation || sos.address || 'Roadside Location',
      status: sos.status || 'Assistance Requested',
      totalAmount: Number(sos.totalAmount || sos.amount || 0),
    }));
    return [...regular, ...emergency].sort((a, b) => {
      const ta = new Date(a.createdAt || a.date || 0).getTime();
      const tb = new Date(b.createdAt || b.date || 0).getTime();
      return tb - ta;
    });
  }, [bookings, emergencyRequests]);

  const stats = useMemo(() => {
    const total = mergedBookings.length;
    const upcoming = mergedBookings.filter((b) => b.status === 'Pending' || b.status === 'Confirmed').length;
    const inProgress = mergedBookings.filter(
      (b) => b.status === 'In Progress' || b.status === 'Waiting for Approval'
    ).length;
    const completed = mergedBookings.filter((b) => b.status === 'Completed' || b.status === 'Assistance Completed').length;
    return { total, upcoming, inProgress, completed };
  }, [mergedBookings]);

  const filteredBookings = useMemo(() => {
    const q = searchId.trim().toLowerCase();
    return mergedBookings.filter((b) => {
      const matchesType =
        bookingTypeFilter === 'All Bookings' ||
        (bookingTypeFilter === 'Regular Services'
          ? b.bookingType !== 'emergency'
          : b.bookingType === 'emergency');
      const matchesTab =
        activeTab === 'All' ||
        (activeTab === 'Upcoming'
          ? b.status === 'Pending' || b.status === 'Confirmed'
          : b.status === activeTab);
      const matchesSearch = !q || (b.id || '').toLowerCase().includes(q);
      const matchesVehicle =
        vehicleFilter === 'All' || b.regNumber === vehicleFilter || b.vehicleId === vehicleFilter;
      const matchesDate = !dateFilter || b.date === dateFilter;
      return matchesType && matchesTab && matchesSearch && matchesVehicle && matchesDate;
    });
  }, [mergedBookings, bookingTypeFilter, activeTab, searchId, vehicleFilter, dateFilter]);

  const handleDownloadInvoice = (b) => {
    const content = [
      `CCCP Complete Car Care - Service Invoice`,
      `Booking ID: ${b.id}`,
      `Date: ${b.date} | Time: ${b.timeSlot || '10:00 AM'}`,
      `Vehicle: ${b.vehicleName || 'Car'} (${b.regNumber || ''})`,
      `Service Center: ${b.centerName || 'CCCP Hub'}`,
      `Services: ${b.serviceName || 'General Service'}`,
      `Estimated / Final Amount: Rs. ${b.amount || 0}`,
      `Payment Status: ${b.paymentStatus || 'Paid'}`,
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `CCCP-Invoice-${b.id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Invoice downloaded for ${b.id}`);
  };

  const handleRescheduleSubmit = (e) => {
    e.preventDefault();
    if (!rescheduleBooking || !rescheduleDate) return;
    if (updateBooking) {
      updateBooking(rescheduleBooking.id, {
        date: rescheduleDate,
        timeSlot: rescheduleTime,
      });
    }
    showToast(`Booking ${rescheduleBooking.id} rescheduled to ${rescheduleDate} (${rescheduleTime}).`);
    setRescheduleBooking(null);
  };

  const handleCancelSubmit = (e) => {
    e.preventDefault();
    if (!cancelBooking) return;
    if (updateBooking) {
      updateBooking(cancelBooking.id, {
        status: 'Cancelled',
        cancellationReason: cancelReason || 'Cancelled by customer',
      });
    }
    showToast(`Booking ${cancelBooking.id} cancelled.`);
    setCancelBooking(null);
    setCancelReason('');
  };

  const handleRateSubmit = (e) => {
    e.preventDefault();
    if (!rateBooking) return;
    if (updateBooking) {
      updateBooking(rateBooking.id, { rating, feedback });
    }
    showToast(`Thank you for rating ${rateBooking.id}!`);
    setRateBooking(null);
    setFeedback('');
  };

  const handleEstimateDecision = (b, approved) => {
    if (updateBooking) {
      updateBooking(b.id, {
        status: approved ? 'In Progress' : 'Cancelled',
        estimateApproved: approved,
      });
    }
    showToast(approved ? `Estimate approved for ${b.id}.` : `Estimate rejected for ${b.id}.`);
  };

  return (
    <div className="bg-[#F5F5F5] min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-14 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#171717]">My Bookings</h1>
            <p className="text-sm text-[#666666] mt-1">
              Track your service appointments, approve estimates, and download invoices.
            </p>
          </div>
          <Link
            to="/book"
            className="inline-flex items-center justify-center gap-2 bg-[#E5091B] text-white px-5 py-2.5 rounded-xl font-bold text-sm hover:bg-[#B80716] transition-colors shadow-sm"
          >
            <Wrench className="w-4 h-4" strokeWidth={1.75} />
            Book a Service
          </Link>
        </div>

        {/* Toast */}
        {toast && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl flex items-center justify-between text-sm font-medium">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" strokeWidth={1.75} />
              {toast}
            </span>
            <button onClick={() => setToast('')} className="text-emerald-600 hover:text-emerald-800">
              <X className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>
        )}

        {/* Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total Bookings', tab: 'All', value: stats.total, color: 'text-[#171717]', bg: 'bg-neutral-100' },
            { label: 'Upcoming Bookings', tab: 'Upcoming', value: stats.upcoming, color: 'text-blue-600', bg: 'bg-blue-50' },
            { label: 'In Progress', tab: 'In Progress', value: stats.inProgress, color: 'text-purple-600', bg: 'bg-purple-50' },
            { label: 'Completed', tab: 'Completed', value: stats.completed, color: 'text-emerald-600', bg: 'bg-emerald-50' },
          ].map((card) => {
            const isSelected = activeTab === card.tab;
            return (
              <button
                key={card.label}
                type="button"
                onClick={() => setActiveTab(card.tab)}
                className={`text-left bg-white rounded-2xl border p-5 cursor-pointer transition-all hover:shadow-md ${
                  isSelected ? 'border-[#E5091B] ring-2 ring-[#E5091B]/15 shadow-sm' : 'border-[#EBEBEB] hover:border-slate-300'
                }`}
              >
                <p className="text-xs font-semibold uppercase tracking-wider text-[#888888]">{card.label}</p>
                <p className={`text-2xl sm:text-3xl font-extrabold mt-1 ${card.color}`}>{card.value}</p>
              </button>
            );
          })}
        </div>

        {/* Filter Tabs & Search */}
        <div className="bg-white rounded-2xl border border-[#EBEBEB] p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {STATUS_TABS.map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${activeTab === tab
                    ? 'bg-[#E5091B] text-white'
                    : 'bg-[#F5F5F5] text-[#555555] hover:bg-[#EBEBEB]'
                    }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {['All Bookings', 'Regular Services', 'Emergency / SOS'].map((type) => (
                <button
                  key={type}
                  onClick={() => setBookingTypeFilter(type)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${bookingTypeFilter === type
                    ? 'bg-[#171717] text-white border-[#171717]'
                    : 'bg-white text-[#555555] border-[#E5E5E5] hover:bg-[#F5F5F5]'
                    }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[#888888] absolute left-3.5 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
              <input
                type="text"
                value={searchId}
                onChange={(e) => setSearchId(e.target.value)}
                placeholder="Search by Booking ID..."
                className="w-full pl-10 pr-4 py-2 border border-[#E5E5E5] rounded-xl text-sm focus:outline-none focus:border-[#E5091B]"
              />
            </div>

            <select
              value={vehicleFilter}
              onChange={(e) => setVehicleFilter(e.target.value)}
              className="px-3.5 py-2 border border-[#E5E5E5] rounded-xl text-sm bg-white focus:outline-none focus:border-[#E5091B]"
            >
              <option value="All">All Vehicles</option>
              {vehicles.map((v) => (
                <option key={v.id} value={v.regNumber}>
                  {v.brand} {v.model} ({v.regNumber})
                </option>
              ))}
            </select>

            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="px-3.5 py-2 border border-[#E5E5E5] rounded-xl text-sm focus:outline-none focus:border-[#E5091B]"
            />
          </div>
        </div>

        {/* Bookings List */}
        {filteredBookings.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#EBEBEB] p-12 text-center">
            <Calendar className="w-12 h-12 text-[#CCCCCC] mx-auto mb-3" strokeWidth={1.75} />
            <h3 className="text-lg font-bold text-[#171717]">No bookings found</h3>
            <p className="text-sm text-[#666666] mt-1 mb-5">
              {bookings.length === 0
                ? 'You have not booked any car service yet. Book your first service in minutes.'
                : 'Try adjusting your status tab, booking ID search, or date filter.'}
            </p>
            <Link
              to="/book"
              className="inline-flex items-center gap-2 bg-[#E5091B] text-white px-5 py-2.5 rounded-xl font-bold text-sm hover:bg-[#B80716]"
            >
              <Wrench className="w-4 h-4" strokeWidth={1.75} />
              Book a Service
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredBookings.map((b) => {
              const matchedVehicle = vehicles.find(
                (v) => v.id === b.vehicleId || v.regNumber === b.regNumber
              );
              const total = Number(b.totalAmount || b.amount || 0);
              const isPaidInFull = ['paid', 'paid in full', 'fully paid'].includes(
                String(b.paymentStatus || '').toLowerCase()
              );
              const paid = isPaidInFull ? total : Number(b.advancePaid ?? b.paidAmount ?? 0);
              const due = isPaidInFull
                ? 0
                : Number(b.balanceDue ?? b.remainingAmount ?? Math.max(0, total - paid));
              const paymentStatus =
                isPaidInFull || (due === 0 && total > 0)
                  ? 'Paid in Full'
                  : paid > 0 && due > 0
                  ? '25% Advance Paid'
                  : b.paymentStatus || 'Pending';

              return (
                <div
                  key={b.id}
                  className="bg-white rounded-2xl border border-[#EBEBEB] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5 hover:shadow-md transition-shadow"
                >
                  <div className="flex flex-col sm:flex-row gap-4 flex-1 min-w-0">
                    <div className="w-full sm:w-28 h-24 rounded-xl bg-[#171717] flex items-center justify-center overflow-hidden shrink-0">
                      {(b.serviceImage || b.services?.[0]?.image || b.service?.image || matchedVehicle?.image) ? (
                        <img
                          src={b.serviceImage || b.services?.[0]?.image || b.service?.image || matchedVehicle?.image}
                          alt={b.serviceName || b.vehicleName || 'Service'}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                      ) : (
                        <Car className="w-10 h-10 text-[#666666]" strokeWidth={1.5} />
                      )}
                    </div>

                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex items-center gap-2 whitespace-nowrap">
                        <span className="text-xs font-extrabold text-[#171717] tracking-wide">{b.id}</span>
                        {b.bookingType === 'emergency' && (
                          <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#E5091B] text-white">
                            Emergency / SOS
                          </span>
                        )}
                        <span
                          className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${getStatusBadgeClass(
                            b.status
                          )}`}
                        >
                          {b.status}
                        </span>
                        <span
                          className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                            paymentStatus === 'Paid in Full' || paymentStatus === 'Paid'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-[#F5F5F5] text-[#555555]'
                          }`}
                        >
                          Payment: {paymentStatus}
                        </span>
                      </div>

                      <h3 className="text-base font-semibold text-slate-900 truncate">
                        {b.vehicleName || `${matchedVehicle?.brand || 'Car'} ${matchedVehicle?.model || ''}`} (
                        {b.regNumber || matchedVehicle?.regNumber || 'N/A'})
                      </h3>

                      <p className="text-sm font-normal text-red-600">
                        {b.serviceName || (Array.isArray(b.services) ? b.services.map((s) => s.name || s.title || s).join(', ') : '') || b.service?.name || 'Car Service'}
                      </p>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#666666] pt-1">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" strokeWidth={1.75} />
                          {b.date} • {b.timeSlot || '10:00 AM'}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" strokeWidth={1.75} />
                          {b.centerName || 'CCCP Service Hub'}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-normal text-slate-600">
                          <CreditCard className="w-3.5 h-3.5" strokeWidth={1.75} />
                          {paid > 0
                            ? `Total: ₹${total.toLocaleString('en-IN')} • Paid: ₹${paid.toLocaleString('en-IN')} (${due === 0 ? '100%' : '25%'}) • Remaining: ₹${due.toLocaleString('en-IN')}`
                            : `₹${total.toLocaleString('en-IN')}`}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Status-Based Actions */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {due > 0 && b.status !== 'Cancelled' && (
                      <button
                        onClick={() => {
                          setPayRemainingMethod(b.paymentMethod || 'UPI');
                          setPayRemainingBooking({ ...b, totalAmount: total, advancePaid: paid, balanceDue: due });
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#E5091B] text-white text-xs font-bold hover:bg-[#C80818] transition-colors"
                      >
                        <CreditCard className="w-3.5 h-3.5" strokeWidth={1.75} />
                        Pay Remaining ₹{due.toLocaleString('en-IN')}
                      </button>
                    )}
                    <button
                      onClick={() => setDetailBooking(b)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E5E5E5] text-xs font-semibold text-[#171717] hover:bg-[#F5F5F5]"
                    >
                      <Eye className="w-3.5 h-3.5" strokeWidth={1.75} />
                      View Details
                    </button>

                    {(b.status === 'Pending' || b.status === 'Confirmed') && (
                      <>
                        {b.status === 'Confirmed' && (
                          <button
                            onClick={() => {
                              setRescheduleBooking(b);
                              setRescheduleDate(b.date || '');
                            }}
                            className="px-3.5 py-2 rounded-xl border border-[#E5E5E5] text-xs font-semibold text-[#171717] hover:bg-[#F5F5F5]"
                          >
                            Reschedule
                          </button>
                        )}
                        <button
                          onClick={() => setCancelBooking(b)}
                          className="px-3.5 py-2 rounded-xl border border-red-200 text-xs font-semibold text-[#E5091B] hover:bg-red-50"
                        >
                          Cancel
                        </button>
                      </>
                    )}

                    {b.status === 'In Progress' && (
                      <Link
                        to={`/track?booking=${b.id}`}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#171717] text-white text-xs font-bold hover:bg-black"
                      >
                        <Navigation className="w-3.5 h-3.5" strokeWidth={1.75} />
                        Track Service
                      </Link>
                    )}

                    {b.status === 'Waiting for Approval' && (
                      <>
                        <button
                          onClick={() => handleEstimateDecision(b, true)}
                          className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700"
                        >
                          Approve Estimate
                        </button>
                        <button
                          onClick={() => handleEstimateDecision(b, false)}
                          className="px-3.5 py-2 rounded-xl border border-red-200 text-xs font-semibold text-[#E5091B] hover:bg-red-50"
                        >
                          Reject
                        </button>
                      </>
                    )}

                    {b.status === 'Completed' && (
                      <button
                        onClick={() => navigate('/book')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#E5091B] text-white text-xs font-bold hover:bg-[#B80716]"
                      >
                        <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.75} />
                        Rebook
                      </button>
                    )}

                    {b.status === 'Cancelled' && (
                      <button
                        onClick={() => navigate('/book')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#E5091B] text-white text-xs font-bold hover:bg-[#B80716]"
                      >
                        <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.75} />
                        Rebook
                      </button>
                    )}

                    <button
                      type="button"
                      title="Delete booking"
                      onClick={() => {
                        if (window.confirm(`Are you sure you want to delete booking ${b.bookingCode || b.id} from your history?`)) {
                          deleteBooking(b._id || b.id);
                        }
                      }}
                      className="p-2 rounded-xl border border-[#E5E5E5] text-slate-400 hover:text-red-600 hover:border-red-200 hover:bg-red-50 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Booking Details Modal */}
      {detailBooking &&
        createPortal(
          (() => {
            const stageIdx = getStageIndex(detailBooking.status);
            const total = Number(detailBooking.totalAmount || detailBooking.amount || 0);
            const subtotal = Number(detailBooking.serviceEstimate || detailBooking.charges || Math.round(total / 1.18) || 0);
            const gst = Number(detailBooking.gstAmount ?? detailBooking.taxes ?? Math.max(0, total - subtotal));
            const paid = Number(detailBooking.advancePaid ?? detailBooking.paidAmount ?? 0);
            const due = Number(detailBooking.balanceDue ?? detailBooking.remainingAmount ?? Math.max(0, total - paid));

            return (
              <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-y-auto">
                <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
                  <div className="sticky top-0 bg-white border-b border-[#EBEBEB] px-6 py-4 flex items-center justify-between">
                    <div>
                      <h2 className="text-xl font-extrabold text-[#171717]">
                        Booking Details — {detailBooking.id}
                      </h2>
                      {(detailBooking.vehicleName || detailBooking.regNumber) && (
                        <p className="text-xs text-[#666666]">
                          {[detailBooking.vehicleName, detailBooking.regNumber ? `(${detailBooking.regNumber})` : ''].filter(Boolean).join(' ')}
                        </p>
                      )}
                    </div>
                    <button
                      onClick={() => {
                        setDetailBooking(null);
                        if (searchParams.has('bookingId')) {
                          searchParams.delete('bookingId');
                          setSearchParams(searchParams, { replace: true });
                        }
                      }}
                      className="p-2 rounded-xl hover:bg-[#F5F5F5] text-[#666666]"
                    >
                      <X className="w-5 h-5" strokeWidth={1.75} />
                    </button>
                  </div>

                  <div className="p-6 space-y-6">
                    {/* 6-Stage Service Tracker */}
                    {detailBooking.status !== 'Cancelled' && (() => {
                      const hasTech = Boolean(detailBooking.assignedTechId?.name || detailBooking.technicianName);
                      const statusLower = String(detailBooking.status || '').toLowerCase();
                      const simpleStep = statusLower.includes('complet') || statusLower.includes('deliver') || statusLower.includes('closed')
                        ? 3
                        : statusLower.includes('progress') || statusLower.includes('working')
                        ? 2
                        : (hasTech || statusLower.includes('assign'))
                        ? 1
                        : 0;
                      const simpleStages = [
                        'Booking Confirmed',
                        'Technician Assigned',
                        'Service In Progress',
                        'Service Completed',
                      ];
                      return (
                        <div className="space-y-4">
                          <div className="bg-[#FAFAFA] border border-[#EBEBEB] rounded-2xl p-4">
                            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#E5091B] mb-4">
                              Booking Status
                            </h3>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                              {simpleStages.map((stage, idx) => {
                                const done = idx <= simpleStep;
                                return (
                                  <div
                                    key={stage}
                                    className={`p-2.5 rounded-xl border text-center ${
                                      done
                                        ? 'bg-red-50/70 border-[#E5091B] text-[#171717]'
                                        : 'bg-white border-[#E5E5E5] text-[#888888]'
                                    }`}
                                  >
                                    <div
                                      className={`w-6 h-6 rounded-full mx-auto mb-1.5 flex items-center justify-center text-[11px] font-bold ${
                                        done ? 'bg-[#E5091B] text-white' : 'bg-[#F0F0F0] text-[#888888]'
                                      }`}
                                    >
                                      {idx + 1}
                                    </div>
                                    <p className="text-[11px] font-semibold leading-tight">{stage}</p>
                                  </div>
                                );
                              })}
                            </div>
                          </div>

                          <div className="p-4 bg-[#FAFAFA] border border-[#EBEBEB] rounded-xl text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="space-y-1.5 flex-1">
                              <p className="font-bold text-[#171717] uppercase tracking-wider">Assigned Technician</p>
                              {(hasTech || statusLower.includes('assign') || statusLower.includes('progress') || statusLower.includes('complet') || statusLower.includes('qc') || Boolean(detailBooking.technicianName || detailBooking.assignedTechnician?.name || detailBooking.assignedTechId?.name || detailBooking.technician?.fullName || detailBooking.technician?.name || detailBooking.technicianId)) ? (
                                <div className="grid sm:grid-cols-2 gap-1.5 text-[#555555]">
                                  <p><strong>Name:</strong> {detailBooking.technicianName || detailBooking.assignedTechnician?.name || detailBooking.assignedTechId?.name || detailBooking.technician?.fullName || detailBooking.technician?.name || 'Workshop Technician'}</p>
                                  <p><strong>Technician ID:</strong> {detailBooking.technicianCode || detailBooking.assignedTechnician?.techCode || detailBooking.assignedTechnician?.id || detailBooking.assignedTechId?.employeeCode || detailBooking.assignedTechId?.techCode || detailBooking.assignedTechId?._id || detailBooking.technicianId || '—'}</p>
                                  {(detailBooking.technicianPhone || detailBooking.assignedTechnician?.phone || detailBooking.assignedTechId?.phone || detailBooking.technician?.phone) && (
                                    <p><strong>Contact:</strong> {detailBooking.technicianPhone || detailBooking.assignedTechnician?.phone || detailBooking.assignedTechId?.phone || detailBooking.technician?.phone}</p>
                                  )}
                                  {detailBooking.technicianSpecialization && (
                                    <p><strong>Specialization:</strong> {detailBooking.technicianSpecialization}</p>
                                  )}
                                  <p><strong>Status:</strong> <span className="text-emerald-700 font-semibold">{statusLower.includes('complet') ? 'Service Completed' : 'Technician Assigned'}</span></p>
                                </div>
                              ) : (
                                <p className="text-amber-700 font-medium">Technician Assignment Pending</p>
                              )}
                            </div>

                            {statusLower.includes('complet') && (
                              <div className="shrink-0">
                                {detailBooking.rating ? (
                                  <div className="px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-right">
                                    <div className="flex items-center justify-end gap-1 text-amber-600 font-bold">
                                      {'★'.repeat(Math.round(Number(detailBooking.rating) || 5))}
                                      <span className="text-amber-900 ml-1">{Number(detailBooking.rating).toFixed(1)}</span>
                                    </div>
                                    {detailBooking.feedback && (
                                      <p className="text-[11px] text-amber-800 mt-0.5 max-w-[200px] truncate">{detailBooking.feedback}</p>
                                    )}
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setRateBooking(detailBooking)}
                                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-amber-200 bg-amber-50 text-xs font-bold text-amber-800 hover:bg-amber-100 transition-colors"
                                  >
                                    <Star className="w-4 h-4 text-amber-600" strokeWidth={1.75} />
                                    Rate Service
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })()}

                    {/* Info Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                      <div className="p-4 bg-[#FAFAFA] rounded-xl space-y-1.5">
                        <p className="font-bold text-[#171717] uppercase tracking-wider">Appointment & Center</p>
                        <p className="text-[#555555]">Date: {detailBooking.date}</p>
                        <p className="text-[#555555]">Time: {detailBooking.timeSlot || '10:00 AM'}</p>
                        <p className="text-[#555555]">Center: {detailBooking.centerName || 'CCCP Service Hub'}</p>
                        <p className="text-[#555555]">Contact: +91 80 4123 9000</p>
                      </div>

                      <div className="p-4 bg-[#FAFAFA] rounded-xl space-y-1.5">
                        <p className="font-bold text-[#171717] uppercase tracking-wider">Cost & Payment</p>
                        <p className="text-[#555555]">Service Estimate: ₹{subtotal.toLocaleString('en-IN')}</p>
                        <p className="text-[#555555]">GST (18%): ₹{gst.toLocaleString('en-IN')}</p>
                        <p className="font-bold text-[#171717]">Total Service Amount: ₹{total.toLocaleString('en-IN')}</p>
                        {paid > 0 && (
                          <p className="text-emerald-700 font-semibold">
                            {paid >= total ? 'Amount Paid (100%)' : 'Advance Paid (25%)'}: ₹{paid.toLocaleString('en-IN')} (Paid via {detailBooking.paymentMethod || 'UPI'})
                          </p>
                        )}
                        <p className="text-[#555555]">
                          Remaining Balance (75% — Pay After Work Completion): ₹{due.toLocaleString('en-IN')}
                        </p>
                        {String(detailBooking.status || '').toLowerCase() === 'cancelled' && total > 0 && (() => {
                          const advPaid = Math.min(paid || Math.round(total * 0.25), Math.round(total * 0.25));
                          const fee = Math.round(advPaid * 0.25);
                          const refund = advPaid - fee;
                          return (
                            <div className="mt-2 pt-2 border-t border-rose-200 bg-rose-50/70 p-3 rounded-lg space-y-1">
                              <p className="text-[11px] font-bold uppercase tracking-wider text-rose-700">Cancellation Refund Breakdown</p>
                              <p className="text-xs text-slate-700 flex justify-between">
                                <span>Advance Paid (25%)</span>
                                <span className="font-semibold text-slate-900">₹{advPaid.toLocaleString('en-IN')}</span>
                              </p>
                              <p className="text-xs text-slate-700 flex justify-between">
                                <span>Processing Fee (25% of Advance)</span>
                                <span className="font-semibold text-rose-700">-₹{fee.toLocaleString('en-IN')}</span>
                              </p>
                              <p className="text-xs font-extrabold text-emerald-700 flex justify-between pt-1 border-t border-rose-200/70">
                                <span>Refund Amount to You</span>
                                <span>₹{refund.toLocaleString('en-IN')}</span>
                              </p>
                            </div>
                          );
                        })()}
                      </div>
                    </div>

                    {detailBooking.notes && (
                      <div className="p-4 bg-[#FAFAFA] rounded-xl text-xs">
                        <p className="font-bold text-[#171717] mb-1">Customer Instructions / Complaints</p>
                        <p className="text-[#555555]">{detailBooking.notes}</p>
                      </div>
                    )}

                    <div className="flex flex-wrap justify-end gap-3 pt-2 border-t border-[#EBEBEB]">
                      {!['Cancelled', 'Customer Cancelled', 'Service Completed', 'Completed'].includes(detailBooking.status) && (
                        <button
                          type="button"
                          onClick={() => {
                            setCancelReasonType('Change of plans');
                            setCancelReasonNote('');
                            setCancelModal(detailBooking);
                            setDetailBooking(null);
                          }}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-red-200 bg-red-50 text-red-700 text-xs font-bold hover:bg-red-100"
                        >
                          Cancel Booking
                        </button>
                      )}
                      {due > 0 && !['Cancelled', 'Customer Cancelled'].includes(detailBooking.status) && (
                        <button
                          onClick={() => {
                            setPayRemainingMethod(detailBooking.paymentMethod || 'UPI');
                            setPayRemainingBooking({ ...detailBooking, totalAmount: total, advancePaid: paid, balanceDue: due });
                          }}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#E5091B] text-white text-xs font-bold hover:bg-[#C80818]"
                        >
                          <CreditCard className="w-4 h-4" strokeWidth={1.75} />
                          Pay Remaining ₹{due.toLocaleString('en-IN')}
                        </button>
                      )}
                      <button
                        onClick={() => handleDownloadInvoice(detailBooking)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#E5E5E5] text-xs font-semibold text-[#171717] hover:bg-[#F5F5F5]"
                      >
                        <Download className="w-4 h-4" strokeWidth={1.75} />
                        Download Invoice
                      </button>
                      <button
                        onClick={() => {
                        setDetailBooking(null);
                        if (searchParams.has('bookingId')) {
                          searchParams.delete('bookingId');
                          setSearchParams(searchParams, { replace: true });
                        }
                      }}
                        className="px-5 py-2 rounded-xl bg-[#171717] text-white text-xs font-bold"
                      >
                        Close
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })(),
          document.body
        )}

      {/* Reschedule Modal */}
      {rescheduleBooking &&
        createPortal(
          <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
            <form onSubmit={handleRescheduleSubmit} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
              <h3 className="text-lg font-extrabold text-[#171717]">
                Reschedule {rescheduleBooking.id}
              </h3>
              <div>
                <label className="block text-xs font-bold text-[#333333] mb-1">New Date</label>
                <input
                  type="date"
                  required
                  value={rescheduleDate}
                  onChange={(e) => setRescheduleDate(e.target.value)}
                  className="w-full px-3.5 py-2 border border-[#E5E5E5] rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#333333] mb-1">Time Slot</label>
                <select
                  value={rescheduleTime}
                  onChange={(e) => setRescheduleTime(e.target.value)}
                  className="w-full px-3.5 py-2 border border-[#E5E5E5] rounded-xl text-sm bg-white"
                >
                  <option>09:00 AM</option>
                  <option>10:00 AM</option>
                  <option>12:00 PM</option>
                  <option>02:00 PM</option>
                  <option>04:00 PM</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRescheduleBooking(null)}
                  className="px-4 py-2 rounded-xl border border-[#E5E5E5] text-xs font-semibold"
                >
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-[#E5091B] text-white text-xs font-bold">
                  Confirm Reschedule
                </button>
              </div>
            </form>
          </div>,
          document.body
        )}

      {/* Cancel Confirmation Modal */}
      {cancelBooking &&
        createPortal(
          <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
            <form onSubmit={handleCancelSubmit} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
              <div className="flex items-center gap-2 text-[#E5091B]">
                <AlertTriangle className="w-5 h-5" strokeWidth={1.75} />
                <h3 className="text-lg font-extrabold text-[#171717]">Cancel Booking {cancelBooking.id}?</h3>
              </div>
              <textarea
                rows={3}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Reason for cancellation (optional)..."
                className="w-full px-3.5 py-2 border border-[#E5E5E5] rounded-xl text-sm"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCancelBooking(null)}
                  className="px-4 py-2 rounded-xl border border-[#E5E5E5] text-xs font-semibold"
                >
                  Keep Booking
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-[#E5091B] text-white text-xs font-bold">
                  Confirm Cancel
                </button>
              </div>
            </form>
          </div>,
          document.body
        )}

      {/* Rate Service Modal */}
      {rateBooking &&
        createPortal(
          <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
            <form onSubmit={handleRateSubmit} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
              <h3 className="text-lg font-extrabold text-[#171717]">Rate Service — {rateBooking.id}</h3>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRating(n)}
                    className={`p-2 rounded-xl border ${rating >= n ? 'border-amber-400 bg-amber-50 text-amber-500' : 'border-[#E5E5E5] text-[#CCCCCC]'
                      }`}
                  >
                    <Star className="w-5 h-5 fill-current" strokeWidth={1.75} />
                  </button>
                ))}
              </div>
              <textarea
                rows={3}
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="Share your service experience..."
                className="w-full px-3.5 py-2 border border-[#E5E5E5] rounded-xl text-sm"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRateBooking(null)}
                  className="px-4 py-2 rounded-xl border border-[#E5E5E5] text-xs font-semibold"
                >
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-[#E5091B] text-white text-xs font-bold">
                  Submit Rating
                </button>
              </div>
            </form>
          </div>,
          document.body
        )}

      {/* Complete Remaining Payment Modal */}
      {payRemainingBooking &&
        createPortal(
          <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-5 shadow-2xl">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-extrabold text-[#171717]">Complete Remaining Payment</h3>
                  <p className="text-xs text-[#666666]">
                    {payRemainingBooking.id} • {payRemainingBooking.serviceName || 'Car Service'}
                  </p>
                </div>
                <button
                  onClick={() => setPayRemainingBooking(null)}
                  className="p-1.5 rounded-xl hover:bg-[#F5F5F5] text-[#666666]"
                >
                  <X className="w-5 h-5" strokeWidth={1.75} />
                </button>
              </div>

              <div className="bg-[#FAFAFA] border border-[#EBEBEB] rounded-xl p-4 space-y-2 text-xs">
                <div className="flex justify-between text-[#555555]">
                  <span>Total Service Amount</span>
                  <span className="font-semibold text-[#171717]">
                    ₹{Number(payRemainingBooking.totalAmount || 0).toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between text-[#555555]">
                  <span>Advance Already Paid</span>
                  <span className="font-semibold text-emerald-700">
                    ₹{Number(payRemainingBooking.advancePaid || 0).toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t border-[#EBEBEB] text-sm font-extrabold text-[#171717]">
                  <span>Remaining Balance Payable Now</span>
                  <span className="text-[#E5091B]">
                    ₹{Number(payRemainingBooking.balanceDue || 0).toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold text-[#171717]">Select Payment Method</p>
                <div className="grid grid-cols-2 gap-2">
                  {['UPI', 'Credit / Debit Card', 'Net Banking', 'Wallets'].map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPayRemainingMethod(method)}
                      className={`px-3 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                        payRemainingMethod === method
                          ? 'border-[#E5091B] bg-red-50/70 text-[#E5091B]'
                          : 'border-[#E5E5E5] text-[#555555] hover:bg-[#F5F5F5]'
                      }`}
                    >
                      {method}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPayRemainingBooking(null)}
                  className="px-4 py-2 rounded-xl border border-[#E5E5E5] text-xs font-semibold text-[#171717]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={payingRemaining}
                  onClick={handlePayRemaining}
                  className="px-5 py-2 rounded-xl bg-[#E5091B] text-white text-xs font-bold hover:bg-[#C80818] disabled:opacity-60"
                >
                  {payingRemaining
                    ? 'Processing...'
                    : `Pay ₹${Number(payRemainingBooking.balanceDue || 0).toLocaleString('en-IN')} Now`}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {cancelModal && createPortal(
        <div className="fixed inset-0 z-[9999] bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl mx-auto">
            <h3 className="text-lg font-bold text-[#171717]">Cancel Booking — {cancelModal.id}</h3>
            <p className="text-xs text-slate-600">Please select a reason for cancelling this service booking.</p>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Reason</label>
                <select
                  value={cancelReasonType}
                  onChange={(e) => setCancelReasonType(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                >
                  <option value="Change of plans">Change of plans</option>
                  <option value="Found another service center">Found another service center</option>
                  <option value="Rescheduling to a different date">Rescheduling to a different date</option>
                  <option value="Booked by mistake">Booked by mistake</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Cancellation Remarks {cancelReasonType === 'Other' ? '*' : '(Optional)'}
                </label>
                <textarea
                  rows={3}
                  value={cancelReasonNote}
                  onChange={(e) => setCancelReasonNote(e.target.value)}
                  placeholder="Enter additional details..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCancelModal(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
              >
                Keep Booking
              </button>
              <button
                type="button"
                disabled={cancelling || (cancelReasonType === 'Other' && !cancelReasonNote.trim())}
                onClick={async () => {
                  setCancelling(true);
                  const fullReason = cancelReasonNote.trim()
                    ? `${cancelReasonType}: ${cancelReasonNote.trim()}`
                    : cancelReasonType;
                  try {
                    const token = localStorage.getItem('cccp_customer_token');
                    const targetId = cancelModal._id || cancelModal.backendId || cancelModal.id;
                    await fetch(`/api/v1/bookings/${targetId}/cancel`, {
                      method: 'PATCH',
                      headers: {
                        'Content-Type': 'application/json',
                        ...(token ? { Authorization: `Bearer ${token}` } : {}),
                      },
                      body: JSON.stringify({ reason: fullReason }),
                    });
                    setDetailBooking((prev) =>
                      prev ? { ...prev, status: 'Customer Cancelled', cancellationReason: fullReason } : prev
                    );
                    setCancelModal(null);
                  } finally {
                    setCancelling(false);
                  }
                }}
                className="px-4 py-2 rounded-xl bg-[#E5091B] text-white text-xs font-bold disabled:opacity-50"
              >
                {cancelling ? 'Cancelling...' : 'Confirm Cancellation'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
