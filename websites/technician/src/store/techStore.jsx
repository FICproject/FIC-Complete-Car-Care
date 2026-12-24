import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { techRealtime } from '../services/realtime';
import { EVENT_GROUPS } from '../../../../packages/shared-core/index.js';

const SESSION_TOKEN_KEY = 'cccp_tech_session_v2';

export const JOB_STATUSES = [
  'Assigned',
  'Accepted',
  'In Progress',
  'Pending Verification',
  'QC Approved',
  'Completed',
  'Cancelled',
];

function mapRawStatusToTechStatus(raw) {
  const map = {
    pending: 'Assigned',
    confirmed: 'Assigned',
    assigned: 'Assigned',
    accepted: 'Accepted',
    dispatched: 'Assigned',
    in_progress: 'In Progress',
    qc_pending: 'Pending Verification',
    rework_required: 'In Progress',
    qc_rejected: 'In Progress',
    qc_approved: 'QC Approved',
    delivered: 'Completed',
    completed: 'Completed',
    resolved: 'Completed',
    cancelled: 'Cancelled',
  };
  return map[String(raw || '').toLowerCase()] || raw || 'Assigned';
}

function normalizeServerJob(b, estimateMap = new Map()) {
  const scheduledStr = b.scheduledDate || (b.scheduledSlot ? String(b.scheduledSlot).split('T')[0] : '');
  const timeSlot = b.timeSlot || '';
  const appointment =
    scheduledStr && timeSlot
      ? `${scheduledStr} • ${timeSlot}`
      : b.scheduledSlot
      ? new Date(b.scheduledSlot).toLocaleString('en-IN')
      : scheduledStr || 'Scheduled Slot';

  const snap = b.vehicleSnapshot || b.vehicleId || {};
  const make = snap.make || '';
  const model = snap.model || '';
  const reg = snap.registrationNumber || snap.regNumber || '';
  const vehicle = `${make} ${model}`.trim() ? `${`${make} ${model}`.trim()}${reg ? ` (${reg})` : ''}` : reg || 'Vehicle';

  let category = b.serviceName || b.servicePackage?.serviceName || '';
  if (!category && Array.isArray(b.services) && b.services.length > 0) {
    category = b.services.map((s) => (typeof s === 'object' ? s.serviceName || s.name : s)).filter(Boolean).join(', ');
  }
  if (!category && Array.isArray(b.serviceIds) && b.serviceIds.length > 0) {
    category = b.serviceIds.map((s) => (typeof s === 'object' ? s.name : s)).filter(Boolean).join(', ');
  }
  if (!category) category = 'General Car Service';

  const estimatesForJob = estimateMap.get(String(b._id)) || (Array.isArray(b.estimates) ? b.estimates : []);

  return {
    id: b.bookingCode || b._id,
    backendId: b._id,
    isEmergency: false,
    requestId: b.bookingCode || b._id,
    customerName: b.customerId?.name || b.customerName || 'Customer',
    customerPhone: b.customerId?.phone || b.customerPhone || '',
    customerEmail: b.customerId?.email || '',
    vehicle,
    vehicleMakeModel: `${make} ${model}`.trim(),
    vehicleReg: reg,
    category,
    problem: b.customerNotes || b.notes || 'Standard scheduled maintenance.',
    address: b.serviceAddress || b.pickupAddress || b.franchiseId?.address || b.franchiseId?.garageName || '',
    franchiseName: b.franchiseId?.garageName || '',
    deliveryMode: b.serviceMode || b.deliveryMode || 'shop_visit',
    pincode: b.servicePincode || b.franchiseId?.pincode || '',
    latitude: b.completionLocation?.latitude ?? b.franchiseId?.latitude ?? null,
    longitude: b.completionLocation?.longitude ?? b.franchiseId?.longitude ?? null,
    scheduledDate: scheduledStr,
    timeSlot,
    appointment,
    supervisor: 'Service Supervisor (QC Desk)',
    estimatedAmount: Number(b.totalAmount || b.price || b.baseAmount || 0),
    techPayoutAmount: Number(b.techPayoutAmount || 0),
    techPayoutStatus: b.techPayoutStatus || 'pending',
    paymentStatus: b.paymentStatus || 'UNPAID',
    priority: 'High',
    instructions: b.serviceSupRemarks || 'Follow standard CCCP checklist & capture completion verification.',
    status: mapRawStatusToTechStatus(b.status),
    rawStatus: b.status || 'assigned',
    qcStatus: b.qcStatus || (b.status === 'qc_pending' ? 'pending' : b.status === 'completed' ? 'approved' : 'not_started'),
    qcNotes: b.completionNotes || b.qcNotes || '',
    estimates: estimatesForJob.map((e) => ({
      _id: e._id,
      description: e.description || e.lineItems?.[0]?.label || e.items?.[0]?.name || 'Extra work',
      reason: e.notes || '',
      amount: Number(e.totalAmount || e.amount || 0),
      status: e.customerDecision || e.status || 'pending',
    })),
    acceptedAt: b.acceptedAt || null,
    startedAt: b.startedAt || null,
    completedAt: b.completedAt || null,
    afterPhotoUrl: b.afterPhotoUrl || '',
    completionPhotos: Array.isArray(b.completionPhotos) ? b.completionPhotos : [],
    completionLocation: b.completionLocation || null,
    inspectionNotes: b.qcNotes || b.completionNotes || '',
    diagnosis: '',
    workPerformed: b.completionNotes || '',
    completionNotes: b.completionNotes || '',
    partsUsed: [],
    beforeImages: b.beforePhotoUrl ? [b.beforePhotoUrl] : [],
    afterImages: Array.isArray(b.completionPhotos) && b.completionPhotos.length > 0 ? b.completionPhotos : (b.afterPhotoUrl ? [b.afterPhotoUrl] : []),
    customerConfirmed: ['delivered', 'completed'].includes(b.status),
    history: [
      {
        time: b.createdAt ? new Date(b.createdAt).toLocaleString('en-IN') : '',
        action: `Booking ${b.bookingCode || b._id} (${mapRawStatusToTechStatus(b.status)})`,
        by: 'Franchise Desk',
      },
    ],
  };
}

