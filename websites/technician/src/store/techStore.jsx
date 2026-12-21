import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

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
    in_progress: 'In Progress',
    qc_pending: 'Pending Verification',
    qc_rejected: 'In Progress',
    qc_approved: 'QC Approved',
    delivered: 'Completed',
    completed: 'Completed',
    cancelled: 'Cancelled',
  };
  return map[raw] || raw || 'Assigned';
}

function normalizeServerJob(b) {
  const scheduled = b.scheduledSlot ? new Date(b.scheduledSlot) : null;
  const appointment =
    scheduled && !Number.isNaN(scheduled.getTime())
      ? `${scheduled.toISOString().split('T')[0]} ${scheduled.toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
        })}`
      : 'Scheduled Slot';

  const make = b.vehicleId?.make || 'Car';
  const model = b.vehicleId?.model || '';
  const reg = b.vehicleId?.regNumber || 'N/A';
  const vehicle = `${make} ${model} (${reg})`.trim();
  const category =
    Array.isArray(b.serviceIds) && b.serviceIds.length > 0
      ? b.serviceIds.map((s) => (typeof s === 'object' ? s.name : s)).join(', ')
      : b.serviceName || 'General Car Service';

  return {
    id: b.bookingCode || b._id,
    backendId: b._id,
    requestId: b.bookingCode || b._id,
    customerName: b.customerId?.name || 'Customer',
    customerPhone: b.customerId?.phone || '—',
    customerEmail: b.customerId?.email || '—',
    vehicle,
    vehicleMakeModel: `${make} ${model}`.trim(),
    vehicleReg: reg,
    category,
    problem: b.customerNotes || 'Standard scheduled maintenance.',
    address: b.pickupAddress || b.franchiseId?.address || b.franchiseId?.garageName || 'Assigned Workshop Bay',
    deliveryMode: b.deliveryMode || 'shop_visit',
    pincode: b.servicePincode || b.franchiseId?.pincode || '',
    appointment,
    supervisor: 'Service Supervisor (QC Desk)',
    estimatedAmount: Number(b.totalAmount || b.baseAmount || 0),
    priority: 'High',
    instructions: 'Follow standard CCCP checklist & upload QC notes before submission.',
    status: mapRawStatusToTechStatus(b.status),
    rawStatus: b.status || 'assigned',
    qcStatus: b.qcStatus || 'not_started',
    qcNotes: b.qcNotes || '',
    estimates: Array.isArray(b.estimates) ? b.estimates : [],
    inspectionNotes: b.qcNotes || '',
    diagnosis: '',
    workPerformed: '',
    completionNotes: '',
    partsUsed: [],
    beforeImages: [],
    afterImages: [],
    customerConfirmed: ['delivered', 'completed'].includes(b.status),
    history: [
      {
        time: b.createdAt ? new Date(b.createdAt).toLocaleString('en-IN') : 'Recent',
        action: `Booking ${b.bookingCode || b._id} assigned (${mapRawStatusToTechStatus(b.status)})`,
        by: 'Franchise Desk',
      },
    ],
  };
}

