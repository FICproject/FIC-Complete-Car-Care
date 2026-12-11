import React, { createContext, useContext, useState, useEffect } from 'react';

const STORAGE_KEY = 'cccp_franchise_portal_v1';
const AUTH_KEY = 'cccp_franchise_auth';

const INITIAL_DATA = {
  profile: {
    franchiseId: 'FRN-BLR-014',
    businessName: 'FIC Franchise — Indiranagar Hub',
    ownerName: 'Vikramaditya Rao',
    email: 'owner.indiranagar@cccpcarcare.com',
    mobile: '+91 98450 11223',
    address: '128, 12th Main Road, HAL 2nd Stage, Indiranagar, Bengaluru, Karnataka 560038',
    gstNumber: '29AABCF1234D1Z5',
    bankAccount: 'HDFC Bank •••• 4821',
  },
  technicians: [
    { id: 'TECH-101', name: 'Ramesh Kumar', mobile: '+91 98801 22334', email: 'ramesh@cccp.in', specialization: 'Engine & Periodic', experience: '6 yrs', availability: 'Available', status: 'Active', rating: 4.8, completedJobs: 142 },
    { id: 'TECH-102', name: 'Suresh Babu', mobile: '+91 98801 33445', email: 'suresh@cccp.in', specialization: 'AC & Electrical', experience: '5 yrs', availability: 'Busy', status: 'Active', rating: 4.7, completedJobs: 118 },
    { id: 'TECH-103', name: 'Karthik Gowda', mobile: '+91 98801 44556', email: 'karthik@cccp.in', specialization: 'Brakes & Suspension', experience: '4 yrs', availability: 'Available', status: 'Active', rating: 4.9, completedJobs: 96 },
    { id: 'TECH-104', name: 'Manoj Verma', mobile: '+91 98801 55667', email: 'manoj@cccp.in', specialization: 'Detailing & Wash', experience: '3 yrs', availability: 'On Leave', status: 'Active', rating: 4.6, completedJobs: 84 },
  ],
  bookings: [
    { id: 'BK-2026-9067', customerName: 'Aarav Sharma', mobile: '+91 98765 43210', email: 'aarav.sharma@example.com', vehicleBrand: 'Hyundai', vehicleModel: 'Creta', regNumber: 'KA-03-MN-4821', fuelType: 'Petrol', serviceCategory: 'General Car Service', complaint: 'Periodic 30,000 km service & AC filter check', date: '2026-12-08', time: '10:00 AM', location: 'Indiranagar Hub', amount: 4499, status: 'Confirmed', technicianId: 'TECH-101' },
    { id: 'BK-2026-8841', customerName: 'Priya Nair', mobile: '+91 98451 99887', email: 'priya.nair@example.com', vehicleBrand: 'Maruti Suzuki', vehicleModel: 'Swift', regNumber: 'KA-01-AB-9012', fuelType: 'Petrol', serviceCategory: 'AC Service', complaint: 'Low cooling in cabin', date: '2026-12-08', time: '11:30 AM', location: 'Indiranagar Hub', amount: 2499, status: 'In Progress', technicianId: 'TECH-102' },
    { id: 'BK-2026-9102', customerName: 'Rohan Mehta', mobile: '+91 99001 77665', email: 'rohan.m@example.com', vehicleBrand: 'Tata', vehicleModel: 'Nexon', regNumber: 'KA-05-CD-3344', fuelType: 'Diesel', serviceCategory: 'Brake Repair', complaint: 'Squeaking noise from front brake pads', date: '2026-12-09', time: '09:30 AM', location: 'Indiranagar Hub', amount: 3200, status: 'Pending', technicianId: '' },
    { id: 'BK-2026-8412', customerName: 'Sneha Reddy', mobile: '+91 97400 11229', email: 'sneha.r@example.com', vehicleBrand: 'Honda', vehicleModel: 'City', regNumber: 'KA-02-EF-7788', fuelType: 'Petrol', serviceCategory: 'Wheel Alignment', complaint: 'Steering pulling slightly left', date: '2026-12-06', time: '02:00 PM', location: 'Indiranagar Hub', amount: 1299, status: 'Completed', technicianId: 'TECH-103' },
  ],
  jobs: [
    { id: 'JOB-501', bookingId: 'BK-2026-9067', vehicle: 'Hyundai Creta (KA-03-MN-4821)', customer: 'Aarav Sharma', technicianId: 'TECH-101', service: 'General Car Service', status: 'Assigned', progress: 25, reportStatus: 'Pending' },
    { id: 'JOB-502', bookingId: 'BK-2026-8841', vehicle: 'Maruti Suzuki Swift (KA-01-AB-9012)', customer: 'Priya Nair', technicianId: 'TECH-102', service: 'AC Service', status: 'In Progress', progress: 65, reportStatus: 'Pending' },
    { id: 'JOB-503', bookingId: 'BK-2026-8412', vehicle: 'Honda City (KA-02-EF-7788)', customer: 'Sneha Reddy', technicianId: 'TECH-103', service: 'Wheel Alignment', status: 'Pending Verification', progress: 100, reportStatus: 'Submitted' },
  ],
  inventory: [
    { id: 'PRT-01', name: 'Synthetic Engine Oil 5W-30 (4L)', partNo: 'OIL-5W30-4L', brand: 'Castrol', category: 'Lubricants', qty: 18, minQty: 10, price: 1850, supplier: 'AutoParts India' },
    { id: 'PRT-02', name: 'Front Brake Pad Set', partNo: 'BRK-HY-201', brand: 'Bosch', category: 'Brakes', qty: 4, minQty: 6, price: 2100, supplier: 'Bosch Direct' },
    { id: 'PRT-03', name: 'Cabin AC Air Filter', partNo: 'FLT-AC-09', brand: 'Mahle', category: 'Filters', qty: 3, minQty: 8, price: 450, supplier: 'Metro Spares' },
    { id: 'PRT-04', name: '12V 45Ah Car Battery', partNo: 'BAT-AM-45', brand: 'Amaron', category: 'Electrical', qty: 7, minQty: 4, price: 4200, supplier: 'Amaron Hub' },
  ],
  partsRequests: [
    { id: 'REQ-301', jobId: 'JOB-502', technician: 'Suresh Babu', partName: 'Cabin AC Air Filter', qty: 1, status: 'Pending' },
    { id: 'REQ-302', jobId: 'JOB-501', technician: 'Ramesh Kumar', partName: 'Synthetic Engine Oil 5W-30 (4L)', qty: 1, status: 'Approved' },
  ],
  externalPurchases: [
    { id: 'EXT-201', technician: 'Suresh Babu', bookingId: 'BK-2026-8841', partName: 'AC Compressor Relay', shop: 'SLV Auto Electricals', amount: 680, date: '2026-12-08', status: 'Bill Uploaded' },
  ],
  invoices: [
    { id: 'INV-2026-401', bookingId: 'BK-2026-8412', customer: 'Sneha Reddy', vehicle: 'KA-02-EF-7788', subtotal: 1299, gst: 234, total: 1533, status: 'Paid', date: '2026-12-06', method: 'UPI' },
    { id: 'INV-2026-402', bookingId: 'BK-2026-8841', customer: 'Priya Nair', vehicle: 'KA-01-AB-9012', subtotal: 2499, gst: 450, total: 2949, status: 'Pending', date: '2026-12-08', method: 'Pending' },
  ],
  expenses: [
    { id: 'EXP-01', title: 'Workshop Rent (December)', category: 'Rent', amount: 45000, date: '2026-12-01' },
    { id: 'EXP-02', title: 'Bosch Brake Pads Restock', category: 'Inventory', amount: 16800, date: '2026-12-04' },
    { id: 'EXP-03', title: 'Electricity & Compressed Air', category: 'Utilities', amount: 8200, date: '2026-12-05' },
  ],
  reviews: [
    { id: 'REV-01', customer: 'Sneha Reddy', service: 'Wheel Alignment', technician: 'Karthik Gowda', rating: 5, comment: 'Quick and accurate alignment, steering feels great!', date: '2026-12-06', reply: '' },
    { id: 'REV-02', customer: 'Aarav Sharma', service: 'General Car Service', technician: 'Ramesh Kumar', rating: 4, comment: 'Transparent estimate and timely updates.', date: '2026-11-22', reply: 'Thank you for choosing Indiranagar Hub!' },
  ],
  notifications: [
    { id: 'N-1', title: 'New Customer Booking', message: 'BK-2026-9102 (Tata Nexon) received for Brake Repair.', date: '2026-12-08', read: false, to: '/franchise/bookings' },
    { id: 'N-2', title: 'Low Stock Alert', message: 'Cabin AC Air Filter is below minimum stock (3 left).', date: '2026-12-08', read: false, to: '/franchise/inventory' },
    { id: 'N-3', title: 'Service Report Submitted', message: 'Karthik Gowda submitted report for JOB-503.', date: '2026-12-06', read: true, to: '/franchise/reports/service' },
  ],
  centres: [
    { id: 'CTR-01', name: 'CCCP Hub — Indiranagar', city: 'Bengaluru', capacity: '8 Bays', hours: '8:00 AM – 8:00 PM', status: 'Active' },
    { id: 'CTR-02', name: 'CCCP Express — Koramangala', city: 'Bengaluru', capacity: '4 Bays', hours: '8:30 AM – 7:30 PM', status: 'Active' },
  ],
  tickets: [
    { id: 'TKT-101', subject: 'POS Terminal Sync Delay', priority: 'Medium', status: 'Open', date: '2026-12-07' },
  ],
};

