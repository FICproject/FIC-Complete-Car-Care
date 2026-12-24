import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { franchiseRealtime } from '../services/realtime.js';
import { EVENT_GROUPS } from '../../../../packages/shared-core/index.js';

const AUTH_KEY = 'cccp_franchise_auth';
const SESSION_TOKEN_KEY = 'cccp_franchise_session_v2';
const USER_KEY = 'cccp_franchise_user';
const getDashCacheKey = (franchiseId) => `cccp_franchise_dash_${franchiseId || 'default'}`;

function maskAccountNumber(accNo) {
  const digits = String(accNo || '').replace(/\s+/g, '');
  if (!digits) return 'Bank details on file';
  return `A/C •••• ${digits.slice(-4)}`;
}

function buildProfileFromAuth(user, franchise, fallback = {}) {
  const fullAddress = [franchise?.address, franchise?.city, franchise?.state, franchise?.pincode]
    .filter(Boolean)
    .join(', ');
  const bankLabel = franchise?.bankDetails?.accountNumber
    ? `${maskAccountNumber(franchise.bankDetails.accountNumber)}${franchise.bankDetails.ifsc ? ` (${franchise.bankDetails.ifsc})` : ''}`
    : franchise?.bankDetails?.upiId
      ? `UPI: ${franchise.bankDetails.upiId}`
      : fallback.bankAccount || 'Bank details pending';

  return {
    ...fallback,
    id: franchise?._id || user?.franchiseId || fallback.id || '',
    franchiseId: franchise?.franchiseCode || franchise?.applicationRef || user?.franchiseId || fallback.franchiseId || '',
    businessName: franchise?.garageName || fallback.businessName || 'CCCP Service Center',
    ownerName: user?.name || fallback.ownerName || '',
    email: user?.email || fallback.email || '',
    mobile: user?.phone || fallback.mobile || '',
    phone: user?.phone || franchise?.phone || fallback.phone || '',
    address: fullAddress || fallback.address || '',
    city: franchise?.city || fallback.city || '',
    state: franchise?.state || fallback.state || '',
    pincode: franchise?.pincode || fallback.pincode || '',
    operatingHours: franchise?.operatingHours || franchise?.hours || fallback.operatingHours || '08:30 AM - 08:00 PM',
    gstNumber: franchise?.gstin || 'Not Provided',
    bankAccount: bankLabel,
    partnerProfile: franchise?.partnerProfile || fallback.partnerProfile || '',
    kycStatus: franchise?.kycStatus || user?.kycStatus || 'pending',
  };
}

function mapBookingStatusToFranchiseUi(rawStatus) {
  const map = {
    awaiting_payment: 'Pending',
    booked: 'Pending',
    pending: 'Pending',
    confirmed: 'Confirmed',
    assigned: 'Assigned',
    accepted: 'Assigned',
    in_progress: 'In Progress',
    qc_pending: 'QC Pending',
    rework_required: 'QC Rejected',
    qc_approved: 'QC Approved',
    qc_rejected: 'QC Rejected',
    delivered: 'Completed',
    completed: 'Completed',
    cancelled: 'Cancelled',
  };
  return map[rawStatus] || rawStatus || 'Pending';
}

function mapBookingStatusToJobUi(rawStatus) {
  const map = {
    awaiting_payment: { status: 'Pending Payment', progress: 5, reportStatus: 'Pending' },
    booked: { status: 'Pending Review', progress: 10, reportStatus: 'Pending' },
    pending: { status: 'Pending Assignment', progress: 10, reportStatus: 'Pending' },
    confirmed: { status: 'Pending Assignment', progress: 15, reportStatus: 'Pending' },
    assigned: { status: 'Assigned', progress: 30, reportStatus: 'Pending' },
    accepted: { status: 'Accepted', progress: 40, reportStatus: 'Pending' },
    in_progress: { status: 'In Progress', progress: 60, reportStatus: 'In Progress' },
    qc_pending: { status: 'Pending Verification', progress: 85, reportStatus: 'Submitted' },
    rework_required: { status: 'In Progress', progress: 70, reportStatus: 'Corrections Requested' },
    qc_rejected: { status: 'In Progress', progress: 70, reportStatus: 'Corrections Requested' },
    qc_approved: { status: 'QC Approved', progress: 95, reportStatus: 'Approved' },
    delivered: { status: 'Closed', progress: 100, reportStatus: 'Approved' },
    completed: { status: 'Closed', progress: 100, reportStatus: 'Approved' },
    cancelled: { status: 'Cancelled', progress: 0, reportStatus: 'Cancelled' },
  };
  return map[rawStatus] || { status: 'Pending Assignment', progress: 15, reportStatus: 'Pending' };
}