function normalizeEmergencyJob(e) {
  return {
    id: e.ticketCode || e._id,
    backendId: e._id,
    isEmergency: true,
    requestId: e.ticketCode || e._id,
    customerName: e.customerName || 'Customer',
    customerPhone: e.customerPhone || '',
    customerEmail: '',
    vehicle: `${e.vehicleModel || 'Vehicle'}${e.vehicleRegNo ? ` (${e.vehicleRegNo})` : ''}`,
    vehicleMakeModel: e.vehicleModel || '',
    vehicleReg: e.vehicleRegNo || '',
    category: `Emergency: ${e.issueType || 'Roadside Assistance'}`,
    issueType: e.issueType || 'Roadside Assistance',
    problem: e.notes || `Roadside assistance required: ${e.issueType || 'Breakdown'}`,
    address: e.locationText || '',
    franchiseName: e.franchiseId?.garageName || '',
    deliveryMode: 'doorstep',
    pincode: e.pincode || '',
    latitude: e.latitude ?? e.completionLocation?.latitude ?? null,
    longitude: e.longitude ?? e.completionLocation?.longitude ?? null,
    scheduledDate: e.createdAt ? String(e.createdAt).split('T')[0] : '',
    timeSlot: e.etaMinutes ? `ETA ${e.etaMinutes} min` : 'Immediate',
    appointment: e.createdAt ? new Date(e.createdAt).toLocaleString('en-IN') : 'Immediate',
    estimatedAmount: 0,
    techPayoutAmount: 0,
    techPayoutStatus: 'pending',
    paymentStatus: 'EMERGENCY',
    priority: 'Critical',
    instructions: 'Navigate to customer location immediately and resolve roadside issue.',
    status: mapRawStatusToTechStatus(e.status),
    rawStatus: e.status || 'dispatched',
    qcStatus: e.status === 'resolved' ? 'approved' : 'not_started',
    qcNotes: e.completionNotes || '',
    estimates: [],
    acceptedAt: e.acceptedAt || null,
    startedAt: e.createdAt || null,
    completedAt: e.completedAt || null,
    completionPhotos: Array.isArray(e.completionPhotos) ? e.completionPhotos : [],
    completionLocation: e.completionLocation || null,
    completionNotes: e.completionNotes || '',
    customerConfirmed: e.status === 'resolved',
    history: [
      {
        time: e.createdAt ? new Date(e.createdAt).toLocaleString('en-IN') : '',
        action: `Emergency Ticket ${e.ticketCode || e._id} (${mapRawStatusToTechStatus(e.status)})`,
        by: 'SOS Dispatch',
      },
    ],
  };
}

