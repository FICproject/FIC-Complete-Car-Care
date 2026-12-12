import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  INITIAL_CUSTOMER,
  INITIAL_VEHICLES,
  INITIAL_BOOKINGS,
  INITIAL_INVOICES,
  INITIAL_NOTIFICATIONS,
  INITIAL_REVIEWS,
  INITIAL_TICKETS,
} from '../data/mockData';

const CustomerContext = createContext(null);

export function CustomerProvider({ children }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [customer, setCustomer] = useState(INITIAL_CUSTOMER);
  const [vehicles, setVehicles] = useState(INITIAL_VEHICLES);
  const [bookings, setBookings] = useState(INITIAL_BOOKINGS);
  const [invoices, setInvoices] = useState(INITIAL_INVOICES);
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);
  const [reviews, setReviews] = useState(INITIAL_REVIEWS);
  const [tickets, setTickets] = useState(INITIAL_TICKETS);
  const [selectedCenterId, setSelectedCenterId] = useState('ctr-1');
  const [liveCatalog, setLiveCatalog] = useState([]);

  useEffect(() => {
    const base = import.meta.env.VITE_API_URL || '/api/v1';
    fetch(`${base}/public/catalog`)
      .then((r) => r.json())
      .then((res) => {
        if (res?.success && Array.isArray(res.data)) {
          setLiveCatalog(res.data);
        }
      })
      .catch(() => {});
  }, []);

  const addNotification = (title, message, type = 'info') => {
    setNotifications((prev) => [
      { id: `not-${Date.now()}`, title, message, date: 'Just now', read: false, type },
      ...prev,
    ]);
  };

  const login = (emailOrMobile) => {
    if (emailOrMobile) {
      setCustomer((prev) => ({
        ...prev,
        email: emailOrMobile.includes('@') ? emailOrMobile : prev.email,
      }));
    }
    setIsAuthenticated(true);
  };

  const register = (data) => {
    setCustomer((prev) => ({
      ...prev,
      name: data.name || prev.name,
      email: data.email || prev.email,
      mobile: data.mobile || prev.mobile,
      avatarInitials: (data.name || prev.name)
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2),
    }));
    setIsAuthenticated(true);
    addNotification('Welcome to CCCP', 'Your customer account has been created successfully.', 'booking');
  };

  const logout = () => setIsAuthenticated(false);
  const updateProfile = (updates) => setCustomer((prev) => ({ ...prev, ...updates }));

  const addVehicle = (vehicle) => {
    const newVehicle = {
      ...vehicle,
      id: `veh-${Date.now()}`,
      image:
        vehicle.image ||
        'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=800&q=80',
    };
    setVehicles((prev) => [newVehicle, ...prev]);
    addNotification('Vehicle Added', `${vehicle.brand} ${vehicle.model} (${vehicle.regNumber}) added.`, 'info');
    return newVehicle;
  };

  const updateVehicle = (id, updates) =>
    setVehicles((prev) => prev.map((v) => (v.id === id ? { ...v, ...updates } : v)));

  const deleteVehicle = (id) => setVehicles((prev) => prev.filter((v) => v.id !== id));

  const createBooking = (bookingData) => {
    const newId = `BK-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const newBooking = {
      id: newId,
      ...bookingData,
      status: 'Confirmed',
      currentStageIndex: 0,
      technician: {
        name: 'Rajesh Kumar',
        experience: '8 Years',
        specialization: 'Periodic & General Service',
        phone: '+91 98450 11223',
      },
      paymentStatus: 'Pending',
      lastUpdated: 'Just now',
      additionalRepairs: [],
    };
    setBookings((prev) => [newBooking, ...prev]);
    addNotification('Booking Confirmed', `Booking ${newId} confirmed for ${bookingData.date}.`, 'booking');
    return newBooking;
  };

  const cancelBooking = (bookingId) => {
    setBookings((prev) =>
      prev.map((b) => (b.id === bookingId ? { ...b, status: 'Cancelled', lastUpdated: 'Just now' } : b))
    );
    addNotification('Booking Cancelled', `Booking ${bookingId} has been cancelled.`, 'booking');
  };

  const rescheduleBooking = (bookingId, newDate, newTimeSlot) => {
    setBookings((prev) =>
      prev.map((b) =>
        b.id === bookingId ? { ...b, date: newDate, timeSlot: newTimeSlot, lastUpdated: 'Just now' } : b
      )
    );
    addNotification('Booking Rescheduled', `Booking ${bookingId} rescheduled to ${newDate} (${newTimeSlot}).`, 'booking');
  };

  const handleAdditionalRepair = (bookingId, repairId, decision) => {
    setBookings((prev) =>
      prev.map((b) => {
        if (b.id !== bookingId) return b;
        const updatedRepairs = b.additionalRepairs.map((r) =>
          r.id === repairId ? { ...r, status: decision } : r
        );
        const addedCost =
          decision === 'Approved'
            ? b.additionalRepairs.find((r) => r.id === repairId)?.estimatedCost || 0
            : 0;
        return {
          ...b,
          additionalRepairs: updatedRepairs,
          totalAmount: b.totalAmount + addedCost,
          lastUpdated: 'Just now',
        };
      })
    );
    addNotification(`Additional Repair ${decision}`, `You ${decision.toLowerCase()} the repair estimate for ${bookingId}.`, 'approval');
  };

  const markBookingPaid = (bookingId, method) => {
    const target = bookings.find((b) => b.id === bookingId);
    setBookings((prev) =>
      prev.map((b) => (b.id === bookingId ? { ...b, paymentStatus: 'Paid', lastUpdated: 'Just now' } : b))
    );
    if (target) {
      const newInv = {
        id: `INV-2026-${Math.floor(1000 + Math.random() * 9000)}`,
        bookingId: target.id,
        vehicleLabel: target.vehicleLabel,
        serviceDate: target.date,
        centerName: target.centerName,
        labourCharges: Math.round(target.charges * 0.6),
        partsCharges: Math.round(target.charges * 0.4),
        discounts: target.discount,
        taxes: target.taxes,
        totalAmount: target.totalAmount,
        paymentStatus: 'Paid',
        paymentMethod: method,
      };
      setInvoices((prev) => [newInv, ...prev]);
      addNotification('Payment Successful', `Payment of ₹${target.totalAmount} for ${bookingId} completed via ${method}.`, 'invoice');
    }
  };

  const markNotificationRead = (id) =>
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  const markAllNotificationsRead = () => setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  const clearNotifications = () => setNotifications([]);
  const addReview = (review) =>
    setReviews((prev) => [{ ...review, id: `rev-${Date.now()}`, date: new Date().toISOString().split('T')[0] }, ...prev]);
  const addTicket = (ticket) => {
    const newTkt = {
      ...ticket,
      id: `TKT-2026-${Math.floor(100 + Math.random() * 900)}`,
      status: 'Open',
      date: new Date().toISOString().split('T')[0],
      response: 'Our customer care team has received your ticket and will respond within 4 business hours.',
    };
    setTickets((prev) => [newTkt, ...prev]);
    return newTkt;
  };

  return (
    <CustomerContext.Provider
      value={{
        isAuthenticated,
        customer,
        vehicles,
        bookings,
        invoices,
        notifications,
        reviews,
        tickets,
        selectedCenterId,
        setSelectedCenterId,
        login,
        register,
        logout,
        updateProfile,
        addVehicle,
        updateVehicle,
        deleteVehicle,
        createBooking,
        cancelBooking,
        rescheduleBooking,
        handleAdditionalRepair,
        markBookingPaid,
        markNotificationRead,
        markAllNotificationsRead,
        clearNotifications,
        addReview,
        addTicket,
      }}
    >
      {children}
    </CustomerContext.Provider>
  );
}

export function useCustomer() {
  const ctx = useContext(CustomerContext);
  if (!ctx) throw new Error('useCustomer must be used inside CustomerProvider');
  return ctx;
}