const INITIAL_STATE = {
  isAuthenticated: false,
  technician: {
    id: 'TECH-01',
    name: 'Technician',
    mobile: '9000000004',
    email: 'tech@ficcccp.in',
    address: 'AutoCare Hub Indiranagar, Bengaluru',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560038',
    category: 'Periodic & Engine Diagnostics',
    specialization: 'Multi-Brand Engine, Brakes & HVAC',
    experience: '6 Years',
    skills: ['OBD-II Diagnostics', 'Periodic Maintenance', 'Brake Systems', 'AC Repair'],
    serviceAreas: ['Indiranagar', 'Koramangala', 'Whitefield'],
    workingHours: '08:30 AM - 07:30 PM',
    verificationStatus: 'Approved',
    available: true,
    documents: {
      idProof: 'Aadhaar_Verified.pdf',
      addressProof: 'Utility_Bill_Verified.pdf',
      certificates: 'ASE_Master_Tech.pdf',
      experienceCert: 'Bosch_Service_Exp.pdf',
      bankDetails: 'HDFC •••• 4821 (IFSC: HDFC0000123)',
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
  referralWallet: {
    totalEarned: 0,
    pendingAmount: 0,
    paidAmount: 0,
    ledger: [],
    leads: [],
    config: null,
  },
  sparePartsCatalog: [
    { id: 'PRT-101', name: 'OEM Front Brake Pad Set', category: 'Brakes', unitPrice: 1200, stock: 14 },
    { id: 'PRT-102', name: '5W-30 Synthetic Engine Oil (4L)', category: 'Engine', unitPrice: 1850, stock: 22 },
    { id: 'PRT-103', name: 'Cabin Air Filter (HEPA)', category: 'AC & Electrical', unitPrice: 550, stock: 18 },
    { id: 'PRT-104', name: 'AC Refrigerant R134a Refill', category: 'AC & Electrical', unitPrice: 950, stock: 10 },
    { id: 'PRT-105', name: 'OEM Oil Filter', category: 'Engine', unitPrice: 350, stock: 30 },
  ],
  partsRequests: [],
  reports: [],
  payments: [],
  reviews: [
    {
      id: 'REV-401',
      customerName: 'Aarav Sharma',
      jobId: 'BK-2026-001',
      rating: 5,
      comment: 'Very thorough inspection and explained everything clearly.',
      date: '2026-10-19',
    },
  ],
  notifications: [],
  tickets: [
    { id: 'TKT-101', category: 'Payment', subject: 'Referral reward payout query', description: 'Confirmed referral payout cycle.', status: 'Resolved', date: '2026-12-01' },
  ],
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

  const authFetch = useCallback(
    async (url, options = {}, tokenOverride) => {
      const token = tokenOverride || authToken;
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
      if (!res.ok || json.success === false) {
        throw new Error(json.message || `Request failed (${res.status})`);
      }
      return json.data;
    },
    [authToken]
  );

  const refreshLiveData = useCallback(
    async (tokenOverride) => {
      const token = tokenOverride || authToken;
      if (!token) return;
      setLoadingLive(true);
      try {
        const [bookingsRaw, referralRaw, leadsRaw] = await Promise.all([
          authFetch('/api/v1/bookings', {}, token).catch(() => []),
          authFetch('/api/v1/technician/referral-earnings', {}, token).catch(() => null),
          authFetch('/api/v1/insurance/leads', {}, token).catch(() => []),
        ]);

        const bookingsArr = Array.isArray(bookingsRaw)
          ? bookingsRaw
          : Array.isArray(bookingsRaw?.bookings)
          ? bookingsRaw.bookings
          : [];
        const jobs = bookingsArr.map(normalizeServerJob);
        const requests = jobs.map((j) => ({
          id: j.id,
          backendId: j.backendId,
          customerName: j.customerName,
          customerPhone: j.customerPhone,
          vehicle: j.vehicle,
          category: j.category,
          problem: j.problem,
          address: j.address,
          appointment: j.appointment,
          priority: j.priority,
          estimatedCharges: j.estimatedAmount,
          assignedDate: j.appointment.split(' ')[0],
          status: j.rawStatus === 'assigned' ? 'Assigned' : j.rawStatus === 'in_progress' ? 'Accepted' : j.status,
          rawStatus: j.rawStatus,
          rejectionReason: '',
        }));

        const referralLeads = Array.isArray(leadsRaw)
          ? leadsRaw
          : Array.isArray(referralRaw?.leads)
          ? referralRaw.leads
          : [];

        const ledger = Array.isArray(referralRaw?.ledger) ? referralRaw.ledger : [];
        const totalEarned = Number(referralRaw?.totalEarned ?? ledger.reduce((s, r) => s + Number(r.amount || 0), 0));
        const paidAmount = Number(
          referralRaw?.paidAmount ??
            ledger.filter((r) => r.status === 'paid').reduce((s, r) => s + Number(r.amount || 0), 0)
        );
        const pendingAmount = Number(
          referralRaw?.pendingAmount ??
            ledger.filter((r) => r.status !== 'paid').reduce((s, r) => s + Number(r.amount || 0), 0)
        );

        const payments = [
          ...ledger.map((l) => ({
            id: l._id || `REF-${Date.now()}`,
            jobId: l.leadCode || l.leadId || 'Insurance Referral',
            serviceAmount: Number(l.amount || 0),
            commission: Number(l.amount || 0),
            deductions: 0,
            netPayable: Number(l.amount || 0),
            method: 'Referral Reward Wallet',
            date: l.creditedAt ? String(l.creditedAt).split('T')[0] : 'Recent',
            status: l.status === 'paid' ? 'Completed' : 'Pending',
          })),
          ...jobs
            .filter((j) => ['delivered', 'completed', 'qc_approved'].includes(j.rawStatus))
            .map((j) => ({
              id: `PAY-${j.id}`,
              jobId: j.id,
              serviceAmount: j.estimatedAmount,
              commission: Math.round(j.estimatedAmount * 0.25),
              deductions: 0,
              netPayable: Math.round(j.estimatedAmount * 0.25),
              method: 'Workshop Payout',
              date: j.appointment.split(' ')[0],
              status: ['delivered', 'completed'].includes(j.rawStatus) ? 'Completed' : 'Pending',
            })),
        ];

        const notifications = [
          ...jobs
            .filter((j) => j.rawStatus === 'assigned')
            .map((j) => ({
              id: `N-JOB-${j.id}`,
              title: 'New Assigned Job',
              message: `${j.id} — ${j.vehicle} (${j.category}) is assigned to you.`,
              time: j.appointment,
              read: false,
            })),
          ...jobs
            .filter((j) => j.rawStatus === 'qc_rejected')
            .map((j) => ({
              id: `N-QC-${j.id}`,
              title: 'QC Rework Requested',
              message: `${j.id}: ${j.qcNotes || 'Please inspect and resubmit QC.'}`,
              time: 'Needs attention',
              read: false,
            })),
        ];

        setState((prev) => ({
          ...prev,
          jobs,
          requests,
          payments,
          referralWallet: {
            totalEarned,
            pendingAmount,
            paidAmount,
            ledger,
            leads: referralLeads,
            config: referralRaw?.config || null,
          },
          notifications: notifications.length > 0 ? notifications : prev.notifications,
        }));
      } finally {
        setLoadingLive(false);
      }
    },
    [authToken, authFetch]
  );

  useEffect(() => {
    if (!authToken) return;
    let cancelled = false;
    fetch('/api/v1/auth/me/profile', {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then((res) => res.json().then((body) => ({ ok: res.ok, body })))
      .then(({ ok, body }) => {
        if (cancelled) return;
        const user = body?.data?.user;
        if (!ok || !body?.success || user?.role !== 'technician') {
          try {
            sessionStorage.removeItem(SESSION_TOKEN_KEY);
          } catch {
            // ignore
          }
          setAuthToken('');
          setState((prev) => ({ ...prev, isAuthenticated: false }));
          return;
        }
        setState((prev) => ({
          ...prev,
          isAuthenticated: true,
          technician: {
            ...prev.technician,
            id: user.techCode || user._id || prev.technician.id,
            name: user.name || prev.technician.name,
            email: user.email || prev.technician.email,
            mobile: user.phone || prev.technician.mobile,
            specialization: user.specialization || prev.technician.specialization,
            experience: user.experience || prev.technician.experience,
          },
        }));
        refreshLiveData(authToken);
      })
      .catch(() => {
        if (!cancelled) {
          setAuthToken('');
          setState((prev) => ({ ...prev, isAuthenticated: false }));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [authToken, refreshLiveData]);

  const updateState = (updater) => {
    setState((prev) => (typeof updater === 'function' ? updater(prev) : { ...prev, ...updater }));
  };

  const login = async (identifier, password) => {
    const res = await fetch('/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: String(identifier || '').trim(), password }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.success) {
      throw new Error(json.message || 'Invalid credentials.');
    }
    const user = json.data?.user;
    if (user?.role !== 'technician') {
      throw new Error('This account is not a Technician account. Please use the matching portal.');
    }
    const token = json.data?.token;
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
        id: user.techCode || user._id || prev.technician.id,
        name: user.name || prev.technician.name,
        email: user.email || prev.technician.email,
        mobile: user.phone || prev.technician.mobile,
        specialization: user.specialization || prev.technician.specialization,
        experience: user.experience || prev.technician.experience,
      },
    }));
    await refreshLiveData(token);
    return user;
  };

  const registerTech = (data) => {
    updateState((prev) => ({
      ...prev,
      technician: {
        ...prev.technician,
        ...data,
        verificationStatus: 'Under Verification',
      },
    }));
  };

  const logout = () => {
    try {
      sessionStorage.removeItem(SESSION_TOKEN_KEY);
    } catch {
      // ignore
    }
    setAuthToken('');
    setState({ ...INITIAL_STATE, isAuthenticated: false });
  };

  const startJob = async (jobId) => {
    const target = state.jobs.find((j) => j.id === jobId || j.backendId === jobId);
    const backendId = target?.backendId || jobId;
    await authFetch(`/api/v1/bookings/${backendId}/start`, {
      method: 'PATCH',
      body: JSON.stringify({}),
    });
    await refreshLiveData();
  };

  const acceptRequest = async (reqId) => {
    await startJob(reqId);
  };

  const rejectRequest = (reqId, reason) => {
    updateState((prev) => ({
      ...prev,
      requests: prev.requests.map((r) => (r.id === reqId ? { ...r, status: 'Rejected', rejectionReason: reason } : r)),
    }));
  };

  const submitEstimate = async (jobId, { description, amount, reason }) => {
    const target = state.jobs.find((j) => j.id === jobId || j.backendId === jobId);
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

  const submitQc = async (jobId, { qcNotes, checklist }) => {
    const target = state.jobs.find((j) => j.id === jobId || j.backendId === jobId);
    const backendId = target?.backendId || jobId;
    const res = await authFetch(`/api/v1/bookings/${backendId}/submit-qc`, {
      method: 'PATCH',
      body: JSON.stringify({
        qcNotes: String(qcNotes || '').trim(),
        qcChecklist: Array.isArray(checklist) ? checklist : [],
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

  const updateJob = async (jobId, updates, logAction) => {
    if (updates?.status === 'In Progress') {
      try {
        await startJob(jobId);
        return;
      } catch (err) {
        console.error(err);
      }
    }
    if (updates?.status === 'Completed' || updates?.status === 'Pending Verification') {
      try {
        await submitQc(jobId, { qcNotes: updates.completionNotes || updates.workPerformed || 'Work completed; ready for QC review.' });
        return;
      } catch (err) {
        console.error(err);
      }
    }
    updateState((prev) => ({
      ...prev,
      jobs: prev.jobs.map((j) => {
        if (j.id !== jobId) return j;
        const nextHistory = logAction
          ? [...j.history, { time: new Date().toLocaleString(), action: logAction, by: prev.technician.name }]
          : j.history;
        return { ...j, ...updates, history: nextHistory };
      }),
    }));
  };

  const requestSparePart = (jobId, part, qty) => {
    updateState((prev) => {
      const newReq = {
        id: `PRQ-${Math.floor(300 + Math.random() * 699)}`,
        jobId,
        partName: part.name,
        qty,
        status: 'Approved',
        date: new Date().toISOString().split('T')[0],
      };
      return {
        ...prev,
        partsRequests: [newReq, ...prev.partsRequests],
        jobs: prev.jobs.map((j) =>
          j.id === jobId
            ? {
                ...j,
                partsUsed: [...j.partsUsed, { id: part.id, name: part.name, qty, unitPrice: part.unitPrice }],
                history: [...j.history, { time: new Date().toLocaleString(), action: `Added part: ${part.name} x${qty}`, by: prev.technician.name }],
              }
            : j
        ),
      };
    });
  };

  const generateReport = (job) => {
    updateState((prev) => {
      const partsCost = (job.partsUsed || []).reduce((s, p) => s + p.unitPrice * p.qty, 0);
      const newReport = {
        id: `RPT-${Math.floor(7000 + Math.random() * 999)}`,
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
        refreshLiveData,
        updateState,
        login,
        registerTech,
        logout,
        acceptRequest,
        rejectRequest,
        startJob,
        submitEstimate,
        submitQc,
        submitInsuranceReferral,
        updateJob,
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