function normalizeNotification(n) {
  return {
    id: n._id || n.id,
    _id: n._id || n.id,
    title: n.title || 'Update',
    message: n.body || n.message || '',
    category: n.category || '',
    link: n.actionPath || '',
    time: n.createdAt ? new Date(n.createdAt).toLocaleString('en-IN') : '',
    read: Boolean(n.isRead),
  };
}

function mapUserToTechnician(user, franchise = null) {
  return {
    id: user.employeeCode || user.techCode || user._id || '',
    backendId: user._id || '',
    name: user.name || '',
    mobile: user.phone || '',
    altMobile: user.altPhone || '',
    email: user.email || '',
    dob: user.dob || '',
    gender: user.gender || '',
    address: user.address || '',
    city: user.city || '',
    district: user.district || '',
    state: user.state || '',
    pincode: user.pincode || '',
    category: user.designation || '',
    designation: user.designation || '',
    specialization: Array.isArray(user.skills) ? user.skills.join(', ') : (user.specialization || ''),
    experience: user.experienceYears ? `${user.experienceYears} Years` : (user.experience || ''),
    joiningDate: user.joiningDate || '',
    employmentType: user.employmentType || '',
    reportingManager: user.reportingManager || '',
    assignedZone: user.assignedZone || franchise?.garageName || '',
    franchiseName: franchise?.garageName || user.franchiseId?.garageName || '',
    franchiseId: franchise?._id || user.franchiseId?._id || user.franchiseId || '',
    skills: Array.isArray(user.skills) ? user.skills : [],
    serviceAreas: Array.isArray(user.assignedPincodes) ? user.assignedPincodes : [],
    workingHours: user.workShift || '',
    payoutUpiId: user.payoutUpiId || '',
    verificationStatus: user.accountStatus === 'active' || user.isActive !== false ? 'Verified' : (user.accountStatus || 'Pending'),
    accountStatus: user.accountStatus || 'active',
    available: user.isOnDuty !== false,
    avatarUrl: user.avatarUrl || '',
    documents: {
      idProof: user.idProofType ? `${user.idProofType}${user.idProofNumber ? ` (${user.idProofNumber})` : ''}` : '',
      addressProof: '',
      certificates: '',
      experienceCert: '',
      bankDetails: user.payoutUpiId || '',
    },
    preferences: {
      emailAlerts: true,
      smsAlerts: true,
      pushAlerts: true,
      language: 'English',
      shareLocation: true,
    },
  };
}

const INITIAL_STATE = {
  isAuthenticated: false,
  technician: {
    id: '',
    backendId: '',
    name: '',
    mobile: '',
    altMobile: '',
    email: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    category: '',
    specialization: '',
    experience: '',
    franchiseName: '',
    skills: [],
    serviceAreas: [],
    workingHours: '',
    verificationStatus: '',
    available: true,
    documents: {
      idProof: '',
      addressProof: '',
      certificates: '',
      experienceCert: '',
      bankDetails: '',
    },
    preferences: {
      emailAlerts: true,
      smsAlerts: true,
      pushAlerts: true,
      language: 'English',
      shareLocation: true,
    },
  },
  requests: [],
  jobs: [],
  emergencyJobs: [],
  earningsSummary: {
    totalEarned: 0,
    paidAmount: 0,
    pendingAmount: 0,
    completedJobsCount: 0,
    referralTotal: 0,
  },
  referralWallet: {
    totalEarned: 0,
    pendingAmount: 0,
    paidAmount: 0,
    ledger: [],
    leads: [],
    config: null,
  },
  sparePartsCatalog: [],
  partsRequests: [],
  reports: [],
  payments: [],
  reviews: [],
  notifications: [],
  tickets: [],
};

