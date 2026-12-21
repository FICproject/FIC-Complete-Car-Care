import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const AUTH_KEY = 'cccp_franchise_auth';
const SESSION_TOKEN_KEY = 'cccp_franchise_session_v2';

function maskAccountNumber(accNo) {
  const digits = String(accNo || '').replace(/\s+/g, '');
  if (!digits) return 'Bank details on file';
  return `A/C •••• ${digits.slice(-4)}`;
}

function buildProfileFromAuth(user, franchise, fallback) {
  const fullAddress = [franchise?.address, franchise?.city, franchise?.state, franchise?.pincode]
    .filter(Boolean)
    .join(', ');
  const bankLabel = franchise?.bankDetails?.accountNumber
    ? `${maskAccountNumber(franchise.bankDetails.accountNumber)}${franchise.bankDetails.ifsc ? ` (${franchise.bankDetails.ifsc})` : ''}`
    : franchise?.bankDetails?.upiId
    ? `UPI: ${franchise.bankDetails.upiId}`
    : fallback.bankAccount;

  return {
    ...fallback,
    id: franchise?._id || user?.franchiseId || fallback.id,
    franchiseId: franchise?.franchiseCode || franchise?.applicationRef || user?.franchiseId || fallback.franchiseId,
    businessName: franchise?.garageName || fallback.businessName,
    ownerName: user?.name || fallback.ownerName,
    email: user?.email || fallback.email,
    mobile: user?.phone || fallback.mobile,
    address: fullAddress || fallback.address,
    gstNumber: franchise?.gstin || 'Not Provided',
    bankAccount: bankLabel,
    partnerProfile: franchise?.partnerProfile || fallback.partnerProfile || '',
    kycStatus: franchise?.kycStatus || user?.kycStatus || 'verified',
  };
}

function mapBookingStatusToFranchiseUi(rawStatus) {
  const map = {
    pending: 'Pending',
    confirmed: 'Confirmed',
    assigned: 'Assigned',
    in_progress: 'In Progress',
    qc_pending: 'QC Pending',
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
    pending: { status: 'Pending Assignment', progress: 10, reportStatus: 'Pending' },
    confirmed: { status: 'Pending Assignment', progress: 15, reportStatus: 'Pending' },
    assigned: { status: 'Assigned', progress: 30, reportStatus: 'Pending' },
    in_progress: { status: 'In Progress', progress: 60, reportStatus: 'In Progress' },
    qc_pending: { status: 'Pending Verification', progress: 85, reportStatus: 'Submitted' },
    qc_rejected: { status: 'In Progress', progress: 70, reportStatus: 'Corrections Requested' },
    qc_approved: { status: 'QC Approved', progress: 95, reportStatus: 'Approved' },
    delivered: { status: 'Closed', progress: 100, reportStatus: 'Approved' },
    completed: { status: 'Closed', progress: 100, reportStatus: 'Approved' },
    cancelled: { status: 'Cancelled', progress: 0, reportStatus: 'Cancelled' },
  };
  return map[rawStatus] || { status: 'Pending Assignment', progress: 15, reportStatus: 'Pending' };
}