const FranchiseContext = createContext(null);

export function FranchiseProvider({ children }) {
  const [isAuth, setIsAuth] = useState(() => localStorage.getItem(AUTH_KEY) === 'true');
  const [data, setData] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? { ...INITIAL_DATA, ...JSON.parse(raw) } : INITIAL_DATA;
    } catch {
      return INITIAL_DATA;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // ignore
    }
  }, [data]);

  const login = () => {
    localStorage.setItem(AUTH_KEY, 'true');
    setIsAuth(true);
  };

  const logout = () => {
    localStorage.removeItem(AUTH_KEY);
    setIsAuth(false);
  };

  const updateBooking = (id, patch) => {
    setData((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) => (b.id === id ? { ...b, ...patch } : b)),
    }));
  };

  const updateJob = (id, patch) => {
    setData((prev) => ({
      ...prev,
      jobs: prev.jobs.map((j) => (j.id === id ? { ...j, ...patch } : j)),
    }));
  };

  const addTechnician = (tech) => {
    setData((prev) => ({
      ...prev,
      technicians: [{ ...tech, id: `TECH-${Math.floor(105 + Math.random() * 890)}`, status: 'Active', rating: 4.5, completedJobs: 0 }, ...prev.technicians],
    }));
  };

  const updateTechnician = (id, patch) => {
    setData((prev) => ({
      ...prev,
      technicians: prev.technicians.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    }));
  };

  const addPart = (part) => {
    setData((prev) => ({
      ...prev,
      inventory: [{ ...part, id: `PRT-${Math.floor(10 + Math.random() * 89)}` }, ...prev.inventory],
    }));
  };

  const updatePart = (id, patch) => {
    setData((prev) => ({
      ...prev,
      inventory: prev.inventory.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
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

  const updateProfile = (patch) => {
    setData((prev) => ({ ...prev, profile: { ...prev.profile, ...patch } }));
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
        login,
        logout,
        data,
        updateBooking,
        updateJob,
        addTechnician,
        updateTechnician,
        addPart,
        updatePart,
        updatePartsRequest,
        updateExternalPurchase,
        addInvoice,
        updateInvoice,
        replyReview,
        markNotificationRead,
        markAllNotificationsRead,
        updateProfile,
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
