import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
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
const API_BASE = import.meta.env.VITE_API_URL || '/api/v1';

const STATUS_LABEL_MAP = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  assigned: 'Assigned',
  in_progress: 'In Progress',
  qc_pending: 'QC Inspection',
  rework_required: 'In Progress',
  completed: 'Completed',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

const STATUS_STAGE_INDEX = {
  pending: 0,
  confirmed: 0,
  assigned: 1,
  in_progress: 2,
  qc_pending: 3,
  rework_required: 2,
  completed: 4,
  delivered: 5,
  cancelled: 0,
};

function mapBackendBooking(b, allEstimates = []) {
  const rawStatus = String(b.status || 'confirmed').toLowerCase();
  const ests = allEstimates
    .filter((e) => String(e.bookingId) === String(b._id))
    .map((e) => ({
      id: e._id,
      title: (e.items || []).map((it) => `${it.name}${it.qty > 1 ? ` ×${it.qty}` : ''}`).join(', ') || 'Additional Work',
      reason: e.notes || 'Recommended during inspection',
      estimatedCost: Number(e.totalAmount || 0),
      status: e.status === 'approved' ? 'Approved' : e.status === 'rejected' ? 'Rejected' : 'Pending',
      items: e.items || [],
    }));

  const veh = b.vehicleSnapshot || {};
  const vehicleLabel =
    [veh.make, veh.model].filter(Boolean).join(' ') || b.vehicleModel || 'Vehicle';
  const regNo = veh.registrationNumber || b.vehicleRegNo || '';
  const price = Number(b.totalAmount || b.price || 0);
  const serviceName = b.servicePackage?.serviceName || b.serviceName || 'Car Care Service';

  return {
    id: b.bookingCode || b._id,
    _id: b._id,
    vehicleId: b.vehicleId || '',
    vehicleLabel: regNo ? `${vehicleLabel} (${regNo})` : vehicleLabel,
    vehicleRegNo: regNo,
    services: [serviceName],
    serviceMode: b.serviceMode || 'shop_visit',
    servicePincode: b.servicePincode || b.franchiseId?.pincode || '',
    serviceAddress: b.serviceAddress || b.franchiseId?.address || '',
    centerId: b.franchiseId?._id || '',
    centerName: b.franchiseId?.garageName || 'CCCP Verified Hub',
    centerCode: b.franchiseId?.franchiseCode || '',
    date: b.scheduledDate || (b.createdAt ? String(b.createdAt).slice(0, 10) : ''),
    timeSlot: b.scheduledSlot || b.timeSlot || '10:00 AM - 12:00 PM',
    notes: b.notes || '',
    status: STATUS_LABEL_MAP[rawStatus] || b.status || 'Confirmed',
    rawStatus,
    currentStageIndex: STATUS_STAGE_INDEX[rawStatus] ?? 0,
    technician: b.assignedTechId
      ? {
          name: b.assignedTechId.name || 'Assigned Technician',
          phone: b.assignedTechId.phone || '',
          specialization: 'Certified CCCP Technician',
        }
      : null,
    charges: Number(b.price || price),
    discount: 0,
    taxes: Number(b.gstAmount || 0),
    amount: price,
    totalAmount: price,
    advancePaid: Number(b.advancePaid || 0),
    balanceDue: Number(b.balanceDue ?? Math.max(0, price - Number(b.advancePaid || 0))),
    paymentStatus:
      b.paymentStatus ||
      (Number(b.advancePaid || 0) > 0 && Number(b.balanceDue ?? price - Number(b.advancePaid || 0)) > 0
        ? '25% Advance Paid'
        : ['completed', 'delivered'].includes(rawStatus)
        ? 'Paid'
        : 'Pending'),
    lastUpdated: b.updatedAt ? new Date(b.updatedAt).toLocaleString('en-IN') : 'Recently',
    additionalRepairs: ests,
    delayRemarks: b.delayRemarks || '',
    qcRemarks: b.qcRemarks || b.qcNotes || '',
  };
}