function normalizeServerBooking(b) {
  let dateStr = b.scheduledDate || '';
  let timeStr = b.timeSlot || '';
  if (!dateStr && b.scheduledSlot) {
    const parsed = new Date(b.scheduledSlot);
    if (!Number.isNaN(parsed.getTime())) {
      dateStr = parsed.toISOString().split('T')[0];
      if (!timeStr) timeStr = parsed.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
    } else if (!timeStr) {
      timeStr = String(b.scheduledSlot);
    }
  }
  if (!dateStr) {
    dateStr = b.createdAt ? String(b.createdAt).split('T')[0] : new Date().toISOString().split('T')[0];
  }
  if (!timeStr) timeStr = '10:00 AM';

  const snap = b.vehicleSnapshot || {};
  const vehicleMake = snap.make || b.vehicleId?.make || b.vehicle?.make || '';
  const vehicleModel = snap.model || b.vehicleId?.model || b.vehicle?.model || b.vehicleModel || 'Vehicle';
  const regNo = snap.registrationNumber || b.vehicleRegNo || b.vehicleId?.registrationNumber || b.vehicleId?.regNumber || b.vehicle?.regNumber || 'Unregistered';
  const serviceName =
    b.serviceName ||
    b.servicePackage?.serviceName ||
    (Array.isArray(b.serviceIds) && b.serviceIds.length > 0
      ? b.serviceIds.map((s) => (typeof s === 'object' ? s.name : s)).join(', ')
      : 'General Car Service');

  const total = Number(b.totalAmount || b.price || b.baseAmount || 0);
  const advancePaid = Number(b.advancePaid ?? b.paidAmount ?? 0);
  const balanceDue = Number(
    b.balanceDue ?? b.remainingAmount ?? Math.max(0, total - advancePaid)
  );

  return {
    id: b.bookingCode || b._id,
    backendId: b._id,
    customerName: b.customerId?.name || b.customerName || 'Customer',
    mobile: b.customerId?.phone || b.customerPhone || '—',
    email: b.customerId?.email || b.customerEmail || '—',
    vehicleBrand: vehicleMake,
    vehicleModel,
    regNumber: regNo,
    fuelType: snap.fuelType || b.vehicleId?.fuelType || 'Petrol',
    serviceCategory: serviceName,
    serviceName,
    complaint: b.notes || b.customerNotes || b.complaint || 'Standard scheduled service',
    date: dateStr,
    time: timeStr,
    location: b.franchiseId?.garageName || 'Assigned Workshop',
    deliveryMode: b.serviceMode || b.deliveryMode || 'shop_visit',
    pincode: b.servicePincode || b.franchiseId?.pincode || '',
    pickupAddress: b.serviceAddress || b.pickupAddress || '',
    amount: total,
    totalAmount: total,
    advancePaid,
    paidAmount: advancePaid,
    balanceDue,
    paymentStatus: b.paymentStatus || 'Pending',
    paymentMethod: b.paymentMethod || 'UPI',
    status: mapBookingStatusToFranchiseUi(b.status),
    rawStatus: b.status || 'booked',
    technicianId: b.assignedTechId?._id || b.assignedTechId || b.technicianId?._id || b.technicianId || '',
    technicianName: b.assignedTechId?.name || b.technicianId?.name || b.technicianName || '',
    technicianCode: b.assignedTechId?.employeeCode || b.assignedTechId?.techCode || b.technicianId?.techCode || b.technicianCode || '',
    technicianPhone: b.assignedTechId?.phone || b.technicianId?.phone || b.technicianPhone || '',
    estimates: Array.isArray(b.estimates) ? b.estimates : [],
    completionPhotos: Array.isArray(b.completionPhotos) ? b.completionPhotos : [],
    completionNotes: b.completionNotes || '',
    techPayoutAmount: Number(b.techPayoutAmount || 0),
    techPayoutStatus: b.techPayoutStatus || 'pending',
    qcStatus: b.qcStatus || 'not_started',
    qcNotes: b.serviceSupRemarks || b.qcNotes || '',
    qcChecklist: b.qcChecklist || {},
    cancellationReason: b.cancellationReason || '',
    createdAt: b.createdAt,
  };
}

function normalizeServerTechnician(u) {
  const accountStatus =
    u.accountStatus || (u.isActive === false ? 'suspended' : 'active');
  const statusLabel =
    accountStatus === 'dismissed'
      ? 'Dismissed'
      : accountStatus === 'suspended'
        ? 'Suspended'
        : 'Active';
  const expText =
    u.experience ||
    (u.experienceYears !== undefined && u.experienceYears !== null
      ? `${u.experienceYears} yrs`
      : '—');
  const isOnDuty = u.isOnDuty !== false;
  return {
    id: u._id,
    _id: u._id,
    code: u.employeeCode || u.techCode || String(u._id).slice(-6).toUpperCase(),
    name: u.name || 'Technician',
    mobile: u.phone || '—',
    email: u.email || '—',
    designation: u.designation || 'Workshop Technician',
    workShift: u.workShift || 'Day (9 AM – 6 PM)',
    skills: Array.isArray(u.skills) ? u.skills : [],
    specialization: u.specialization || (Array.isArray(u.skills) && u.skills.length ? u.skills.join(', ') : 'General & Periodic Maintenance'),
    experience: expText,
    payoutUpiId: u.payoutUpiId || '',
    accountStatus,
    statusReason: u.statusReason || '',
    isActive: u.isActive !== false && accountStatus === 'active',
    isOnDuty,
    availability: accountStatus !== 'active' ? statusLabel : (isOnDuty ? (u.availability || 'Available') : 'Off Duty'),
    status: statusLabel,
    rating: Number(u.rating || 0),
    completedJobs: Number(u.completedJobs || 0),
    assignedJobs: Number(u.assignedJobs || 0),
  };
}