function normalizeServerBooking(b) {
  const scheduled = b.scheduledSlot ? new Date(b.scheduledSlot) : null;
  const dateStr = scheduled && !Number.isNaN(scheduled.getTime())
    ? scheduled.toISOString().split('T')[0]
    : (b.createdAt ? String(b.createdAt).split('T')[0] : new Date().toISOString().split('T')[0]);
  const timeStr = scheduled && !Number.isNaN(scheduled.getTime())
    ? scheduled.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
    : '10:00 AM';
  const vehicleMake = b.vehicleId?.make || b.vehicle?.make || 'Car';
  const vehicleModel = b.vehicleId?.model || b.vehicle?.model || '';
  const regNo = b.vehicleId?.regNumber || b.vehicle?.regNumber || 'Unregistered';
  const serviceName = Array.isArray(b.serviceIds) && b.serviceIds.length > 0
    ? b.serviceIds.map((s) => (typeof s === 'object' ? s.name : s)).join(', ')
    : (b.serviceName || 'General Car Service');

  return {
    id: b.bookingCode || b._id,
    backendId: b._id,
    customerName: b.customerId?.name || b.customerName || 'Customer',
    mobile: b.customerId?.phone || b.customerPhone || '—',
    email: b.customerId?.email || b.customerEmail || '—',
    vehicleBrand: vehicleMake,
    vehicleModel,
    regNumber: regNo,
    fuelType: b.vehicleId?.fuelType || 'Petrol',
    serviceCategory: serviceName,
    serviceName,
    complaint: b.customerNotes || b.complaint || 'Standard scheduled service',
    date: dateStr,
    time: timeStr,
    location: b.franchiseId?.garageName || 'Assigned Workshop',
    deliveryMode: b.deliveryMode || 'shop_visit',
    pincode: b.servicePincode || b.franchiseId?.pincode || '',
    pickupAddress: b.pickupAddress || '',
    amount: Number(b.totalAmount || b.baseAmount || 0),
    advancePaid: Number(b.advancePaid ?? b.paidAmount ?? 0),
    paidAmount: Number(b.paidAmount ?? b.advancePaid ?? 0),
    balanceDue: Number(b.balanceDue ?? b.remainingAmount ?? Math.max(0, Number(b.totalAmount || b.baseAmount || 0) - Number(b.paidAmount ?? b.advancePaid ?? 0))),
    paymentStatus: b.paymentStatus || 'Pending',
    status: mapBookingStatusToFranchiseUi(b.status),
    rawStatus: b.status || 'pending',
    technicianId: b.assignedTechId?._id || b.assignedTechId || b.technicianId?._id || b.technicianId || '',
    technicianName: b.assignedTechId?.name || b.technicianId?.name || b.technicianName || '',
    technicianCode: b.assignedTechId?.techCode || b.assignedTechId?.employeeCode || b.technicianId?.techCode || b.technicianCode || '',
    technicianPhone: b.assignedTechId?.phone || b.technicianId?.phone || b.technicianPhone || '',
    estimates: Array.isArray(b.estimates) ? b.estimates : [],
    qcStatus: b.qcStatus || 'not_started',
    qcNotes: b.qcNotes || '',
    qcChecklist: b.qcChecklist || [],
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
      : '4 yrs');
  return {
    id: u._id,
    code: u.employeeCode || u.techCode || String(u._id).slice(-6).toUpperCase(),
    name: u.name || 'Technician',
    mobile: u.phone || '—',
    email: u.email || '—',
    designation: u.designation || 'Workshop Technician',
    workShift: u.workShift || 'Day (9 AM – 6 PM)',
    skills: Array.isArray(u.skills) ? u.skills : [],
    specialization: u.specialization || (Array.isArray(u.skills) && u.skills.length ? u.skills.join(', ') : 'General & Periodic Maintenance'),
    experience: expText,
    accountStatus,
    statusReason: u.statusReason || '',
    availability: accountStatus !== 'active' ? statusLabel : (u.availability || 'Available'),
    status: statusLabel,
    rating: u.rating || 4.8,
    completedJobs: u.completedJobs || 0,
    assignedJobs: u.assignedJobs || 0,
  };
}

function normalizeServerInventory(item) {
  return {
    id: item._id,
    name: item.name || item.partName || 'Spare Part',
    partNo: item.sku || item.partNo || 'SKU-N/A',
    brand: item.brand || 'OEM',
    category: item.category || 'General',
    qty: Number(item.stock ?? item.qty ?? 0),
    minQty: Number(item.minStock ?? item.minQty ?? 5),
    price: Number(item.unitPrice ?? item.price ?? 0),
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
    vehicleBrand: e.vehicleBrand || 'Car',
    vehicleModel: e.vehicleModel || '',
    regNumber: e.regNumber || '—',
    vehicleType: e.vehicleType || 'Car',
    serviceCategory: e.serviceCategory || 'Breakdown Assistance',
    problemDescription: e.problemDescription || 'Roadside assistance requested.',
    pickupLocation: e.pickupLocation || e.address || '',
    destinationLocation: e.destinationLocation || '',
    fuelType: e.fuelType || '',
    fuelQuantity: e.fuelQuantity || '',
    locationText: e.locationText || '',
    address: e.locationText || e.address || e.pickupLocation || '',
    district: e.district || '',
    state: e.state || '',
    pincode: e.pincode || '',
    lat: e.lat || null,
    lng: e.lng || null,
    date: dt.toISOString().split('T')[0],
    time: dt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
    priority: e.priority || 'High',
    status: e.status || 'New',
    technicianId: e.technicianId?._id || e.technicianId || '',
    technicianName: e.technicianName || e.technicianId?.name || '',
    rejectReason: e.rejectReason || '',
  };
}