function mapBackendVehicle(v) {
  return {
    id: v._id,
    _id: v._id,
    regNumber: v.registrationNumber || v.regNumber || '',
    brand: v.make || v.brand || 'Car',
    model: v.model || '',
    year: v.year || new Date().getFullYear(),
    fuelType: v.fuelType || 'Petrol',
    transmission: v.transmission || 'Manual',
    color: v.color || '',
    image: v.image || '/images/service-center.jpg',
  };
}

export function CustomerProvider({ children }) {
  const [authToken, setAuthToken] = useState(() => localStorage.getItem('cccp_customer_token') || null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isAuthChecking, setIsAuthChecking] = useState(() => Boolean(localStorage.getItem('cccp_customer_token')));
  const [customer, setCustomer] = useState(INITIAL_CUSTOMER);
  const [vehicles, setVehicles] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [invoices, setInvoices] = useState(INITIAL_INVOICES);
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);
  const [reviews, setReviews] = useState(INITIAL_REVIEWS);
  const [tickets, setTickets] = useState(INITIAL_TICKETS);
  const [emergencyRequests, setEmergencyRequests] = useState([]);
  const [insuranceLeads, setInsuranceLeads] = useState([]);
  const [selectedCenterId, setSelectedCenterId] = useState('');
  const [liveCatalog, setLiveCatalog] = useState([]);
  const [liveFranchises, setLiveFranchises] = useState([]);

  const addNotification = useCallback((title, message, type = 'info') => {
    setNotifications((prev) => [
      { id: `not-${Date.now()}-${Math.random()}`, title, message, date: 'Just now', read: false, type },
      ...prev,
    ]);
  }, []);

  const authHeaders = useCallback(
    (tokenOverride) => {
      const tk = tokenOverride ?? authToken;
      return tk
        ? { 'Content-Type': 'application/json', Authorization: `Bearer ${tk}` }
        : { 'Content-Type': 'application/json' };
    },
    [authToken]
  );

  // Restore authenticated session on mount/refresh
  useEffect(() => {
    const savedToken = localStorage.getItem('cccp_customer_token');
    if (!savedToken) {
      setIsAuthChecking(false);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${API_BASE}/auth/me`, {
          headers: { Authorization: `Bearer ${savedToken}` },
        });
        const payload = await res.json().catch(() => null);
        if (!cancelled && res.ok && payload?.success && payload?.data?.user) {
          setAuthToken(savedToken);
          hydrateUserProfile(payload.data.user);
          setIsAuthenticated(true);
          await syncCustomerData(savedToken);
        } else if (!cancelled && (res.status === 401 || res.status === 403)) {
          localStorage.removeItem('cccp_customer_token');
          setAuthToken(null);
          setIsAuthenticated(false);
        }
      } catch {
        // Keep token on transient network errors
      } finally {
        if (!cancelled) setIsAuthChecking(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Load public catalog & verified workshops on mount
  useEffect(() => {
    fetch(`${API_BASE}/services/public`)
      .then((r) => r.json())
      .then((res) => {
        if (res?.success && Array.isArray(res.data) && res.data.length > 0) {
          setLiveCatalog(res.data);
          return;
        }
        return fetch(`${API_BASE}/public/catalog`)
          .then((r) => r.json())
          .then((catRes) => {
            if (catRes?.success && Array.isArray(catRes.data)) setLiveCatalog(catRes.data);
          });
      })
      .catch(() => {});

    fetch(`${API_BASE}/public/franchises-by-pincode`)
      .then((r) => r.json())
      .then((res) => {
        if (res?.success && Array.isArray(res.data)) setLiveFranchises(res.data);
      })
      .catch(() => {});
  }, []);

  const fetchFranchisesByPincode = useCallback(async (pincode = '', mode = '') => {
    try {
      const qs = new URLSearchParams();
      if (pincode && String(pincode).trim().length === 6) qs.set('pincode', String(pincode).trim());
      if (mode) qs.set('mode', mode);
      const res = await fetch(`${API_BASE}/public/franchises-by-pincode?${qs.toString()}`);
      const payload = await res.json().catch(() => ({}));
      if (res.ok && payload?.success && Array.isArray(payload.data)) {
        setLiveFranchises(payload.data);
        return payload.data;
      }
    } catch {
      // ignore
    }
    return liveFranchises;
  }, [liveFranchises]);

  const syncCustomerData = useCallback(
    async (tokenOverride) => {
      const tk = tokenOverride ?? authToken;
      if (!tk) return;
      try {
        const headers = { Authorization: `Bearer ${tk}` };
        const [vehRes, bkRes, sosRes, insRes] = await Promise.all([
          fetch(`${API_BASE}/vehicles`, { headers }).then((r) => r.json()).catch(() => null),
          fetch(`${API_BASE}/bookings`, { headers }).then((r) => r.json()).catch(() => null),
          fetch(`${API_BASE}/emergency-bookings`, { headers }).then((r) => r.json()).catch(() => null),
          fetch(`${API_BASE}/insurance/leads`, { headers }).then((r) => r.json()).catch(() => null),
        ]);

        if (vehRes?.success && Array.isArray(vehRes.data)) {
          setVehicles(vehRes.data.map(mapBackendVehicle));
        }
        if (bkRes?.success && bkRes.data) {
          const list = Array.isArray(bkRes.data.bookings) ? bkRes.data.bookings : [];
          const ests = Array.isArray(bkRes.data.estimates) ? bkRes.data.estimates : [];
          const backendMapped = list.map((b) => mapBackendBooking(b, ests));
          let localSaved = [];
          try {
            localSaved = JSON.parse(localStorage.getItem('cccp_local_bookings') || '[]');
            if (!Array.isArray(localSaved)) localSaved = [];
          } catch {
            localSaved = [];
          }
          const seenIds = new Set(backendMapped.map((b) => b.id));
          const merged = [...backendMapped, ...localSaved.filter((b) => b && !seenIds.has(b.id) && b.id !== 'BK-2026-2484')];
          setBookings(merged);
        }
        if (sosRes?.success && Array.isArray(sosRes.data)) {
          setEmergencyRequests(sosRes.data);
        }
        if (insRes?.success && Array.isArray(insRes.data)) {
          setInsuranceLeads(insRes.data);
        }
      } catch {
        // keep current state on network hiccup
      }
    },
    [authToken]
  );

  const syncInsuranceLeads = useCallback(
    async (tokenOverride) => {
      const tk = tokenOverride ?? authToken;
      if (!tk) return [];
      try {
        const res = await fetch(`${API_BASE}/insurance/leads`, {
          headers: { Authorization: `Bearer ${tk}` },
        });
        const payload = await res.json().catch(() => null);
        if (res.ok && payload?.success && Array.isArray(payload.data)) {
          setInsuranceLeads(payload.data);
          return payload.data;
        }
      } catch {
        // keep current state
      }
      return [];
    },
    [authToken]
  );

  const submitInsuranceLead = useCallback(
    async (formPayload) => {
      if (!authToken) {
        return { success: false, message: 'Please log in to submit an insurance request.' };
      }
      try {
        const res = await fetch(`${API_BASE}/insurance/leads`, {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify(formPayload),
        });
        const payload = await res.json().catch(() => ({}));
        if (!res.ok || !payload?.success) {
          return {
            success: false,
            message: payload?.message || 'Unable to submit your insurance request.',
          };
        }
        if (payload.data) {
          setInsuranceLeads((prev) => [payload.data, ...prev.filter((x) => x._id !== payload.data._id)]);
        }
        addNotification(
          'Insurance Request Sent',
          `Your request for ${formPayload.vehicleRegNo} was sent to our Insurance Supervisor desk.`,
          'info'
        );
        return { success: true, data: payload.data, message: payload.message };
      } catch {
        return { success: false, message: 'Network error while submitting insurance request.' };
      }
    },
    [authToken, authHeaders, addNotification]
  );

  const payInsuranceLead = useCallback(
    async (leadId, paymentMethod = 'UPI') => {
      if (!authToken) {
        return { success: false, message: 'Please log in to complete insurance payment.' };
      }
      try {
        const res = await fetch(`${API_BASE}/insurance/leads/${leadId}/pay`, {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify({ paymentMethod }),
        });
        const payload = await res.json().catch(() => ({}));
        if (!res.ok || !payload?.success) {
          return {
            success: false,
            message: payload?.message || 'Unable to process insurance payment right now.',
          };
        }
        if (payload.data) {
          setInsuranceLeads((prev) =>
            prev.map((item) => (item._id === payload.data._id ? payload.data : item))
          );
          addNotification(
            'Insurance Payment Completed',
            `Payment of ₹${Number(payload.data.paidAmount || payload.data.quotedPremium || 0).toLocaleString('en-IN')} confirmed via ${payload.data.paymentMethod || paymentMethod}. Your policy document will be uploaded shortly.`,
            'success'
          );
        }
        return { success: true, data: payload.data, message: payload.message };
      } catch {
        return { success: false, message: 'Network error while processing insurance payment.' };
      }
    },
    [authToken, authHeaders, addNotification]
  );

  const downloadInsuranceDocument = useCallback(
    async (leadId, fallbackName = 'Car_Insurance_Policy.pdf') => {
      if (!authToken) {
        return { success: false, message: 'Please log in to download your insurance policy.' };
      }
      try {
        const res = await fetch(`${API_BASE}/insurance/leads/${leadId}/document`, {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        if (!res.ok) {
          const errPayload = await res.json().catch(() => ({}));
          return {
            success: false,
            message: errPayload?.message || 'Policy document is not available for download yet.',
          };
        }
        const blob = await res.blob();
        const disposition = res.headers.get('Content-Disposition') || '';
        const match = disposition.match(/filename="?([^";]+)"?/i);
        const fileName = (match && match[1]) || fallbackName;
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        return { success: true, fileName };
      } catch {
        return { success: false, message: 'Network error while downloading your insurance policy.' };
      }
    },
    [authToken]
  );

  const hydrateUserProfile = useCallback((user, fallback = {}) => {
    const displayName = user.name || fallback.name || 'Customer';
    const locationStr = [
      user.exactLocation || user.address || fallback.exactLocation,
      user.city || fallback.city,
      user.district || fallback.district,
      user.state || fallback.state,
      user.pincode || fallback.pincode,
    ]
      .filter(Boolean)
      .join(', ');
    setCustomer((prev) => ({
      ...prev,
      id: user._id || prev.id,
      name: displayName,
      email: user.email || fallback.email || prev.email,
      mobile: user.phone || fallback.mobile || prev.mobile,
      city: user.city || fallback.city || prev.city || 'Bengaluru',
      pincode: user.pincode || fallback.pincode || prev.pincode || '560038',
      referralCode: user.referralCode || prev.referralCode || '',
      address: locationStr || prev.address,
      avatarInitials: displayName
        .split(' ')
        .filter(Boolean)
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2),
    }));
  }, []);

  const login = async (emailOrMobile, password = 'Password@123') => {
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: String(emailOrMobile || '').trim(),
          password: String(password || ''),
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok || !payload?.success || !payload?.data?.token) {
        return {
          success: false,
          message: payload?.message || 'Invalid email/mobile or password.',
        };
      }
      const { token, user } = payload.data;
      localStorage.setItem('cccp_customer_token', token);
      setAuthToken(token);
      hydrateUserProfile(user, { email: emailOrMobile });
      setIsAuthenticated(true);
      await syncCustomerData(token);
      return { success: true, user };
    } catch {
      return { success: false, message: 'Unable to reach the server. Please try again.' };
    }
  };

  const register = async (data) => {
    try {
      const res = await fetch(`${API_BASE}/auth/register/customer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: data.name,
          email: data.email,
          phone: data.mobile,
          password: data.password,
          city: data.city || '',
          pincode: data.pincode || '',
          referralCode: data.referralCode || '',
          primaryVehicle: data.vehicleRegNo
            ? { regNumber: data.vehicleRegNo, fuelType: data.fuelType || 'Petrol' }
            : undefined,
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok || !payload?.success) {
        return {
          success: false,
          message: payload?.message || 'Could not create account. Please check your details.',
        };
      }

      const token = payload.data?.token || null;
      const user = payload.data?.user || {};
      if (token) localStorage.setItem('cccp_customer_token', token);
      setAuthToken(token);
      hydrateUserProfile(user, data);

      if (token && user.primaryVehicle?.regNumber) {
        await fetch(`${API_BASE}/vehicles`, {
          method: 'POST',
          headers: authHeaders(token),
          body: JSON.stringify({
            registrationNumber: user.primaryVehicle.regNumber,
            make: 'My Car',
            model: user.primaryVehicle.fuelType || 'Standard',
            fuelType: user.primaryVehicle.fuelType || 'Petrol',
          }),
        }).catch(() => {});
      }

      setIsAuthenticated(true);
      if (token) await syncCustomerData(token);
      addNotification(
        'Welcome to CCCP',
        `Your account is active${user.referralCode ? ` · Referral code: ${user.referralCode}` : ''}.`,
        'booking'
      );
      return { success: true, user };
    } catch {
      return { success: false, message: 'Unable to reach the server. Please try again.' };
    }
  };

  const logout = () => {
    localStorage.removeItem('cccp_customer_token');
    setAuthToken(null);
    setIsAuthenticated(false);
    setCustomer(INITIAL_CUSTOMER);
    setVehicles([]);
    setBookings([]);
    setEmergencyRequests([]);
    setInsuranceLeads([]);
  };

  const updateProfile = async (updates) => {
    if (authToken) {
      const res = await fetch(`${API_BASE}/auth/me/profile`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify(updates),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok || !payload?.success) {
        throw new Error(payload?.message || 'Unable to update profile.');
      }
      const updatedUser = payload.data?.user || updates;
      setCustomer((prev) => ({
        ...prev,
        ...updates,
        name: updatedUser.name || prev.name,
        email: updatedUser.email || prev.email,
        mobile: updatedUser.phone || prev.mobile,
        phone: updatedUser.phone || prev.phone,
        altPhone: updatedUser.altPhone ?? prev.altPhone,
        address: updatedUser.address ?? prev.address,
        city: updatedUser.city ?? prev.city,
        state: updatedUser.state ?? prev.state,
        pincode: updatedUser.pincode ?? prev.pincode,
        dob: updatedUser.dob ?? prev.dob,
        gender: updatedUser.gender ?? prev.gender,
        avatarUrl: updatedUser.avatarUrl ?? prev.avatarUrl,
      }));
      return updatedUser;
    }
    setCustomer((prev) => ({ ...prev, ...updates }));
    return updates;
  };

  const changePassword = async ({ currentPassword, newPassword }) => {
    if (!authToken) {
      throw new Error('Please sign in again to change your password.');
    }
    const res = await fetch(`${API_BASE}/auth/me/password`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok || !payload?.success) {
      throw new Error(payload?.message || 'Unable to update password.');
    }
    setCustomer((prev) => ({ ...prev, passwordUpdatedAt: new Date().toISOString() }));
    return payload;
  };

  const addVehicle = async (vehicle) => {
    if (authToken) {
      try {
        const res = await fetch(`${API_BASE}/vehicles`, {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify({
            registrationNumber: vehicle.regNumber,
            make: vehicle.brand,
            model: vehicle.model,
            year: Number(vehicle.year) || new Date().getFullYear(),
            fuelType: vehicle.fuelType || 'Petrol',
            transmission: vehicle.transmission || 'Manual',
          }),
        });
        const payload = await res.json().catch(() => ({}));
        if (res.ok && payload?.success && payload.data) {
          const mapped = mapBackendVehicle(payload.data);
          setVehicles((prev) => [mapped, ...prev]);
          addNotification('Vehicle Saved', `${mapped.brand} ${mapped.model} (${mapped.regNumber}) saved to your garage.`, 'info');
          return mapped;
        }
      } catch {
        // fall through to local update
      }
    }
    const newVehicle = {
      ...vehicle,
      id: `veh-${Date.now()}`,
      image: vehicle.image || '/images/service-center.jpg',
    };
    setVehicles((prev) => [newVehicle, ...prev]);
    addNotification('Vehicle Added', `${vehicle.brand} ${vehicle.model} (${vehicle.regNumber}) added.`, 'info');
    return newVehicle;
  };

  const updateVehicle = async (id, updates) => {
    setVehicles((prev) => prev.map((v) => (v.id === id ? { ...v, ...updates } : v)));
    if (authToken) {
      try {
        await fetch(`${API_BASE}/vehicles/${id}`, {
          method: 'PATCH',
          headers: authHeaders(),
          body: JSON.stringify({
            registrationNumber: updates.regNumber,
            make: updates.brand,
            model: updates.model,
            variant: updates.variant,
            year: updates.year ? Number(updates.year) : undefined,
            fuelType: updates.fuelType,
            transmission: updates.transmission,
            color: updates.color,
            odometer: updates.odometer ? Number(updates.odometer) : undefined,
            isDefault: updates.isDefault,
          }),
        });
      } catch {
        // Keep optimistic update if offline
      }
    }
  };

  const deleteVehicle = async (id) => {
    const previous = vehicles;
    setVehicles((prev) => prev.filter((v) => v.id !== id));
    if (authToken) {
      try {
        const res = await fetch(`${API_BASE}/vehicles/${id}`, {
          method: 'DELETE',
          headers: authHeaders(),
        });
        const json = await res.json().catch(() => null);
        if (!res.ok || (json && json.success === false)) {
          setVehicles(previous);
          return { ok: false, message: json?.message || 'Failed to delete vehicle.' };
        }
        addNotification('Vehicle Deleted', 'Vehicle deleted successfully.', 'info');
        return { ok: true };
      } catch {
        setVehicles(previous);
        return { ok: false, message: 'Network error while deleting vehicle.' };
      }
    }
    addNotification('Vehicle Deleted', 'Vehicle deleted successfully.', 'info');
    return { ok: true };
  };

  const deleteBooking = async (id) => {
    setBookings((prev) => prev.filter((b) => b.id !== id && b._id !== id));
    if (authToken) {
      try {
        await fetch(`${API_BASE}/bookings/${id}`, {
          method: 'DELETE',
          headers: authHeaders(),
        });
      } catch {
        // Keep optimistic delete if offline
      }
    }
  };

  const createBooking = async (bookingData) => {
    if (authToken) {
      try {
        const res = await fetch(`${API_BASE}/bookings`, {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify({
            vehicleId: bookingData.vehicleId,
            vehicleRegNo: bookingData.vehicleRegNo,
            vehicleBrand: bookingData.vehicleBrand,
            vehicleModel: bookingData.vehicleModel,
            serviceId: bookingData.serviceId,
            serviceName: bookingData.serviceName || (Array.isArray(bookingData.services) ? bookingData.services.map((s) => s.name || s).join(', ') : ''),
            services: Array.isArray(bookingData.services) ? bookingData.services : [],
            serviceImage: bookingData.serviceImage || '',
            franchiseId: bookingData.centerId,
            serviceMode: bookingData.serviceMode || 'shop_visit',
            servicePincode: bookingData.servicePincode || customer.pincode || '560038',
            serviceAddress: bookingData.serviceAddress || customer.address || '',
            scheduledDate: bookingData.date,
            timeSlot: bookingData.timeSlot,
            notes: bookingData.notes || '',
            price: bookingData.totalAmount || bookingData.charges,
            serviceEstimate: bookingData.serviceEstimate ?? bookingData.charges ?? 0,
            gstAmount: bookingData.gstAmount ?? bookingData.taxes ?? 0,
            totalAmount: bookingData.totalAmount ?? 0,
            advancePaid: bookingData.advancePaid ?? 0,
            balanceDue: bookingData.balanceDue ?? 0,
            paymentMethod: bookingData.paymentMethod || 'UPI',
            paymentStatus: bookingData.paymentStatus || 'Pending',
          }),
        });
        const payload = await res.json().catch(() => ({}));
        if (res.ok && payload?.success && payload.data) {
          const mapped = mapBackendBooking(payload.data, []);
          setBookings((prev) => [mapped, ...prev]);
          addNotification(
            'Booking Confirmed',
            `Booking ${mapped.id} locked with ${mapped.centerName} for ${mapped.date}.`,
            'booking'
          );
          return mapped;
        }
      } catch {
        // fallback below
      }
    }

    const newId = `BK-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const newBooking = {
      id: newId,
      ...bookingData,
      status: 'Confirmed',
      currentStageIndex: 0,
      technician: null,
      paymentStatus: bookingData.paymentStatus || 'Pending',
      lastUpdated: 'Just now',
      additionalRepairs: [],
    };
    try {
      const existing = JSON.parse(localStorage.getItem('cccp_local_bookings') || '[]');
      const next = Array.isArray(existing) ? [newBooking, ...existing] : [newBooking];
      localStorage.setItem('cccp_local_bookings', JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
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

  const handleAdditionalRepair = async (bookingId, repairId, decision) => {
    const target = bookings.find((b) => b.id === bookingId || b._id === bookingId);
    if (authToken && target?._id) {
      await fetch(`${API_BASE}/bookings/${target._id}/estimates/${repairId}/decision`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify({ decision: decision === 'Approved' ? 'approved' : 'rejected' }),
      }).catch(() => {});
    }

    setBookings((prev) =>
      prev.map((b) => {
        if (b.id !== bookingId && b._id !== bookingId) return b;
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

  const createEmergencyBooking = async (data) => {
    try {
      const res = await fetch(`${API_BASE}/emergency-bookings`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          customerId: customer?.id || null,
          customerName: data.customerName || customer?.name || 'Customer',
          customerPhone: data.customerPhone || customer?.mobile || '',
          vehicleModel: data.vehicleModel,
          vehicleRegNo: data.vehicleRegNo || '',
          issueType: data.issueType,
          locationText: data.locationText,
          pincode: data.pincode || customer?.pincode || '',
          notes: data.notes || '',
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (res.ok && payload?.success && payload.data) {
        setEmergencyRequests((prev) => [payload.data, ...prev]);
        addNotification(
          'Emergency Dispatch Created',
          `Ticket ${payload.data.ticketCode} routed to ${payload.data.franchiseId?.garageName || 'nearest verified hub'}.`,
          'booking'
        );
        return { success: true, data: payload.data };
      }
      return { success: false, message: payload?.message || 'Unable to submit emergency request.' };
    } catch {
      return { success: false, message: 'Network error while dispatching emergency request.' };
    }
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
        isAuthChecking,
        customer,
        vehicles,
        bookings,
        invoices,
        notifications,
        reviews,
        tickets,
        emergencyRequests,
        insuranceLeads,
        liveCatalog,
        liveFranchises,
        selectedCenterId,
        setSelectedCenterId,
        fetchFranchisesByPincode,
        syncCustomerData,
        syncInsuranceLeads,
        submitInsuranceLead,
        payInsuranceLead,
        downloadInsuranceDocument,
        login,
        register,
        logout,
        updateProfile,
        changePassword,
        addVehicle,
        updateVehicle,
        deleteVehicle,
        createBooking,
        deleteBooking,
        cancelBooking,
        rescheduleBooking,
        handleAdditionalRepair,
        createEmergencyBooking,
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