function normalizeServerInventory(item) {
  return {
    id: item._id,
    _id: item._id,
    name: item.productName || item.name || item.partName || 'Spare Part',
    partNo: item.sku || item.partNo || 'SKU-N/A',
    brand: item.brand || 'OEM',
    category: item.category || 'General',
    qty: Number(item.quantity ?? item.stock ?? item.qty ?? 0),
    minQty: Number(item.minStock ?? item.minQty ?? 5),
    price: Number(item.purchasePrice ?? item.unitPrice ?? item.price ?? 0),
    unit: item.unit || 'pcs',
    supplier: item.supplier || 'CCCP Procurement Store',
  };
}

function normalizeEmergency(e) {
  const dt = e.createdAt ? new Date(e.createdAt) : new Date();
  return {
    id: e.ticketCode || e._id,
    backendId: e._id,
    customerName: e.customerName || 'Customer',
    mobile: e.customerPhone || e.mobile || '—',
    email: e.email || '—',
    vehicleBrand: e.vehicleBrand || '',
    vehicleModel: e.vehicleModel || 'Vehicle',
    regNumber: e.vehicleRegNo || e.regNumber || '—',
    vehicleType: e.vehicleType || 'Car',
    serviceCategory: e.issueType || e.serviceCategory || 'Breakdown Assistance',
    problemDescription: e.notes || e.problemDescription || 'Roadside assistance requested.',
    pickupLocation: e.locationText || e.pickupLocation || e.address || '',
    destinationLocation: e.destinationLocation || '',
    locationText: e.locationText || '',
    address: e.locationText || e.address || e.pickupLocation || '',
    district: e.district || '',
    state: e.state || '',
    pincode: e.pincode || '',
    lat: e.latitude ?? e.lat ?? null,
    lng: e.longitude ?? e.lng ?? null,
    date: dt.toISOString().split('T')[0],
    time: dt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
    priority: e.priority || 'High',
    status: e.status || 'pending',
    technicianId: e.assignedTechId?._id || e.assignedTechId || e.technicianId?._id || e.technicianId || '',
    technicianName: e.assignedTechName || e.assignedTechId?.name || e.technicianName || '',
    etaMinutes: e.etaMinutes || null,
    rejectReason: e.rejectReason || '',
  };
}

function normalizeNotification(n) {
  const dt = n.createdAt ? new Date(n.createdAt) : new Date();
  return {
    id: n._id || n.id,
    title: n.title || 'Update',
    message: n.body || n.message || '',
    date: dt.toISOString().split('T')[0],
    createdAt: n.createdAt || new Date().toISOString(),
    read: Boolean(n.isRead ?? n.read),
    to: n.actionPath ? `/franchise${n.actionPath.startsWith('/') ? '' : '/'}${n.actionPath}`.replace('/franchise/franchise', '/franchise') : '/franchise/dashboard',
    category: n.category || n.type || 'general',
  };
}

const INITIAL_DATA = {
  profile: {
    id: '',
    franchiseId: '',
    businessName: '',
    ownerName: '',
    email: '',
    mobile: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    operatingHours: '',
    gstNumber: '',
    bankAccount: '',
    kycStatus: 'pending',
  },
  owner: null,
  garage: null,
  kpis: {
    totalBookings: 0,
    pendingBookings: 0,
    confirmedBookings: 0,
    activeJobs: 0,
    completedJobs: 0,
    cancelledBookings: 0,
    totalTechnicians: 0,
    availableTechnicians: 0,
    totalServices: 0,
    emergencyBookings: 0,
    activeEmergencies: 0,
    revenue: 0,
    collectedAmount: 0,
    pendingPayments: 0,
    storeOrders: 0,
    pendingStoreOrders: 0,
  },
  reports: null,
  services: [],
  technicians: [],
  bookings: [],
  jobs: [],
  emergencyBookings: [],
  inventory: [],
  partsRequests: [],
  externalPurchases: [],
  invoices: [],
  settlements: [],
  storeProducts: [],
  storeOrders: [],
  expenses: [],
  reviews: [],
  notifications: [],
  unreadNotifications: 0,
  centres: [],
  tickets: [],
};

const FranchiseContext = createContext(null);

