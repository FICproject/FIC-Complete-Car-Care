import React, { createContext, useContext, useState, useEffect } from 'react';

const STORAGE_KEY = 'cccp_tech_shared_state_v1';

export const JOB_STATUSES = [
  'New',
  'Assigned',
  'Accepted',
  'Rejected',
  'Scheduled',
  'On The Way',
  'Arrived',
  'In Progress',
  'On Hold',
  'Parts Required',
  'Completed',
  'Pending Verification',
  'Closed',
  'Cancelled',
];

const INITIAL_STATE = {
  isAuthenticated: false,
  technician: {
    id: 'TECH-2041',
    name: 'Rajesh Kumar',
    mobile: '+91 98450 11223',
    email: 'rajesh.kumar@cccpcarcare.com',
    address: '24, 5th Cross, HAL 2nd Stage, Indiranagar',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560038',
    category: 'Periodic & Engine Diagnostics',
    specialization: 'Multi-Brand Engine, Brakes & HVAC',
    experience: '8 Years',
    skills: ['OBD-II Diagnostics', 'Periodic Maintenance', 'Brake Systems', 'AC Repair'],
    serviceAreas: ['Indiranagar', 'Koramangala', 'Whitefield'],
    workingHours: '08:30 AM - 07:30 PM',
    verificationStatus: 'Approved', // 'Not Submitted' | 'Under Verification' | 'Approved' | 'Rejected' | 'Resubmission Required'
    available: true,
    documents: {
      idProof: 'Aadhaar_Verified.pdf',
      addressProof: 'Utility_Bill_Verified.pdf',
      certificates: 'ASE_Master_Tech.pdf',
      experienceCert: 'Bosch_Service_Exp.pdf',
      bankDetails: 'HDFC ****4821 (IFSC: HDFC0000123)',
    },
    preferences: {
      emailAlerts: true,
      smsAlerts: true,
      pushAlerts: true,
      language: 'English',
      shareLocation: true,
    },
  },
  requests: [
    {
      id: 'REQ-9012',
      customerName: 'Aarav Sharma',
      customerPhone: '+91 98765 43210',
      vehicle: 'Hyundai Creta (KA-03-MN-4821)',
      category: 'Periodic Maintenance',
      problem: '40,000 km periodic service + slight vibration at 80 km/h.',
      address: '42, Indiranagar 100 Feet Road, Bengaluru 560038',
      appointment: '2026-12-06 10:00 AM',
      priority: 'High',
      estimatedCharges: 4898,
      assignedDate: '2026-12-04',
      status: 'Assigned', // 'New' | 'Assigned' | 'Accepted' | 'Rejected' | 'Expired'
      rejectionReason: '',
    },
    {
      id: 'REQ-9015',
      customerName: 'Priya Menon',
      customerPhone: '+91 98451 22334',
      vehicle: 'Honda City (KA-01-CD-7788)',
      category: 'AC Service',
      problem: 'AC cooling drops in afternoon traffic; foul odor from vents.',
      address: '18, 4th Block, Koramangala, Bengaluru 560034',
      appointment: '2026-12-07 02:00 PM',
      priority: 'Medium',
      estimatedCharges: 1999,
      assignedDate: '2026-12-04',
      status: 'New',
      rejectionReason: '',
    },
    {
      id: 'REQ-9004',
      customerName: 'Rohan Kulkarni',
      customerPhone: '+91 99001 55667',
      vehicle: 'Tata Nexon (KA-05-EF-3311)',
      category: 'Brake Service',
      problem: 'Squealing noise from front brakes when braking.',
      address: '77, ITPL Main Road, Whitefield, Bengaluru 560066',
      appointment: '2026-12-05 11:00 AM',
      priority: 'High',
      estimatedCharges: 1599,
      assignedDate: '2026-12-03',
      status: 'Accepted',
      rejectionReason: '',
    },
  ],
  jobs: [
    {
      id: 'JOB-5011',
      requestId: 'REQ-9004',
      customerName: 'Rohan Kulkarni',
      customerPhone: '+91 99001 55667',
      vehicle: 'Tata Nexon (KA-05-EF-3311)',
      category: 'Brake Service',
      problem: 'Squealing noise from front brakes when braking.',
      address: '77, ITPL Main Road, Whitefield, Bengaluru 560066',
      appointment: '2026-12-05 11:00 AM',
      supervisor: 'Suresh Iyer (Service Supervisor)',
      estimatedAmount: 1599,
      priority: 'High',
      instructions: 'Check front brake pads and rotor thickness; obtain customer approval if replacement needed.',
      status: 'In Progress',
      inspectionNotes: 'Front brake pads worn to 2mm. Rotors in good condition.',
      diagnosis: 'Replace front brake pad set and clean caliper pins.',
      workPerformed: 'Removed worn pads, cleaned calipers, installing OEM brake pads.',
      completionNotes: '',
      partsUsed: [
        { id: 'PRT-101', name: 'OEM Front Brake Pad Set', qty: 1, unitPrice: 1200 },
      ],
      beforeImages: ['https://images.unsplash.com/photo-1487754180451-c456f719a1fc?auto=format&fit=crop&w=400&q=80'],
      afterImages: [],
      customerConfirmed: false,
      history: [
        { time: '2026-12-03 04:00 PM', action: 'Job Assigned by Suresh Iyer', by: 'Supervisor' },
        { time: '2026-12-04 09:00 AM', action: 'Job Accepted', by: 'Rajesh Kumar' },
        { time: '2026-12-04 10:30 AM', action: 'Service Started', by: 'Rajesh Kumar' },
      ],
    },
    {
      id: 'JOB-5002',
      requestId: 'REQ-8980',
      customerName: 'Aarav Sharma',
      customerPhone: '+91 98765 43210',
      vehicle: 'Hyundai Creta (KA-03-MN-4821)',
      category: 'General Car Service',
      problem: 'Routine 6-month checkup and oil change.',
      address: '42, Indiranagar 100 Feet Road, Bengaluru 560038',
      appointment: '2026-10-18 09:00 AM',
      supervisor: 'Suresh Iyer (Service Supervisor)',
      estimatedAmount: 3302,
      priority: 'Normal',
      instructions: 'Standard 40-point checklist.',
      status: 'Completed',
      inspectionNotes: 'All fluids and filters checked.',
      diagnosis: 'Routine oil & filter replacement.',
      workPerformed: 'Replaced engine oil, oil filter, and completed 40-point inspection.',
      completionNotes: 'Road tested and delivered on time.',
      partsUsed: [
        { id: 'PRT-102', name: '5W-30 Synthetic Engine Oil (4L)', qty: 1, unitPrice: 1850 },
      ],
      beforeImages: ['https://images.unsplash.com/photo-1632823471565-1ecdf5c6da44?auto=format&fit=crop&w=400&q=80'],
      afterImages: ['https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=400&q=80'],
      customerConfirmed: true,
      history: [
        { time: '2026-10-18 09:00 AM', action: 'Arrived & Started', by: 'Rajesh Kumar' },
        { time: '2026-10-18 04:30 PM', action: 'Completed & Confirmed', by: 'Rajesh Kumar' },
      ],
    },
  ],
  sparePartsCatalog: [
    { id: 'PRT-101', name: 'OEM Front Brake Pad Set', category: 'Brakes', unitPrice: 1200, stock: 14 },
    { id: 'PRT-102', name: '5W-30 Synthetic Engine Oil (4L)', category: 'Engine', unitPrice: 1850, stock: 22 },
    { id: 'PRT-103', name: 'Cabin Air Filter (HEPA)', category: 'AC & Electrical', unitPrice: 550, stock: 18 },
    { id: 'PRT-104', name: 'AC Refrigerant R134a Refill', category: 'AC & Electrical', unitPrice: 950, stock: 10 },
    { id: 'PRT-105', name: 'OEM Oil Filter', category: 'Engine', unitPrice: 350, stock: 30 },
  ],
  partsRequests: [
    { id: 'PRQ-301', jobId: 'JOB-5011', partName: 'OEM Front Brake Pad Set', qty: 1, status: 'Approved', date: '2026-12-04' },
  ],
  reports: [
    {
      id: 'RPT-7001',
      jobId: 'JOB-5002',
      customerName: 'Aarav Sharma',
      technicianName: 'Rajesh Kumar',
      problem: 'Routine 6-month checkup and oil change.',
      findings: 'All fluids and filters checked.',
      diagnosis: 'Routine oil & filter replacement.',
      workPerformed: 'Replaced engine oil, oil filter, and completed 40-point inspection.',
      partsCost: 1850,
      labourCharges: 1452,
      additionalCharges: 0,
      completionDate: '2026-10-18',
      customerConfirmed: true,
    },
  ],
  payments: [
    {
      id: 'PAY-8801',
      jobId: 'JOB-5002',
      serviceAmount: 3302,
      commission: 1980,
      deductions: 150,
      netPayable: 1830,
      method: 'Bank Transfer (NEFT)',
      date: '2026-10-20',
      status: 'Completed',
    },
    {
      id: 'PAY-8814',
      jobId: 'JOB-5011',
      serviceAmount: 2799,
      commission: 1680,
      deductions: 0,
      netPayable: 1680,
      method: 'Bank Transfer (NEFT)',
      date: 'Pending',
      status: 'Pending',
    },
  ],
  reviews: [
    {
      id: 'REV-401',
      customerName: 'Aarav Sharma',
      jobId: 'JOB-5002',
      rating: 5,
      comment: 'Very thorough inspection and explained everything clearly.',
      date: '2026-10-19',
    },
  ],
  notifications: [
    { id: 'N-1', title: 'New Assignment', message: 'REQ-9012 (Hyundai Creta) assigned to you.', time: '10 mins ago', read: false },
    { id: 'N-2', title: 'Parts Approved', message: 'OEM Front Brake Pad Set approved for JOB-5011.', time: '1 hour ago', read: false },
    { id: 'N-3', title: 'Payment Credited', message: '₹1,830 credited for JOB-5002.', time: '2 days ago', read: true },
  ],
  tickets: [
    { id: 'TKT-101', category: 'Payment', subject: 'TDS deduction query', description: 'Clarification on TDS for October payout.', status: 'Resolved', date: '2026-10-22' },
  ],
};

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : INITIAL_STATE;
  } catch {
    return INITIAL_STATE;
  }
}

