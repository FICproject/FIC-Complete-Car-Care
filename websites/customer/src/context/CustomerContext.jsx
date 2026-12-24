import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { realtimeClient } from '../services/realtime';
import {
  BOOKING_STATUS_LABELS as STATUS_LABEL_MAP,
  BOOKING_STAGE_INDEX as STATUS_STAGE_INDEX,
  EVENT_GROUPS,
} from '../../../../packages/shared-core/index.js';

const CustomerContext = createContext(null);
const API_BASE = import.meta.env.VITE_API_URL || '/api/v1';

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
  const [customer, setCustomer] = useState(null);
  const [vehicles, setVehicles] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [emergencyRequests, setEmergencyRequests] = useState([]);
  const [insuranceLeads, setInsuranceLeads] = useState([]);
  const [membershipPlans, setMembershipPlans] = useState([]);
  const [myMemberships, setMyMemberships] = useState([]);
  const [selectedCenterId, setSelectedCenterId] = useState('');
  const [liveCatalog, setLiveCatalog] = useState([]);
  const [liveFranchises, setLiveFranchises] = useState([]);
  const authTokenRef = useRef(authToken);
  useEffect(() => {
    authTokenRef.current = authToken;
  }, [authToken]);

  const mapBackendNotification = (n) => {
    const dt = n.createdAt ? new Date(n.createdAt) : new Date();
    const catMap = {
      service: 'Service Updates',
      booking: 'Booking Updates',
      payment: 'Payment Updates',
      alert: 'Emergency Assistance',
      insurance: 'Insurance Reminders',
      approval: 'Booking Updates',
      notice: 'Booking Updates',
    };
    return {
      id: String(n._id || n.id),
      _id: String(n._id || n.id),
      title: n.title || 'Update',
      message: n.body || n.message || '',
      description: n.body || n.message || '',
      category: catMap[n.category] || n.category || 'Service Updates',
      priority: n.priority || 'normal',
      read: Boolean(n.isRead || n.read),
      date: dt.toLocaleDateString('en-IN'),
      time: dt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      type: n.category || 'info',
      actionPath: n.actionPath || '',
      createdAt: n.createdAt,
    };
  };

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

  const refreshPublicCatalog = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/services/public`).then((r) => r.json()).catch(() => null);
      if (res?.success && Array.isArray(res.data) && res.data.length > 0) {
        setLiveCatalog(res.data);
      } else {
        const catRes = await fetch(`${API_BASE}/public/catalog`).then((r) => r.json()).catch(() => null);
        if (catRes?.success && Array.isArray(catRes.data)) setLiveCatalog(catRes.data);
      }
    } catch {
      // ignore
    }
    try {
      const frRes = await fetch(`${API_BASE}/public/service-centers`).then((r) => r.json()).catch(() => null);
      if (frRes?.success && Array.isArray(frRes.data)) {
        setLiveFranchises(frRes.data);
      } else {
        const fbRes = await fetch(`${API_BASE}/public/franchises-by-pincode`).then((r) => r.json()).catch(() => null);
        if (fbRes?.success && Array.isArray(fbRes.data)) setLiveFranchises(fbRes.data);
      }
    } catch {
      // ignore
    }
    try {
      const planRes = await fetch(`${API_BASE}/membership-plans`).then((r) => r.json()).catch(() => null);
      if (planRes?.success && Array.isArray(planRes.data)) setMembershipPlans(planRes.data);
    } catch {
      // ignore
    }
  }, []);

  // Load public catalog, service centers & membership plans on mount
  useEffect(() => {
    refreshPublicCatalog();
  }, [refreshPublicCatalog]);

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

  const fetchCenterServices = useCallback(async (centerId) => {
    if (!centerId) return [];
    try {
      const res = await fetch(`${API_BASE}/services/center/${encodeURIComponent(centerId)}`);
      const payload = await res.json().catch(() => ({}));
      if (res.ok && payload?.success && Array.isArray(payload.data)) {
        return payload.data;
      }
    } catch {
      // ignore
    }
    return [];
  }, []);

  const fetchAvailableSlots = useCallback(async (franchiseId, date) => {
    if (!franchiseId || !date) return { availableSlots: [], bookedSlots: [], slots: [] };
    try {
      const qs = new URLSearchParams({ franchiseId, date });
      const res = await fetch(`${API_BASE}/public/available-slots?${qs.toString()}`);
      const payload = await res.json().catch(() => ({}));
      if (res.ok && payload?.success && payload.data) return payload.data;
    } catch {
      // ignore
    }
    return { availableSlots: [], bookedSlots: [], slots: [] };
  }, []);

  const syncCustomerData = useCallback(
    async (tokenOverride) => {
      const tk = tokenOverride ?? authTokenRef.current;
      if (!tk) return;
      try {
        const headers = { Authorization: `Bearer ${tk}` };
        const [vehRes, bkRes, sosRes, insRes, notifRes, memRes] = await Promise.all([
          fetch(`${API_BASE}/vehicles`, { headers }).then((r) => r.json()).catch(() => null),
          fetch(`${API_BASE}/bookings`, { headers }).then((r) => r.json()).catch(() => null),
          fetch(`${API_BASE}/emergency-bookings`, { headers }).then((r) => r.json()).catch(() => null),
          fetch(`${API_BASE}/insurance/leads`, { headers }).then((r) => r.json()).catch(() => null),
          fetch(`${API_BASE}/notifications`, { headers }).then((r) => r.json()).catch(() => null),
          fetch(`${API_BASE}/memberships/my-memberships`, { headers }).then((r) => r.json()).catch(() => null),
        ]);

        if (vehRes?.success && Array.isArray(vehRes.data)) {
          setVehicles(vehRes.data.map(mapBackendVehicle));
        }
        if (bkRes?.success && bkRes.data) {
          const list = Array.isArray(bkRes.data.bookings) ? bkRes.data.bookings : [];
          const ests = Array.isArray(bkRes.data.estimates) ? bkRes.data.estimates : [];
          setBookings(list.map((b) => mapBackendBooking(b, ests)));
        }
        if (sosRes?.success && Array.isArray(sosRes.data)) {
          setEmergencyRequests(sosRes.data);
        }
        if (insRes?.success && Array.isArray(insRes.data)) {
          setInsuranceLeads(insRes.data);
        }
        if (notifRes?.success && notifRes.data && Array.isArray(notifRes.data.items)) {
          setNotifications(notifRes.data.items.map(mapBackendNotification));
        }
        if (memRes?.success && Array.isArray(memRes.data)) {
          setMyMemberships(memRes.data);
        }
      } catch {
        // keep current state on network hiccup
      }
    },
    []
  );

  // Real-time WebSocket connection + auto-resync on reconnect, focus, visibility, and online
  useEffect(() => {
    realtimeClient.connect(authToken);

    const unsubEvents = realtimeClient.subscribe((msg) => {
      const ev = msg?.event;
      if (ev === 'notification:created' && msg?.data?._id) {
        const mapped = mapBackendNotification(msg.data);
        setNotifications((prev) => (prev.some((n) => n.id === mapped.id) ? prev : [mapped, ...prev]));
        if (
          typeof window !== 'undefined' &&
          'Notification' in window &&
          document.visibilityState === 'hidden' &&
          window.Notification.permission === 'granted'
        ) {
          try {
            new window.Notification(mapped.title, { body: mapped.message || '', tag: String(mapped.id) });
          } catch {
            // ignore unsupported Notification constructor
          }
        }
      } else if (ev === 'notification:updated' && msg?.data) {
        const targetId = msg.data._id || msg.data.notificationId;
        if (targetId && (msg.data.dismissed || msg.data.action === 'dismiss')) {
          setNotifications((prev) => prev.filter((n) => n.id !== targetId));
        } else if (targetId && (msg.data.isRead || msg.data.action === 'read')) {
          setNotifications((prev) => prev.map((n) => (n.id === targetId ? { ...n, read: true } : n)));
        } else if (msg.data.action === 'read_all' || msg.data.unreadCount === 0) {
          setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
        }
      }
      if (EVENT_GROUPS.customerPublic.includes(ev)) {
        refreshPublicCatalog();
      } else if (EVENT_GROUPS.customerPrivate.includes(ev)) {
        if (authTokenRef.current) {
          syncCustomerData(authTokenRef.current);
        }
      }
    });

    const unsubResync = realtimeClient.onResync(() => {
      refreshPublicCatalog();
      if (authTokenRef.current) {
        syncCustomerData(authTokenRef.current);
      }
    });

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        refreshPublicCatalog();
        if (authTokenRef.current) syncCustomerData(authTokenRef.current);
      }
    };
    const handleOnline = () => {
      realtimeClient.connect(authTokenRef.current);
      refreshPublicCatalog();
      if (authTokenRef.current) syncCustomerData(authTokenRef.current);
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    window.addEventListener('online', handleOnline);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      unsubEvents();
      unsubResync();
      window.removeEventListener('focus', handleVisibilityOrFocus);
      window.removeEventListener('online', handleOnline);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [authToken, refreshPublicCatalog, syncCustomerData]);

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
    setCustomer((prev) => {
      const base = prev || {};
      return {
        ...base,
        id: user._id || base.id,
        name: displayName,
        email: user.email || fallback.email || base.email,
        mobile: user.phone || fallback.mobile || base.mobile,
        city: user.city || fallback.city || base.city || 'Bengaluru',
        pincode: user.pincode || fallback.pincode || base.pincode || '560038',
        referralCode: user.referralCode || base.referralCode || '',
        address: locationStr || base.address,
        avatarInitials: displayName
          .split(' ')
          .filter(Boolean)
          .map((n) => n[0])
          .join('')
          .toUpperCase()
          .slice(0, 2),
      };
    });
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
      realtimeClient.updateToken(token);
      hydrateUserProfile(user, { email: emailOrMobile });
      setIsAuthenticated(true);
      syncCustomerData(token).catch(() => {});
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
    realtimeClient.updateToken(null);
    setIsAuthenticated(false);
    setCustomer(null);
    setVehicles([]);
    setBookings([]);
    setEmergencyRequests([]);
    setInsuranceLeads([]);
    setMyMemberships([]);
    setNotifications([]);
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
    if (!authToken) {
      throw new Error('Please sign in to save a vehicle to your garage.');
    }
    const res = await fetch(`${API_BASE}/vehicles`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        registrationNumber: vehicle.regNumber,
        make: vehicle.brand,
        model: vehicle.model,
        variant: vehicle.variant || '',
        year: Number(vehicle.year) || new Date().getFullYear(),
        fuelType: vehicle.fuelType || 'Petrol',
        transmission: vehicle.transmission || 'Manual',
        color: vehicle.color || '',
      }),
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok || !payload?.success || !payload.data) {
      throw new Error(payload?.message || 'Unable to save vehicle.');
    }
    const mapped = mapBackendVehicle(payload.data);
    setVehicles((prev) => [mapped, ...prev.filter((v) => v.id !== mapped.id)]);
    addNotification('Vehicle Saved', `${mapped.brand} ${mapped.model} (${mapped.regNumber}) saved to your garage.`, 'info');
    return mapped;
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
    if (!authToken) {
      throw new Error('Please log in to create a booking.');
    }
    const idempotencyKey = bookingData.idempotencyKey || `bk_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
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
        servicePincode: bookingData.servicePincode || customer?.pincode || '',
        serviceAddress: bookingData.serviceAddress || customer?.address || '',
        scheduledDate: bookingData.date,
        timeSlot: bookingData.timeSlot,
        notes: bookingData.notes || '',
        paymentMethod: bookingData.paymentMethod || 'UPI',
        idempotencyKey,
      }),
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok || !payload?.success || !payload.data) {
      throw new Error(payload?.message || 'Unable to create booking.');
    }
    const mapped = mapBackendBooking(payload.data, []);
    setBookings((prev) => [mapped, ...prev.filter((b) => b._id !== mapped._id && b.id !== mapped.id)]);
    addNotification(
      'Booking Created',
      `Booking ${mapped.id} locked with ${mapped.centerName} for ${mapped.date}.`,
      'booking'
    );
    return mapped;
  };

  const payRemainingBalance = async (bookingId, paymentMethod = 'UPI') => {
    if (!authToken) return { success: false, message: 'Please log in to complete payment.' };
    const target = bookings.find((b) => b.id === bookingId || b._id === bookingId);
    const apiId = target?._id || bookingId;
    try {
      const res = await fetch(`${API_BASE}/bookings/${apiId}/pay-remaining`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          paymentMethod,
          transactionId: `TXN-BAL-${Date.now()}`,
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok || !payload?.success) {
        return { success: false, message: payload?.message || 'Failed to verify remaining payment.' };
      }
      await syncCustomerData(authToken);
      return { success: true, data: payload.data, message: payload.message };
    } catch {
      return { success: false, message: 'Network error while processing payment.' };
    }
  };

  const purchaseMembership = async (planId, vehicleId = null, paymentMethod = 'UPI') => {
    if (!authToken) return { success: false, message: 'Please log in to purchase a membership.' };
    try {
      const res = await fetch(`${API_BASE}/memberships/purchase`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          planId,
          vehicleId: vehicleId || undefined,
          paymentMethod,
          paymentTransactionId: `TXN-MEM-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok || !payload?.success) {
        return { success: false, message: payload?.message || 'Failed to activate membership.' };
      }
      if (payload.data) {
        setMyMemberships((prev) => [payload.data, ...prev.filter((m) => m._id !== payload.data._id)]);
      }
      return { success: true, data: payload.data, message: payload.message };
    } catch {
      return { success: false, message: 'Network error while activating membership.' };
    }
  };

  const cancelBooking = async (bookingId, reason = 'Cancelled by customer') => {
    const target = bookings.find((b) => b.id === bookingId || b._id === bookingId);
    const apiId = target?._id || bookingId;
    if (!authToken) return { success: false, message: 'Please log in to cancel a booking.' };
    const res = await fetch(`${API_BASE}/bookings/${apiId}/cancel`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ reason }),
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok || !payload?.success) {
      return { success: false, message: payload?.message || 'Unable to cancel booking.' };
    }
    await syncCustomerData(authToken);
    return { success: true, data: payload.data };
  };

  const rescheduleBooking = async (bookingId, newDate, newTimeSlot) => {
    const target = bookings.find((b) => b.id === bookingId || b._id === bookingId);
    const apiId = target?._id || bookingId;
    if (!authToken) return { success: false, message: 'Please log in to reschedule a booking.' };
    const res = await fetch(`${API_BASE}/bookings/${apiId}/reschedule`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ scheduledDate: newDate, timeSlot: newTimeSlot }),
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok || !payload?.success) {
      return { success: false, message: payload?.message || 'Unable to reschedule booking.' };
    }
    await syncCustomerData(authToken);
    return { success: true, data: payload.data };
  };

  const updateBooking = async (bookingId, updates = {}) => {
    const target = bookings.find((b) => b.id === bookingId || b._id === bookingId);
    const apiId = target?._id || bookingId;
    if (!authToken) return { success: false };
    if (updates.status === 'Cancelled') {
      return cancelBooking(apiId, updates.cancellationReason || 'Cancelled by customer');
    }
    if (updates.date && updates.timeSlot) {
      return rescheduleBooking(apiId, updates.date, updates.timeSlot);
    }
    const safeBody = {};
    if (updates.serviceAddress !== undefined) safeBody.serviceAddress = updates.serviceAddress;
    if (updates.paymentMethod !== undefined) safeBody.paymentMethod = updates.paymentMethod;
    if (Object.keys(safeBody).length === 0) return { success: true };
    const res = await fetch(`${API_BASE}/bookings/${apiId}`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify(safeBody),
    });
    const payload = await res.json().catch(() => ({}));
    if (res.ok && payload?.success) await syncCustomerData(authToken);
    return { success: Boolean(res.ok && payload?.success), message: payload?.message };
  };

  const handleAdditionalRepair = async (bookingId, repairId, decision) => {
    const target = bookings.find((b) => b.id === bookingId || b._id === bookingId);
    if (authToken && target?._id) {
      const normalized = String(decision).toLowerCase() === 'approved' ? 'approved' : 'rejected';
      const res = await fetch(`${API_BASE}/bookings/${target._id}/estimates/${repairId}/decision`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify({ customerDecision: normalized, decision: normalized }),
      });
      if (res.ok) {
        await syncCustomerData(authToken);
      }
    }
  };

  const createEmergencyBooking = async (data) => {
    try {
      const idempotencyKey = data.idempotencyKey || `sos_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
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
          latitude: data.latitude ?? null,
          longitude: data.longitude ?? null,
          idempotencyKey,
          notes: data.notes || '',
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (res.ok && payload?.success && payload.data) {
        setEmergencyRequests((prev) => [payload.data, ...prev.filter((x) => x._id !== payload.data._id)]);
        return { success: true, data: payload.data };
      }
      return { success: false, message: payload?.message || 'Unable to submit emergency request.' };
    } catch {
      return { success: false, message: 'Network error while dispatching emergency request.' };
    }
  };

  const markBookingPaid = async (bookingId, method = 'UPI') => {
    return payRemainingBalance(bookingId, method);
  };

  const markNotificationRead = async (id) => {
    setNotifications((prev) => prev.map((n) => (n.id === id || n._id === id ? { ...n, read: true } : n)));
    if (authToken && id && !String(id).startsWith('not-')) {
      await fetch(`${API_BASE}/notifications/${id}/read`, {
        method: 'PATCH',
        headers: authHeaders(),
      }).catch(() => {});
    }
  };
  const markAllNotificationsRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    if (authToken) {
      await fetch(`${API_BASE}/notifications/read-all`, {
        method: 'PATCH',
        headers: authHeaders(),
      }).catch(() => {});
    }
  };
  const deleteNotification = async (id) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id && n._id !== id));
    if (authToken && id && !String(id).startsWith('not-')) {
      await fetch(`${API_BASE}/notifications/${id}`, {
        method: 'DELETE',
        headers: authHeaders(),
      }).catch(() => {});
    }
  };
  const clearNotifications = async () => {
    const ids = notifications.map((n) => n._id || n.id).filter((x) => x && !String(x).startsWith('not-'));
    setNotifications([]);
    if (authToken) {
      await Promise.all(
        ids.map((id) => fetch(`${API_BASE}/notifications/${id}`, { method: 'DELETE', headers: authHeaders() }).catch(() => {}))
      );
    }
  };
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
        setBookings,
        invoices,
        notifications,
        reviews,
        tickets,
        emergencyRequests,
        insuranceLeads,
        membershipPlans,
        myMemberships,
        liveCatalog,
        liveFranchises,
        selectedCenterId,
        setSelectedCenterId,
        fetchFranchisesByPincode,
        fetchCenterServices,
        fetchAvailableSlots,
        refreshPublicCatalog,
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
        updateBooking,
        deleteBooking,
        cancelBooking,
        rescheduleBooking,
        payRemainingBalance,
        purchaseMembership,
        handleAdditionalRepair,
        createEmergencyBooking,
        markBookingPaid,
        markNotificationRead,
        markAllNotificationsRead,
        deleteNotification,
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