const INITIAL_DATA = {
  profile: {
    id: 'fr-01',
    franchiseId: 'FIC-FR-001',
    businessName: 'AutoCare Hub Indiranagar',
    ownerName: 'Vikram Shetty',
    email: 'franchise@ficcccp.in',
    mobile: '9000000002',
    address: '128, 12th Main Road, HAL 2nd Stage, Indiranagar, Bengaluru, Karnataka 560038',
    gstNumber: '29ABCDE1234F1Z5',
    bankAccount: 'A/C •••• 7890 (HDFC0000123)',
  },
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
  expenses: [
    { id: 'EXP-01', title: 'Workshop Rent (Current Month)', category: 'Rent', amount: 45000, date: '2026-12-01' },
    { id: 'EXP-02', title: 'OEM Lubricants & Filters Restock', category: 'Inventory', amount: 16800, date: '2026-12-04' },
    { id: 'EXP-03', title: 'Electricity & Compressed Air', category: 'Utilities', amount: 8200, date: '2026-12-05' },
  ],
  reviews: [
    { id: 'REV-01', customer: 'Sneha Reddy', service: 'Wheel Alignment', technician: 'Karthik Gowda', rating: 5, comment: 'Quick and accurate alignment, steering feels great!', date: '2026-12-06', reply: '' },
    { id: 'REV-02', customer: 'Aarav Sharma', service: 'General Car Service', technician: 'Ramesh Kumar', rating: 4, comment: 'Transparent estimate and timely updates.', date: '2026-11-22', reply: 'Thank you for choosing Indiranagar Hub!' },
  ],
  notifications: [],
  centres: [
    { id: 'CTR-01', name: 'AutoCare Hub Indiranagar', city: 'Bengaluru', capacity: '6 Bays', hours: '8:00 AM – 8:00 PM', status: 'Active' },
  ],
  tickets: [
    { id: 'TKT-101', subject: 'POS Terminal Sync Delay', priority: 'Medium', status: 'Open', date: '2026-12-07' },
  ],
};

const FranchiseContext = createContext(null);