export function FranchiseProvider({ children }) {
  const [authToken, setAuthToken] = useState(() => {
    try {
      localStorage.removeItem(AUTH_KEY);
      return localStorage.getItem(SESSION_TOKEN_KEY) || sessionStorage.getItem(SESSION_TOKEN_KEY) || '';
    } catch {
      return '';
    }
  });
  const [isAuth, setIsAuth] = useState(() => Boolean(authToken));
  const [loadingAuth, setLoadingAuth] = useState(false);
  const [authUser, setAuthUser] = useState(() => {
    try {
      const saved = localStorage.getItem(USER_KEY) || sessionStorage.getItem(USER_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loadingLive, setLoadingLive] = useState(false);
  const [data, setData] = useState(() => {
    try {
      const fId = authUser?.franchiseId || 'default';
      const cached = localStorage.getItem(getDashCacheKey(fId));
      if (cached) return { ...INITIAL_DATA, ...JSON.parse(cached) };
    } catch {
      // ignore
    }
    return INITIAL_DATA;
  });
  const refreshTimerRef = useRef(null);
  const abortControllerRef = useRef(null);

  const authFetch = useCallback(
    async (url, options = {}) => {
      if (!authToken) throw new Error('Not authenticated');
      const res = await fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
          ...(options.headers || {}),
        },
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.success === false) {
        throw new Error(json.message || `Request failed (${res.status})`);
      }
      return json.data;
    },
    [authToken]
  );

  const refreshLiveData = useCallback(async () => {
    if (!authToken) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;
    setLoadingLive((prev) => prev || !data?.bookings?.length);
    try {
      const results = await Promise.allSettled([
        authFetch('/api/v1/franchise/dashboard-summary', { signal: controller.signal }),
        authFetch('/api/v1/services/franchise', { signal: controller.signal }),
        authFetch('/api/v1/notifications', { signal: controller.signal }),
        authFetch('/api/v1/admin/settlements', { signal: controller.signal }),
        authFetch('/api/v1/store/products', { signal: controller.signal }),
        authFetch('/api/v1/franchise/reports', { signal: controller.signal }),
      ]);
      if (controller.signal.aborted) return;
      const val = (idx, fallback) => (results[idx]?.status === 'fulfilled' ? results[idx].value : fallback);
      const dashboardRaw = val(0, null);
      const servicesRaw = val(1, null);
      const notifRaw = val(2, null);
      const settlementsRaw = val(3, []);
      const storeProdRaw = val(4, []);
      const reportsRaw = val(5, null);

      const bookingsRaw = dashboardRaw?.bookings || [];
      const staffRaw = dashboardRaw?.staff || [];
      const invRaw = dashboardRaw?.inventory || [];
      const emgRaw = dashboardRaw?.emergencies || [];
      const storeOrdersRaw = dashboardRaw?.storeOrders || [];

      const bookingsList = Array.isArray(bookingsRaw)
        ? bookingsRaw
        : (bookingsRaw?.bookings || dashboardRaw?.bookings || []);
      const bookings = bookingsList.map(normalizeServerBooking);
      const jobs = bookings.map((b) => {
        const meta = mapBookingStatusToJobUi(b.rawStatus);
        return {
          id: `JOB-${b.id}`,
          bookingId: b.id,
          backendId: b.backendId,
          vehicle: `${b.vehicleBrand} ${b.vehicleModel} (${b.regNumber})`.trim(),
          customer: b.customerName,
          mobile: b.mobile,
          technicianId: b.technicianId,
          technicianName: b.technicianName,
          service: b.serviceCategory,
          status: meta.status,
          rawStatus: b.rawStatus,
          progress: meta.progress,
          reportStatus: meta.reportStatus,
          estimates: b.estimates,
          qcNotes: b.qcNotes,
          qcStatus: b.qcStatus,
          amount: b.amount,
          date: b.date,
          time: b.time,
        };
      });

      const staffList = Array.isArray(staffRaw) ? staffRaw : (dashboardRaw?.staff || []);
      const technicians = staffList
        .filter((u) => u.role === 'technician')
        .map((u) => {
          const t = normalizeServerTechnician(u);
          const techJobs = bookings.filter((b) => b.technicianId === t.id);
          t.assignedJobs = techJobs.filter((b) => !['completed', 'delivered', 'cancelled'].includes(b.rawStatus)).length;
          t.completedJobs = Math.max(t.completedJobs, techJobs.filter((b) => ['completed', 'delivered'].includes(b.rawStatus)).length);
          return t;
        });

      const inventory = (Array.isArray(invRaw) ? invRaw : []).map(normalizeServerInventory);
      const emergencyBookings = (Array.isArray(emgRaw) ? emgRaw : []).map(normalizeEmergency);
      const settlements = Array.isArray(settlementsRaw) ? settlementsRaw : [];
      const storeProducts = Array.isArray(storeProdRaw) ? storeProdRaw : [];
      const storeOrders = Array.isArray(storeOrdersRaw) ? storeOrdersRaw : [];
      const services = Array.isArray(servicesRaw?.services) ? servicesRaw.services : [];

      const notifItems = Array.isArray(notifRaw?.items)
        ? notifRaw.items.map(normalizeNotification)
        : (Array.isArray(notifRaw) ? notifRaw.map(normalizeNotification) : []);
      const unreadNotifications =
        typeof notifRaw?.unreadCount === 'number'
          ? notifRaw.unreadCount
          : notifItems.filter((n) => !n.read).length;

      const invoices = bookings.map((b) => {
        const subtotal = b.amount || 0;
        const gst = Math.round(subtotal * 0.18);
        return {
          id: `INV-${b.id}`,
          bookingId: b.id,
          customer: b.customerName,
          vehicle: b.regNumber,
          subtotal,
          gst,
          total: subtotal + gst,
          status: ['delivered', 'completed'].includes(b.rawStatus) || String(b.paymentStatus).toUpperCase() === 'PAID' ? 'Paid' : b.advancePaid > 0 ? 'Partial' : 'Pending',
          date: b.date,
          method: b.paymentMethod || 'UPI / Online',
        };
      });

      const franchiseDoc = dashboardRaw?.franchise || servicesRaw?.franchise || null;
      const kpis = dashboardRaw?.kpis || {
        totalBookings: bookings.length,
        pendingBookings: bookings.filter((b) => ['awaiting_payment', 'booked', 'pending'].includes(b.rawStatus)).length,
        confirmedBookings: bookings.filter((b) => b.rawStatus === 'confirmed').length,
        activeJobs: bookings.filter((b) => ['assigned', 'accepted', 'in_progress', 'qc_pending', 'rework_required'].includes(b.rawStatus)).length,
        completedJobs: bookings.filter((b) => ['completed', 'delivered'].includes(b.rawStatus)).length,
        cancelledBookings: bookings.filter((b) => b.rawStatus === 'cancelled').length,
        totalTechnicians: technicians.length,
        availableTechnicians: technicians.filter((t) => t.isActive && t.isOnDuty).length,
        totalServices: services.length,
        emergencyBookings: emergencyBookings.length,
        activeEmergencies: emergencyBookings.filter((e) => !['resolved', 'completed', 'cancelled'].includes(String(e.status).toLowerCase())).length,
        revenue: bookings.reduce((s, b) => (b.rawStatus === 'cancelled' ? s : s + Number(b.amount || 0)), 0),
        collectedAmount: bookings.reduce((s, b) => s + Number(b.advancePaid || 0), 0),
        pendingPayments: bookings.reduce((s, b) => (b.rawStatus === 'cancelled' ? s : s + Number(b.balanceDue || 0)), 0),
        storeOrders: storeOrders.length,
        pendingStoreOrders: storeOrders.filter((o) => ['pending_verification', 'pending', 'processing'].includes(o.status)).length,
      };

      setData((prev) => {
        const next = {
          ...prev,
          garage: franchiseDoc || prev.garage,
          profile: franchiseDoc ? buildProfileFromAuth(authUser, franchiseDoc, prev.profile) : prev.profile,
          centres: franchiseDoc
            ? [
              {
                id: franchiseDoc.franchiseCode || franchiseDoc._id,
                name: franchiseDoc.garageName,
                city: franchiseDoc.city || '',
                capacity: `${franchiseDoc.serviceBays || 4} Bays`,
                hours: franchiseDoc.operatingHours || franchiseDoc.hours || '8:30 AM – 8:00 PM',
                status: franchiseDoc.isActive === false ? 'Inactive' : 'Active',
              },
            ]
            : prev.centres,
          kpis,
          reports: reportsRaw || prev.reports,
          services,
          bookings,
          jobs,
          technicians,
          inventory,
          emergencyBookings,
          invoices,
          settlements,
          storeProducts,
          storeOrders,
          notifications: notifItems,
          unreadNotifications,
        };
        try {
          const fId = franchiseDoc?._id || authUser?.franchiseId || 'default';
          localStorage.setItem(getDashCacheKey(fId), JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    } finally {
      setLoadingLive(false);
    }
  }, [authToken, authFetch, authUser]);

  const scheduleRefresh = useCallback(() => {
    if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
    refreshTimerRef.current = setTimeout(() => {
      refreshLiveData();
    }, 300);
  }, [refreshLiveData]);

  // Real-time WebSocket subscription
  useEffect(() => {
    if (!authToken) {
      franchiseRealtime.disconnect();
      return;
    }
    franchiseRealtime.connect(authToken);
    const unsubs = EVENT_GROUPS.franchise_owner.map((ev) => franchiseRealtime.subscribe(ev, () => scheduleRefresh()));
    unsubs.push(
      franchiseRealtime.subscribe('notification:created', (incoming) => {
        if (incoming && incoming._id && incoming.title) {
          const normalized = normalizeNotification(incoming);
          setData((prev) => {
            if (prev.notifications.some((n) => n.id === normalized.id)) return prev;
            const nextList = [normalized, ...prev.notifications];
            return {
              ...prev,
              notifications: nextList,
              unreadNotifications: nextList.filter((n) => !n.read).length,
            };
          });
          if (
            typeof window !== 'undefined' &&
            'Notification' in window &&
            document.visibilityState === 'hidden' &&
            window.Notification.permission === 'granted'
          ) {
            try {
              new window.Notification(normalized.title, { body: normalized.message || '', tag: String(normalized.id) });
            } catch {
              // ignore unsupported Notification constructor
            }
          }
        }
      })
    );
    unsubs.push(
      franchiseRealtime.subscribe('notification:updated', (payload) => {
        const targetId = payload?._id || payload?.notificationId;
        if (targetId) {
          setData((prev) => {
            const nextList = payload.dismissed || payload.action === 'dismiss'
              ? prev.notifications.filter((n) => n.id !== targetId)
              : prev.notifications.map((n) => (n.id === targetId && (payload.isRead || payload.action === 'read') ? { ...n, read: true } : n));
            return {
              ...prev,
              notifications: nextList,
              unreadNotifications: typeof payload.unreadCount === 'number' ? payload.unreadCount : nextList.filter((n) => !n.read).length,
            };
          });
        } else if (payload?.action === 'read_all' || typeof payload?.unreadCount === 'number') {
          setData((prev) => ({
            ...prev,
            notifications: payload.action === 'read_all' || payload.unreadCount === 0 ? prev.notifications.map((n) => ({ ...n, read: true })) : prev.notifications,
            unreadNotifications: typeof payload.unreadCount === 'number' ? payload.unreadCount : 0,
          }));
        }
      })
    );
    const unsubResync = franchiseRealtime.onResync(() => scheduleRefresh());

    return () => {
      unsubs.forEach((u) => u());
      unsubResync();
      if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
    };
  }, [authToken, scheduleRefresh]);

  useEffect(() => {
    if (!authToken) {
      setIsAuth(false);
      return;
    }
    let cancelled = false;
    refreshLiveData();
    fetch('/api/v1/auth/me/profile', {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then((res) => res.json().then((body) => ({ ok: res.ok, status: res.status, body })))
      .then(({ ok, status, body }) => {
        if (cancelled) return;
        const user = body?.data?.user;
        const franchise = body?.data?.franchise;
        const liveStatus = franchise?.kycStatus || user?.kycStatus;
        const normalizedRole = String(user?.role || '').trim().toLowerCase();
        const isFranchiseRole = ['franchise', 'franchise_owner', 'franchise owner'].includes(normalizedRole);
        if (status === 401 || (ok && body?.success && (!isFranchiseRole || (liveStatus && liveStatus !== 'verified')))) {
          try {
            sessionStorage.removeItem(SESSION_TOKEN_KEY);
            localStorage.removeItem(SESSION_TOKEN_KEY);
            sessionStorage.removeItem(USER_KEY);
            localStorage.removeItem(USER_KEY);
          } catch {
            // ignore
          }
          setAuthToken('');
          setAuthUser(null);
          setIsAuth(false);
          setLoadingAuth(false);
          return;
        }
        if (!ok || !body?.success) {
          setLoadingAuth(false);
          return;
        }
        setAuthUser(user);
        try {
          const serializedUser = JSON.stringify(user);
          localStorage.setItem(USER_KEY, serializedUser);
          sessionStorage.setItem(USER_KEY, serializedUser);
        } catch {
          // ignore
        }
        setIsAuth(true);
        setLoadingAuth(false);
        setData((prev) => ({
          ...prev,
          owner: user,
          garage: franchise || prev.garage,
          profile: buildProfileFromAuth(user, franchise, prev.profile),
          centres: franchise
            ? [
              {
                id: franchise.franchiseCode || franchise._id,
                name: franchise.garageName,
                city: franchise.city || '',
                capacity: `${franchise.serviceBays || 4} Bays`,
                hours: franchise.operatingHours || franchise.hours || '8:30 AM – 8:00 PM',
                status: franchise.isActive === false ? 'Inactive' : 'Active',
              },
            ]
            : prev.centres,
        }));
        refreshLiveData();
      })
      .catch(() => {
        if (!cancelled) {
          setLoadingAuth(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [authToken, refreshLiveData]);

  const login = (authPayload) => {
    const token = authPayload?.token;
    const user = authPayload?.user;
    const franchise = authPayload?.franchise;
    if (!token || !user) return;
    try {
      localStorage.removeItem(AUTH_KEY);
      sessionStorage.setItem(SESSION_TOKEN_KEY, token);
      localStorage.setItem(SESSION_TOKEN_KEY, token);
      const serializedUser = JSON.stringify(user);
      sessionStorage.setItem(USER_KEY, serializedUser);
      localStorage.setItem(USER_KEY, serializedUser);
    } catch {
      // ignore
    }
    setAuthToken(token);
    setAuthUser(user);
    setIsAuth(true);
    setLoadingAuth(false);
    setData((prev) => ({
      ...prev,
      owner: user,
      garage: franchise || prev.garage,
      profile: buildProfileFromAuth(user, franchise, prev.profile),
    }));
  };

  const logout = () => {
    franchiseRealtime.disconnect();
    try {
      localStorage.removeItem(AUTH_KEY);
      sessionStorage.removeItem(SESSION_TOKEN_KEY);
      localStorage.removeItem(SESSION_TOKEN_KEY);
      sessionStorage.removeItem(USER_KEY);
      localStorage.removeItem(USER_KEY);
      const fId = authUser?.franchiseId || 'default';
      localStorage.removeItem(getDashCacheKey(fId));
    } catch {
      // ignore
    }
    setAuthToken('');
    setAuthUser(null);
    setIsAuth(false);
    setLoadingAuth(false);
    setData(INITIAL_DATA);
  };

  const acceptBooking = async (bookingId) => {
    const target = data.bookings.find((b) => b.id === bookingId || b.backendId === bookingId);
    const backendId = target?.backendId || bookingId;
    const res = await authFetch(`/api/v1/bookings/${backendId}/franchise-accept`, {
      method: 'PATCH',
      body: JSON.stringify({}),
    });
    await refreshLiveData();
    return res;
  };

  const rejectBooking = async (bookingId, reason) => {
    const target = data.bookings.find((b) => b.id === bookingId || b.backendId === bookingId);
    const backendId = target?.backendId || bookingId;
    const res = await authFetch(`/api/v1/bookings/${backendId}/reject`, {
      method: 'PATCH',
      body: JSON.stringify({ reason }),
    });
    await refreshLiveData();
    return res;
  };

  const updateBooking = async (id, patch) => {
    const target = data.bookings.find((b) => b.id === id || b.backendId === id);
    const backendId = target?.backendId || id;
    if (patch.technicianId) {
      await authFetch(`/api/v1/bookings/${backendId}/assign`, {
        method: 'PATCH',
        body: JSON.stringify({ technicianId: patch.technicianId }),
      });
      await refreshLiveData();
      return;
    }
    if (patch.status === 'Confirmed' || patch.rawStatus === 'confirmed') {
      await acceptBooking(backendId);
      return;
    }
    if (patch.status === 'Cancelled' && (patch.rejectReason || patch.reason)) {
      await rejectBooking(backendId, patch.rejectReason || patch.reason);
      return;
    }
    if (patch.status === 'Completed' || patch.rawStatus === 'delivered') {
      await authFetch(`/api/v1/bookings/${backendId}/deliver`, {
        method: 'PATCH',
        body: JSON.stringify({}),
      });
      await refreshLiveData();
      return;
    }
    await refreshLiveData();
  };

  const deliverBooking = async (bookingId) => {
    const target = data.bookings.find((b) => b.id === bookingId || b.backendId === bookingId);
    const backendId = target?.backendId || bookingId;
    await authFetch(`/api/v1/bookings/${backendId}/deliver`, {
      method: 'PATCH',
      body: JSON.stringify({}),
    });
    await refreshLiveData();
  };

  const updateJob = async (id, patch) => {
    const target = data.jobs.find((j) => j.id === id || j.backendId === id);
    if (target?.backendId && (patch.status === 'Closed' || patch.rawStatus === 'delivered')) {
      await authFetch(`/api/v1/bookings/${target.backendId}/deliver`, {
        method: 'PATCH',
        body: JSON.stringify({}),
      });
      await refreshLiveData();
      return;
    }
    setData((prev) => ({
      ...prev,
      jobs: prev.jobs.map((j) => (j.id === id ? { ...j, ...patch } : j)),
    }));
  };

  const addTechnician = async (tech) => {
    const payload = {
      name: tech.name,
      email: tech.email,
      phone: tech.mobile,
      password: tech.password || 'Password@123',
      role: 'technician',
      specialization: tech.specialization,
      experienceYears: Number.parseInt(tech.experience, 10) || 0,
      skills: Array.isArray(tech.skills) ? tech.skills : tech.specialization ? [tech.specialization] : [],
      payoutUpiId: tech.payoutUpiId || '',
    };
    const created = await authFetch('/api/v1/admin/staff', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    await refreshLiveData();
    return created;
  };

  const updateTechnician = async (id, patch) => {
    const updated = await authFetch(`/api/v1/admin/staff/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    await refreshLiveData();
    return updated;
  };

  const updateTechnicianStatus = async (id, action, reason = '') => {
    const res = await authFetch(`/api/v1/admin/users/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ action, reason }),
    });
    await refreshLiveData();
    return res;
  };

  const updateCenterProfile = async (patch) => {
    const updated = await authFetch('/api/v1/franchise/center', {
      method: 'PUT',
      body: JSON.stringify(patch),
    });
    await refreshLiveData();
    return updated;
  };

  const addPart = async (part) => {
    await authFetch('/api/v1/franchise/inventory', {
      method: 'POST',
      body: JSON.stringify({
        productName: part.name,
        name: part.name,
        sku: part.partNo,
        brand: part.brand || 'OEM',
        category: part.category || 'General',
        quantity: Number(part.qty || 0),
        stock: Number(part.qty || 0),
        minStock: Number(part.minQty || 5),
        unitPrice: Number(part.price || 0),
        purchasePrice: Number(part.price || 0),
        supplier: part.supplier || 'FIC Central Supply',
      }),
    });
    await refreshLiveData();
  };

  const updatePart = async (id, patch) => {
    await authFetch(`/api/v1/franchise/inventory/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        stock: patch.qty !== undefined ? Number(patch.qty) : undefined,
        unitPrice: patch.price !== undefined ? Number(patch.price) : undefined,
        minStock: patch.minQty !== undefined ? Number(patch.minQty) : undefined,
        delta: patch.delta,
      }),
    });
    await refreshLiveData();
  };

  const updateEmergencyBooking = async (id, patch) => {
    const target = data.emergencyBookings.find((e) => e.id === id || e.backendId === id);
    const backendId = target?.backendId || id;
    await authFetch(`/api/v1/emergency-bookings/${backendId}/status`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    await refreshLiveData();
  };

  const placeStoreOrder = async (items, paymentRef) => {
    const res = await authFetch('/api/v1/store/orders', {
      method: 'POST',
      body: JSON.stringify({ items, paymentRef }),
    });
    await refreshLiveData();
    return res;
  };

  const updatePartsRequest = (id, status) => {
    setData((prev) => ({
      ...prev,
      partsRequests: prev.partsRequests.map((r) => (r.id === id ? { ...r, status } : r)),
    }));
  };

  const updateExternalPurchase = (id, status) => {
    setData((prev) => ({
      ...prev,
      externalPurchases: prev.externalPurchases.map((e) => (e.id === id ? { ...e, status } : e)),
    }));
  };

  const addInvoice = (inv) => {
    setData((prev) => ({
      ...prev,
      invoices: [{ ...inv, id: `INV-2026-${Math.floor(403 + Math.random() * 500)}` }, ...prev.invoices],
    }));
  };

  const updateInvoice = (id, patch) => {
    setData((prev) => ({
      ...prev,
      invoices: prev.invoices.map((i) => (i.id === id ? { ...i, ...patch } : i)),
    }));
  };

  const replyReview = (id, reply) => {
    setData((prev) => ({
      ...prev,
      reviews: prev.reviews.map((r) => (r.id === id ? { ...r, reply } : r)),
    }));
  };

  const markNotificationRead = async (id) => {
    setData((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
      unreadNotifications: Math.max(0, prev.notifications.filter((n) => !n.read && n.id !== id).length),
    }));
    await authFetch(`/api/v1/notifications/${id}/read`, { method: 'PATCH' }).catch(() => { });
  };

  const markAllNotificationsRead = async () => {
    setData((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
      unreadNotifications: 0,
    }));
    await authFetch('/api/v1/notifications/read-all', { method: 'PATCH' }).catch(() => { });
  };

  const updateProfile = async (patch) => {
    const res = await authFetch('/api/v1/auth/me/profile', {
      method: 'PUT',
      body: JSON.stringify(patch),
    });
    const updatedUser = res?.user || { ...authUser, ...patch };
    setAuthUser(updatedUser);
    setData((prev) => ({
      ...prev,
      owner: updatedUser,
      profile: {
        ...prev.profile,
        ownerName: updatedUser.name || prev.profile.ownerName,
        email: updatedUser.email || prev.profile.email,
        phone: updatedUser.phone || prev.profile.phone,
        address: updatedUser.address ?? prev.profile.address,
        city: updatedUser.city ?? prev.profile.city,
        state: updatedUser.state ?? prev.profile.state,
        pincode: updatedUser.pincode ?? prev.profile.pincode,
      },
    }));
    return updatedUser;
  };

  const changePassword = async ({ currentPassword, newPassword }) => {
    return authFetch('/api/v1/auth/me/password', {
      method: 'PUT',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  };

  const addTicket = (ticket) => {
    setData((prev) => ({
      ...prev,
      tickets: [{ ...ticket, id: `TKT-${Math.floor(102 + Math.random() * 890)}`, status: 'Open', date: new Date().toISOString().split('T')[0] }, ...prev.tickets],
    }));
  };

  return (
    <FranchiseContext.Provider
      value={{
        isAuth,
        loadingAuth,
        authUser,
        authToken,
        loadingLive,
        login,
        logout,
        refreshLiveData,
        data,
        acceptBooking,
        rejectBooking,
        updateBooking,
        deliverBooking,
        updateJob,
        addTechnician,
        updateTechnician,
        updateTechnicianStatus,
        updateCenterProfile,
        addPart,
        updatePart,
        updateEmergencyBooking,
        placeStoreOrder,
        updatePartsRequest,
        updateExternalPurchase,
        addInvoice,
        updateInvoice,
        replyReview,
        markNotificationRead,
        markAllNotificationsRead,
        updateProfile,
        changePassword,
        addTicket,
      }}
    >
      {children}
    </FranchiseContext.Provider>
  );
}

export const useFranchise = () => useContext(FranchiseContext);