const TechContext = createContext(null);

export function TechProvider({ children }) {
  const [state, setState] = useState(loadState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  // Sync across tabs/apps (Website <-> Mobile App)
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          setState(JSON.parse(e.newValue));
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const updateState = (updater) => {
    setState((prev) => (typeof updater === 'function' ? updater(prev) : { ...prev, ...updater }));
  };

  const login = (emailOrMobile) => {
    updateState((prev) => ({
      ...prev,
      isAuthenticated: true,
      technician: {
        ...prev.technician,
        email: emailOrMobile?.includes('@') ? emailOrMobile : prev.technician.email,
      },
    }));
  };

  const registerTech = (data) => {
    updateState((prev) => ({
      ...prev,
      isAuthenticated: true,
      technician: {
        ...prev.technician,
        ...data,
        verificationStatus: 'Under Verification',
      },
    }));
  };

  const logout = () => updateState({ isAuthenticated: false });

  const acceptRequest = (reqId) => {
    updateState((prev) => {
      const req = prev.requests.find((r) => r.id === reqId);
      if (!req || req.status === 'Accepted') return prev;
      const newJobId = `JOB-${Math.floor(5100 + Math.random() * 899)}`;
      const newJob = {
        id: newJobId,
        requestId: req.id,
        customerName: req.customerName,
        customerPhone: req.customerPhone,
        vehicle: req.vehicle,
        category: req.category,
        problem: req.problem,
        address: req.address,
        appointment: req.appointment,
        supervisor: 'Suresh Iyer (Service Supervisor)',
        estimatedAmount: req.estimatedCharges,
        priority: req.priority,
        instructions: 'Follow standard CCCP checklist.',
        status: 'Accepted',
        inspectionNotes: '',
        diagnosis: '',
        workPerformed: '',
        completionNotes: '',
        partsUsed: [],
        beforeImages: [],
        afterImages: [],
        customerConfirmed: false,
        history: [{ time: new Date().toLocaleString(), action: 'Request Accepted & Job Created', by: prev.technician.name }],
      };
      return {
        ...prev,
        requests: prev.requests.map((r) => (r.id === reqId ? { ...r, status: 'Accepted' } : r)),
        jobs: [newJob, ...prev.jobs],
        notifications: [
          { id: `N-${Date.now()}`, title: 'Job Accepted', message: `You accepted ${req.id} (${newJobId}).`, time: 'Just now', read: false },
          ...prev.notifications,
        ],
      };
    });
  };

  const rejectRequest = (reqId, reason) => {
    updateState((prev) => ({
      ...prev,
      requests: prev.requests.map((r) => (r.id === reqId ? { ...r, status: 'Rejected', rejectionReason: reason } : r)),
    }));
  };

  const updateJob = (jobId, updates, logAction) => {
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
      const partsCost = job.partsUsed.reduce((s, p) => s + p.unitPrice * p.qty, 0);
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

  return (
    <TechContext.Provider
      value={{
        state,
        updateState,
        login,
        registerTech,
        logout,
        acceptRequest,
        rejectRequest,
        updateJob,
        requestSparePart,
        generateReport,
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