export function FranchiseProvider({ children }) {
  const [authToken, setAuthToken] = useState(() => {
    try {
      localStorage.removeItem(AUTH_KEY);
      return sessionStorage.getItem(SESSION_TOKEN_KEY) || '';
    } catch {
      return '';
    }
  });
  const [isAuth, setIsAuth] = useState(() => Boolean(authToken));
  const [authUser, setAuthUser] = useState(null);
  const [loadingLive, setLoadingLive] = useState(false);
  const [data, setData] = useState(INITIAL_DATA);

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
    setLoadingLive(true);
    try {
      const [bookingsRaw, staffRaw, invRaw, emgRaw, settlementsRaw, storeProdRaw, storeOrdersRaw] =
        await Promise.all([
          authFetch('/api/v1/bookings').catch(() => []),
          authFetch('/api/v1/admin/staff').catch(() => []),
          authFetch('/api/v1/franchise/inventory').catch(() => []),
          authFetch('/api/v1/emergency-bookings').catch(() => []),
          authFetch('/api/v1/admin/settlements').catch(() => []),
          authFetch('/api/v1/store/products').catch(() => []),
          authFetch('/api/v1/store/orders').catch(() => []),
        ]);

      const bookingsList = Array.isArray(bookingsRaw) ? bookingsRaw : (bookingsRaw?.bookings || []);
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

      const technicians = (Array.isArray(staffRaw) ? staffRaw : [])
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
          status: ['delivered', 'completed'].includes(b.rawStatus) ? 'Paid' : 'Pending',
          date: b.date,
          method: ['delivered', 'completed'].includes(b.rawStatus) ? 'UPI / Online' : 'Pending',
        };
      });

      const liveNotifications = [
        ...emergencyBookings
          .filter((e) => e.status === 'New')
          .map((e) => ({
            id: `N-EMG-${e.id}`,
            title: `Roadside Emergency: ${e.serviceCategory}`,
            message: `${e.customerName} (${e.regNumber}) needs assistance near ${e.address || e.pincode}.`,
            date: e.date,
            read: false,
            to: '/franchise/emergency-bookings',
          })),
        ...bookings
          .filter((b) => ['pending', 'confirmed'].includes(b.rawStatus))
          .map((b) => ({
            id: `N-BK-${b.id}`,
            title: 'Incoming Service Booking',
            message: `${b.id} — ${b.customerName} (${b.vehicleBrand} ${b.vehicleModel}) for ${b.serviceCategory}.`,
            date: b.date,
            read: false,
            to: '/franchise/bookings',
          })),
        ...inventory
          .filter((p) => p.qty <= p.minQty)
          .map((p) => ({
            id: `N-INV-${p.id}`,
            title: 'Low Stock Alert',
            message: `${p.name} has only ${p.qty} units left (min ${p.minQty}).`,
            date: new Date().toISOString().split('T')[0],
            read: false,
            to: '/franchise/inventory',
          })),
      ];

      setData((prev) => ({
        ...prev,
        bookings,
        jobs,
        technicians,
        inventory,
        emergencyBookings,
        invoices,
        settlements,
        storeProducts: Array.isArray(storeProdRaw) ? storeProdRaw : prev.storeProducts,
        storeOrders: Array.isArray(storeOrdersRaw) ? storeOrdersRaw : prev.storeOrders,
        notifications: liveNotifications.length > 0 ? liveNotifications : prev.notifications,
      }));
    } finally {
      setLoadingLive(false);
    }
  }, [authToken, authFetch]);

  useEffect(() => {
    if (!authToken) {
      setIsAuth(false);
      return;
    }
    let cancelled = false;
    fetch('/api/v1/auth/me/profile', {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then((res) => res.json().then((body) => ({ ok: res.ok, body })))
      .then(({ ok, body }) => {
        if (cancelled) return;
        const user = body?.data?.user;
        const franchise = body?.data?.franchise;
        const liveStatus = franchise?.kycStatus || user?.kycStatus;
        if (!ok || !body?.success || user?.role !== 'franchise_owner' || liveStatus !== 'verified') {
          try {
            sessionStorage.removeItem(SESSION_TOKEN_KEY);
          } catch {
            // ignore
          }
          setAuthToken('');
          setAuthUser(null);
          setIsAuth(false);
          return;
        }
        setAuthUser(user);
        setIsAuth(true);
        setData((prev) => ({
          ...prev,
          profile: buildProfileFromAuth(user, franchise, prev.profile),
          centres: franchise
            ? [
                {
                  id: franchise.franchiseCode || franchise._id,
                  name: franchise.garageName,
                  city: franchise.city || 'Bengaluru',
                  capacity: `${franchise.serviceBays || 4} Bays`,
                  hours: '8:00 AM – 8:00 PM',
                  status: 'Active',
                },
              ]
            : prev.centres,
        }));
        refreshLiveData();
      })
      .catch(() => {
        if (!cancelled) {
          try {
            sessionStorage.removeItem(SESSION_TOKEN_KEY);
          } catch {
            // ignore
          }
          setAuthToken('');
          setAuthUser(null);
          setIsAuth(false);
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
    } catch {
      // ignore
    }
    setAuthToken(token);
    setAuthUser(user);
    setIsAuth(true);
    setData((prev) => ({
      ...prev,
      profile: buildProfileFromAuth(user, franchise, prev.profile),
    }));
  };

  const logout = () => {
    try {
      localStorage.removeItem(AUTH_KEY);
      sessionStorage.removeItem(SESSION_TOKEN_KEY);
    } catch {
      // ignore
    }
    setAuthToken('');
    setAuthUser(null);
    setIsAuth(false);
    setData(INITIAL_DATA);
  };

  const updateBooking = async (id, patch) => {
    const target = data.bookings.find((b) => b.id === id || b.backendId === id);
    const backendId = target?.backendId || id;
    try {
      if (patch.technicianId) {
        await authFetch(`/api/v1/bookings/${backendId}/assign`, {
          method: 'PATCH',
          body: JSON.stringify({ technicianId: patch.technicianId }),
        });
        await refreshLiveData();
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
    } catch (err) {
      console.error('Booking update error:', err);
    }
    setData((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) => (b.id === id || b.backendId === id ? { ...b, ...patch } : b)),
    }));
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
      try {
        await authFetch(`/api/v1/bookings/${target.backendId}/deliver`, {
          method: 'PATCH',
          body: JSON.stringify({}),
        });
        await refreshLiveData();
        return;
      } catch (err) {
        console.error('Deliver job error:', err);
      }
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
      experience: tech.experience,
    };
    const created = await authFetch('/api/v1/admin/staff', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    await refreshLiveData();
    return created;
  };

  const updateTechnician = (id, patch) => {
    setData((prev) => ({
      ...prev,
      technicians: prev.technicians.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    }));
  };

  const updateTechnicianStatus = async (id, action, reason = '') => {
    const res = await authFetch(`/api/v1/admin/users/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ action, reason }),
    });
    await refreshLiveData();
    return res;
  };

  const addPart = async (part) => {
    await authFetch('/api/v1/franchise/inventory', {
      method: 'POST',
      body: JSON.stringify({
        name: part.name,
        sku: part.partNo,
        brand: part.brand || 'OEM',
        category: part.category || 'General',
        stock: Number(part.qty || 0),
        minStock: Number(part.minQty || 5),
        unitPrice: Number(part.price || 0),
        supplier: part.supplier || 'Metro Spares',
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

  const placeStoreOrder = async (items) => {
    await authFetch('/api/v1/store/orders', {
      method: 'POST',
      body: JSON.stringify({ items }),
    });
    await refreshLiveData();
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

  const markNotificationRead = (id) => {
    setData((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  };

  const markAllNotificationsRead = () => {
    setData((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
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
        authUser,
        loadingLive,
        login,
        logout,
        refreshLiveData,
        data,
        updateBooking,
        deliverBooking,
        updateJob,
        addTechnician,
        updateTechnician,
        updateTechnicianStatus,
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

export function useFranchise() {
  return useContext(FranchiseContext);
}