const TechContext = createContext(null);

export function TechProvider({ children }) {
  const [authToken, setAuthToken] = useState(() => {
    try {
      return sessionStorage.getItem(SESSION_TOKEN_KEY) || '';
    } catch {
      return '';
    }
  });
  const [state, setState] = useState(() => ({
    ...INITIAL_STATE,
    isAuthenticated: Boolean(authToken),
  }));
  const [loadingLive, setLoadingLive] = useState(false);
  const [authError, setAuthError] = useState('');
  const tokenRef = useRef(authToken);
  tokenRef.current = authToken;

  const logout = useCallback(() => {
    try {
      sessionStorage.removeItem(SESSION_TOKEN_KEY);
    } catch {
      // ignore
    }
    techRealtime.disconnect();
    setAuthToken('');
    setState({ ...INITIAL_STATE, isAuthenticated: false });
  }, []);

  const authFetch = useCallback(
    async (url, options = {}, tokenOverride) => {
      const token = tokenOverride || tokenRef.current;
      if (!token) throw new Error('Not authenticated');
      const res = await fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          ...(options.headers || {}),
        },
      });
      const json = await res.json().catch(() => ({}));
      if (res.status === 401 || (res.status === 403 && /suspended|dismissed|revoked|inactive/i.test(json.message || ''))) {
        setAuthError(json.message || 'Session expired or account restricted.');
        logout();
        throw new Error(json.message || 'Session expired. Please login again.');
      }
      if (!res.ok || json.success === false) {
        throw new Error(json.message || `Request failed (${res.status})`);
      }
      return json.data;
    },
    [logout]
  );

  const refreshLiveData = useCallback(
    async (tokenOverride) => {
      const token = tokenOverride || tokenRef.current;
      if (!token) return;
      setLoadingLive(true);
      try {
        const [bookingsRaw, emergenciesRaw, earningsRaw, referralRaw, leadsRaw, notifsRaw] = await Promise.all([
          authFetch('/api/v1/bookings', {}, token).catch(() => []),
          authFetch('/api/v1/emergency-bookings', {}, token).catch(() => []),
          authFetch('/api/v1/technician/earnings', {}, token).catch(() => null),
          authFetch('/api/v1/technician/referral-earnings', {}, token).catch(() => null),
          authFetch('/api/v1/insurance/leads', {}, token).catch(() => []),
          authFetch('/api/v1/notifications', {}, token).catch(() => ({ items: [] })),
        ]);

        const bookingsArr = Array.isArray(bookingsRaw)
          ? bookingsRaw
          : Array.isArray(bookingsRaw?.bookings)
          ? bookingsRaw.bookings
          : [];
        const estimatesArr = Array.isArray(bookingsRaw?.estimates) ? bookingsRaw.estimates : [];
        const estimateMap = new Map();
        estimatesArr.forEach((est) => {
          const bid = String(est.bookingId?._id || est.bookingId || '');
          if (!estimateMap.has(bid)) estimateMap.set(bid, []);
          estimateMap.get(bid).push(est);
        });

        const serviceJobs = bookingsArr.map((b) => normalizeServerJob(b, estimateMap));
        const emergencyArr = Array.isArray(emergenciesRaw) ? emergenciesRaw : [];
        const emergencyJobs = emergencyArr.map(normalizeEmergencyJob);
        const jobs = [...emergencyJobs, ...serviceJobs];

        const requests = jobs.map((j) => ({
          id: j.id,
          backendId: j.backendId,
          isEmergency: j.isEmergency,
          customerName: j.customerName,
          customerPhone: j.customerPhone,
          vehicle: j.vehicle,
          category: j.category,
          problem: j.problem,
          address: j.address,
          appointment: j.appointment,
          priority: j.priority,
          estimatedCharges: j.estimatedAmount,
          techPayoutAmount: j.techPayoutAmount,
          assignedDate: j.scheduledDate,
          status: j.status,
          rawStatus: j.rawStatus,
          rejectionReason: '',
        }));

        const referralLeads = Array.isArray(leadsRaw)
          ? leadsRaw
          : Array.isArray(referralRaw?.leads)
          ? referralRaw.leads
          : [];

        const refLedger = Array.isArray(referralRaw?.payouts)
          ? referralRaw.payouts
          : Array.isArray(referralRaw?.ledger)
          ? referralRaw.ledger
          : Array.isArray(earningsRaw?.referralEarnings)
          ? earningsRaw.referralEarnings
          : [];

        const jobEarnings = Array.isArray(earningsRaw?.jobEarnings) ? earningsRaw.jobEarnings : [];

        const payments = [
          ...refLedger.map((l) => ({
            id: l._id || l.leadCode,
            jobId: l.leadCode || l.leadId?.leadCode || l.leadId || 'Insurance Referral',
            serviceAmount: Number(l.rewardAmount || l.amount || 0),
            commission: Number(l.rewardAmount || l.amount || 0),
            deductions: 0,
            netPayable: Number(l.rewardAmount || l.amount || 0),
            method: 'Referral Reward Wallet',
            date: l.paidAt || l.creditedAt || l.createdAt ? String(l.paidAt || l.creditedAt || l.createdAt).split('T')[0] : '',
            status: (l.payoutStatus || l.status) === 'paid' ? 'Completed' : 'Pending',
          })),
          ...jobEarnings.map((j) => ({
            id: j._id || j.bookingId,
            jobId: j.jobId,
            serviceAmount: Number(j.serviceAmount || 0),
            commission: Number(j.amount || 0),
            deductions: 0,
            netPayable: Number(j.amount || 0),
            method: j.source || 'Workshop Payout',
            date: j.date ? String(j.date).split('T')[0] : '',
            status: j.payoutStatus === 'paid' ? 'Completed' : 'Pending',
          })),
        ];

        const refEarned = Number(referralRaw?.totalEarned ?? refLedger.reduce((s, r) => s + Number(r.rewardAmount || r.amount || 0), 0));
        const refPaid = Number(
          referralRaw?.paidAmount ??
            refLedger.filter((r) => (r.payoutStatus || r.status) === 'paid').reduce((s, r) => s + Number(r.rewardAmount || r.amount || 0), 0)
        );
        const refPending = Math.max(0, refEarned - refPaid);

        const notifItems = Array.isArray(notifsRaw?.items)
          ? notifsRaw.items.map(normalizeNotification)
          : Array.isArray(notifsRaw)
          ? notifsRaw.map(normalizeNotification)
          : [];

        setState((prev) => ({
          ...prev,
          jobs,
          emergencyJobs,
          requests,
          payments,
          earningsSummary: earningsRaw?.summary || {
            totalEarned: refEarned,
            paidAmount: refPaid,
            pendingAmount: refPending,
            completedJobsCount: serviceJobs.filter((j) => ['completed', 'delivered'].includes(j.rawStatus)).length,
            referralTotal: refEarned,
          },
          referralWallet: {
            totalEarned: refEarned,
            pendingAmount: refPending,
            paidAmount: refPaid,
            ledger: refLedger,
            leads: referralLeads,
            config: referralRaw?.config || null,
          },
          notifications: notifItems,
        }));
      } finally {
        setLoadingLive(false);
      }
    },
    [authFetch]
  );

  useEffect(() => {
    if (!authToken) {
      techRealtime.disconnect();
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
        const franchise = body?.data?.franchise || null;
        if (!ok || !body?.success || user?.role !== 'technician') {
          setAuthError(body?.message || 'Access denied.');
          logout();
          return;
        }
        setAuthError('');
        setState((prev) => ({
          ...prev,
          isAuthenticated: true,
          technician: {
            ...prev.technician,
            ...mapUserToTechnician(user, franchise),
          },
        }));
        refreshLiveData(authToken);
        techRealtime.connect(authToken);
      })
      .catch(() => {
        if (!cancelled) logout();
      });

    const unsubs = EVENT_GROUPS.technician.map((ev) =>
      techRealtime.subscribe(ev, () => {
        if (!cancelled) refreshLiveData(authToken).catch(() => {});
      })
    );
    unsubs.push(
      techRealtime.subscribe('technician:updated', (data) => {
        if (!cancelled && data) {
          setState((prev) => ({
            ...prev,
            technician: {
              ...prev.technician,
              ...mapUserToTechnician(data),
            },
          }));
        }
      })
    );
    unsubs.push(
      techRealtime.subscribe('notification:created', (incoming) => {
        if (cancelled || !incoming || !incoming._id || !incoming.title) return;
        const normalized = normalizeNotification(incoming);
        setState((prev) => {
          if (prev.notifications.some((n) => n.id === normalized.id)) return prev;
          return { ...prev, notifications: [normalized, ...prev.notifications] };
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
      })
    );
    unsubs.push(
      techRealtime.subscribe('notification:updated', (payload) => {
        if (cancelled || !payload) return;
        const targetId = payload._id || payload.notificationId;
        setState((prev) => {
          if (targetId) {
            return {
              ...prev,
              notifications: payload.dismissed || payload.action === 'dismiss'
                ? prev.notifications.filter((n) => n.id !== targetId)
                : prev.notifications.map((n) => (n.id === targetId && (payload.isRead || payload.action === 'read') ? { ...n, read: true } : n)),
            };
          }
          if (payload.action === 'read_all' || payload.unreadCount === 0) {
            return { ...prev, notifications: prev.notifications.map((n) => ({ ...n, read: true })) };
          }
          return prev;
        });
      })
    );
    unsubs.push(
      techRealtime.onResync(() => {
        if (!cancelled) refreshLiveData(authToken).catch(() => {});
      })
    );

    return () => {
      cancelled = true;
      unsubs.forEach((fn) => fn && fn());
    };
  }, [authToken, refreshLiveData, logout]);

  const updateState = (updater) => {
    setState((prev) => (typeof updater === 'function' ? updater(prev) : { ...prev, ...updater }));
  };

  const login = async (identifier, password) => {
    setAuthError('');
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 25000);
    let res;
    try {
      res = await fetch('/api/v1/auth/login', {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: String(identifier || '').trim(), password }),
      });
    } catch (err) {
      if (err?.name === 'AbortError') {
        throw new Error('Login request timed out. Please try again.');
      }
      throw err;
    } finally {
      clearTimeout(timeoutId);
    }
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.success) {
      throw new Error(json.message || 'Invalid credentials.');
    }
    const user = json.data?.user;
    if (user?.role !== 'technician') {
      throw new Error('This account is not a Technician account. Please use the matching portal.');
    }
    const token = json.data?.token;
    const franchise = json.data?.franchise || null;
    try {
      sessionStorage.setItem(SESSION_TOKEN_KEY, token);
    } catch {
      // ignore
    }
    setAuthToken(token);
    setState((prev) => ({
      ...prev,
      isAuthenticated: true,
      technician: {
        ...prev.technician,
        ...mapUserToTechnician(user, franchise),
      },
    }));
    techRealtime.connect(token);
    refreshLiveData(token).catch(() => {});
    return user;
  };

  const registerTech = async (data) => {
    const res = await fetch('/api/v1/auth/register/technician', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: data.name || data.fullName,
        phone: data.mobile || data.phone,
        email: data.email,
        password: data.password,
        skills: data.specialization
          ? String(data.specialization)
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
          : data.skills || [],
        city: data.city || '',
        state: data.state || '',
        pincode: data.pincode || '',
        address: data.address || '',
        experienceYears: parseInt(data.experience, 10) || 0,
        employeeCode: data.id || undefined,
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(json?.message || 'Unable to register technician right now.');
    }
    const { token, user } = json?.data || {};
    if (token) setAuthToken(token);
    updateState((prev) => ({
      ...prev,
      isAuthenticated: Boolean(token),
      technician: {
        ...prev.technician,
        ...data,
        ...(user ? mapUserToTechnician(user, null) : {}),
        verificationStatus: 'Pending Admin Approval',
      },
    }));
    return user;
  };

  const findJobTarget = (jobId) => state.jobs.find((j) => j.id === jobId || j.backendId === jobId);

  const acceptJob = async (jobId) => {
    const target = findJobTarget(jobId);
    const backendId = target?.backendId || jobId;
    const path = target?.isEmergency
      ? `/api/v1/emergency-bookings/${backendId}/accept`
      : `/api/v1/bookings/${backendId}/accept`;
    await authFetch(path, { method: 'PATCH', body: JSON.stringify({}) });
    await refreshLiveData();
  };

  const startJob = async (jobId) => {
    const target = findJobTarget(jobId);
    const backendId = target?.backendId || jobId;
    if (target?.isEmergency) {
      await acceptJob(backendId);
      return;
    }
    await authFetch(`/api/v1/bookings/${backendId}/start`, {
      method: 'PATCH',
      body: JSON.stringify({}),
    });
    await refreshLiveData();
  };

  const completeJob = async (jobId, payload = {}) => {
    const target = findJobTarget(jobId);
    const backendId = target?.backendId || jobId;
    const path = target?.isEmergency
      ? `/api/v1/emergency-bookings/${backendId}/complete`
      : `/api/v1/bookings/${backendId}/complete`;
    await authFetch(path, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    await refreshLiveData();
  };

  const acceptRequest = async (reqId) => {
    await acceptJob(reqId);
  };

  const rejectRequest = (reqId, reason) => {
    updateState((prev) => ({
      ...prev,
      requests: prev.requests.map((r) => (r.id === reqId ? { ...r, status: 'Rejected', rejectionReason: reason } : r)),
    }));
  };

  const submitEstimate = async (jobId, { description, amount, reason }) => {
    const target = findJobTarget(jobId);
    const backendId = target?.backendId || jobId;
    const res = await authFetch(`/api/v1/bookings/${backendId}/estimates`, {
      method: 'POST',
      body: JSON.stringify({
        description: String(description || '').trim(),
        amount: Number(amount),
        reason: String(reason || '').trim(),
      }),
    });
    await refreshLiveData();
    return res;
  };

  const submitQc = async (jobId, { qcNotes, checklist, completionPhotos, completionLocation }) => {
    const target = findJobTarget(jobId);
    const backendId = target?.backendId || jobId;
    if (target?.isEmergency) {
      await completeJob(backendId, { completionNotes: qcNotes, completionPhotos, completionLocation });
      return;
    }
    const res = await authFetch(`/api/v1/bookings/${backendId}/complete`, {
      method: 'PATCH',
      body: JSON.stringify({
        completionNotes: String(qcNotes || '').trim(),
        qcNotes: String(qcNotes || '').trim(),
        completionPhotos,
        completionLocation,
        qcChecklist: Array.isArray(checklist)
          ? { exteriorWash: true, interiorVac: true, glassMirrors: true, tyresWheels: true, zeroScratches: true }
          : checklist,
      }),
    });
    await refreshLiveData();
    return res;
  };

  const submitInsuranceReferral = async (payload) => {
    const res = await authFetch('/api/v1/insurance/leads', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    await refreshLiveData();
    return res;
  };

  const updateJob = async (jobId, updates) => {
    if (updates?.status === 'Accepted') {
      await acceptJob(jobId);
      return;
    }
    if (updates?.status === 'In Progress') {
      await startJob(jobId);
      return;
    }
    if (updates?.status === 'Completed' || updates?.status === 'Pending Verification') {
      await completeJob(jobId, { completionNotes: updates.completionNotes || updates.workPerformed || '' });
      return;
    }
  };

  const toggleAvailability = async (nextAvailable) => {
    const isOnDuty = nextAvailable !== undefined ? Boolean(nextAvailable) : !state.technician.available;
    const res = await authFetch('/api/v1/technician/availability', {
      method: 'PATCH',
      body: JSON.stringify({ isOnDuty }),
    });
    setState((prev) => ({
      ...prev,
      technician: {
        ...prev.technician,
        available: res?.isOnDuty !== undefined ? Boolean(res.isOnDuty) : isOnDuty,
      },
    }));
    return res;
  };

  const markNotificationRead = async (notifId) => {
    await authFetch(`/api/v1/notifications/${notifId}/read`, { method: 'PATCH' }).catch(() => {});
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === notifId ? { ...n, read: true } : n)),
    }));
  };

  const markAllNotificationsRead = async () => {
    await authFetch('/api/v1/notifications/read-all', { method: 'PATCH' }).catch(() => {});
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  };

  const deleteNotification = async (notifId) => {
    await authFetch(`/api/v1/notifications/${notifId}`, { method: 'DELETE' }).catch(() => {});
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.filter((n) => n.id !== notifId),
    }));
  };

  const requestSparePart = (jobId, part, qty) => {
    updateState((prev) => {
      const newReq = {
        id: `PRQ-${Math.floor(300 + Math.random() * 699)}`,
        jobId,
        partName: part.name,
        qty,
        status: 'Pending',
        date: new Date().toISOString().split('T')[0],
      };
      return {
        ...prev,
        partsRequests: [newReq, ...prev.partsRequests],
      };
    });
  };

  const generateReport = (job) => {
    updateState((prev) => {
      const partsCost = (job.partsUsed || []).reduce((s, p) => s + p.unitPrice * p.qty, 0);
      const newReport = {
        id: `RPT-${Date.now().toString().slice(-4)}`,
        jobId: job.id,
        customerName: job.customerName,
        technicianName: prev.technician.name,
        problem: job.problem,
        findings: job.inspectionNotes || 'Standard inspection completed.',
        diagnosis: job.diagnosis || 'Service completed as per checklist.',
        workPerformed: job.workPerformed || 'All requested tasks performed.',
        partsCost,
        labourCharges: job.estimatedAmount,
        additionalCharges: 0,
        completionDate: new Date().toISOString().split('T')[0],
        customerConfirmed: job.customerConfirmed,
      };
      return {
        ...prev,
        reports: [newReport, ...prev.reports],
      };
    });
  };

  const updateTechProfile = async (payload) => {
    const res = await authFetch('/api/v1/auth/me/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    const u = res?.user || payload;
    updateState((prev) => ({
      ...prev,
      technician: {
        ...prev.technician,
        name: u.name ?? prev.technician.name,
        email: u.email ?? prev.technician.email,
        mobile: u.phone ?? prev.technician.mobile,
        altMobile: u.altPhone ?? prev.technician.altMobile,
        dob: u.dob ?? prev.technician.dob,
        gender: u.gender ?? prev.technician.gender,
        address: u.address ?? prev.technician.address,
        city: u.city ?? prev.technician.city,
        state: u.state ?? prev.technician.state,
        pincode: u.pincode ?? prev.technician.pincode,
        avatarUrl: u.avatarUrl ?? prev.technician.avatarUrl,
      },
    }));
    return u;
  };

  const changePassword = async ({ currentPassword, newPassword }) => {
    return authFetch('/api/v1/auth/me/password', {
      method: 'PUT',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  };

  return (
    <TechContext.Provider
      value={{
        state,
        loadingLive,
        authError,
        refreshLiveData,
        updateState,
        login,
        registerTech,
        logout,
        acceptJob,
        acceptRequest,
        rejectRequest,
        startJob,
        completeJob,
        submitEstimate,
        submitQc,
        submitInsuranceReferral,
        updateJob,
        toggleAvailability,
        markNotificationRead,
        markAllNotificationsRead,
        deleteNotification,
        requestSparePart,
        generateReport,
        updateTechProfile,
        changePassword,
      }}
    >
      {children}
    </TechContext.Provider>
  );
}

export function useTech() {
  const ctx = useContext(TechContext);
  if (!ctx) throw new Error('useTech must be used inside TechProvider');
  return ctx;
}
