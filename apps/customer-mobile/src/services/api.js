import { SERVICE_CENTERS as FALLBACK_CENTERS } from '../data/mockData';

// Use 10.0.2.2 for Android Emulator; replace with your PC's LAN IP (e.g. http://192.168.1.x:5000/api) for physical device
export const API_BASE_URL = 'http://10.0.2.2:5000/api';

let authToken = null;

export function setAuthToken(token) {
  authToken = token;
}

export function getAuthToken() {
  return authToken;
}

async function request(path, options = {}) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000);
  try {
    const headers = {
      'Content-Type': 'application/json',
      ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      ...(options.headers || {}),
    };
    const res = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
      signal: controller.signal,
    });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json?.message || `Request failed (${res.status})`);
    }
    return json;
  } finally {
    clearTimeout(timeoutId);
  }
}

export const WEBSITE_SERVICES_CATALOG = [
  {
    id: 'srv-1',
    category: 'Periodic',
    name: 'General Car Service',
    description: 'Complete multi-point inspection, fluid top-ups, filter checks, and road test.',
    price: 2499,
    duration: '2-3 hrs',
    image: 'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?w=600&q=80',
    benefits: ['Improves engine mileage', 'Extends vehicle lifespan', '40-point safety check'],
    inclusions: ['Engine oil top-up', 'Air & cabin filter cleaning', 'Brake & battery check', 'Road test'],
  },
  {
    id: 'srv-2',
    category: 'Periodic',
    name: 'Periodic Maintenance',
    description: 'Scheduled manufacturer-recommended maintenance for 10,000 km / 1-year intervals.',
    price: 3999,
    duration: '3-4 hrs',
    image: 'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?w=600&q=80',
    benefits: ['Preserves warranty', 'Prevents costly breakdowns', 'OEM-grade parts'],
    inclusions: ['Synthetic oil & filter replacement', 'Spark plug inspection', 'Coolant & brake fluid top-up'],
  },
  {
    id: 'srv-3',
    category: 'Engine',
    name: 'Engine Oil Change',
    description: 'Full synthetic or semi-synthetic engine oil drain and refill with OEM oil filter.',
    price: 1799,
    duration: '45 mins',
    image: 'https://images.unsplash.com/photo-1530046339160-ce3e530c7d2f?w=600&q=80',
    benefits: ['Smoother engine performance', 'Reduces engine wear', 'Better thermal protection'],
    inclusions: ['Old oil drain', 'OEM oil filter replacement', 'Engine flush check'],
  },
  {
    id: 'srv-4',
    category: 'AC & Electrical',
    name: 'AC Service',
    description: 'AC gas recharge, condenser cleaning, compressor check, and cabin cooling optimization.',
    price: 1999,
    duration: '60-90 mins',
    image: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=600&q=80',
    benefits: ['Instant cabin cooling', 'Odor-free airflow', 'Leakage prevention'],
    inclusions: ['AC gas refill', 'Condenser & evaporator cleaning', 'Compressor pressure test'],
  },
  {
    id: 'srv-5',
    category: 'Brakes & Suspension',
    name: 'Brake Service',
    description: 'Brake pad inspection/replacement, rotor resurfacing check, and brake fluid bleeding.',
    price: 1599,
    duration: '60 mins',
    image: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&q=80',
    benefits: ['Shorter stopping distance', 'Eliminates brake squeal', 'Safer wet-road braking'],
    inclusions: ['Front & rear pad inspection', 'Caliper greasing', 'Brake fluid check'],
  },
  {
    id: 'srv-6',
    category: 'AC & Electrical',
    name: 'Battery Replacement',
    description: 'Battery health load test, terminal cleaning, and genuine OEM-spec battery replacement.',
    price: 4499,
    duration: '30-45 mins',
    image: 'https://images.unsplash.com/photo-1625047509168-a7026f36de04?w=600&q=80',
    benefits: ['Instant cold cranking', 'Alternator voltage check', 'Manufacturer warranty'],
    inclusions: ['Load & alternator test', 'Terminal anti-corrosion coat', 'Old battery exchange'],
  },
  {
    id: 'srv-7',
    category: 'Wheels & Tyres',
    name: 'Wheel Alignment',
    description: '3D computerized wheel alignment for camber, caster, and toe angles.',
    price: 899,
    duration: '45 mins',
    image: 'https://images.unsplash.com/photo-1580273916550-e323be2ae537?w=600&q=80',
    benefits: ['Prevents uneven tyre wear', 'Straight steering wheel', 'Better fuel economy'],
    inclusions: ['3D laser alignment', 'Steering angle reset', 'Tyre pressure check'],
  },
  {
    id: 'srv-8',
    category: 'Wheels & Tyres',
    name: 'Wheel Balancing',
    description: 'Precision computerized wheel balancing to eliminate high-speed steering vibrations.',
    price: 699,
    duration: '30 mins',
    image: 'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?w=600&q=80',
    benefits: ['Smooth highway ride', 'Protects suspension', 'Extends tyre life'],
    inclusions: ['4-wheel computerized spin test', 'Precision weight calibration', 'Valve stem check'],
  },
  {
    id: 'srv-9',
    category: 'Detailing',
    name: 'Car Washing',
    description: 'pH-neutral foam wash, underbody rinse, tyre dressing, and interior vacuuming.',
    price: 599,
    duration: '45 mins',
    image: 'https://images.unsplash.com/photo-1520340356584-f9917d1eea6f?w=600&q=80',
    benefits: ['Scratch-free foam wash', 'Spotless glass & alloys', 'Fresh interior'],
    inclusions: ['Snow foam wash', 'Underbody pressure rinse', 'Interior vacuum & dashboard polish'],
  },
  {
    id: 'srv-10',
    category: 'Body & Paint',
    name: 'Denting and Painting',
    description: 'Panel dent removal, primer, computerized color-matched paint, and clear coat finish.',
    price: 3499,
    duration: '1-2 days',
    image: 'https://images.unsplash.com/photo-1607860108855-64acf2078ed9?w=600&q=80',
    benefits: ['100% OEM color match', 'Rust protection', 'Showroom gloss finish'],
    inclusions: ['Dent pulling & putty', '2K primer & base coat', 'Clear coat & buffing'],
  },
  {
    id: 'srv-11',
    category: 'Detailing',
    name: 'Interior Cleaning',
    description: 'Deep steam sanitization of seats, carpets, roof liner, and leather conditioning.',
    price: 1499,
    duration: '90 mins',
    image: 'https://images.unsplash.com/photo-1507136566006-cfc505b114fc?w=600&q=80',
    benefits: ['99.9% germ & odor removal', 'Stain-free upholstery', 'UV leather protection'],
    inclusions: ['Steam sanitization', 'Carpet & seat shampoo', 'AC vent disinfection'],
  },
  {
    id: 'srv-12',
    category: 'Engine',
    name: 'Engine Diagnostics',
    description: 'Full OBD-II computer scan for check-engine lights, sensors, and ECU fault codes.',
    price: 999,
    duration: '30 mins',
    image: 'https://images.unsplash.com/photo-1517524008697-84bbe3c3fd98?w=600&q=80',
    benefits: ['Pinpoints exact fault', 'Prevents major engine damage', 'Digital health report'],
    inclusions: ['OBD-II ECU scan', 'Live sensor telemetry check', 'Fault code reset & report'],
  },
];

export async function fetchServices() {
  try {
    const res = await request('/services/public');
    if (res?.success && Array.isArray(res.data)) {
      return res.data;
    }
  } catch {
    // Return empty list when offline/error so only approved services are shown
  }
  return [];
}

export async function fetchServiceCenters() {
  try {
    const res = await request('/franchises');
    if (res?.success && Array.isArray(res.data) && res.data.length > 0) {
      return res.data;
    }
  } catch {
    // Fallback to website centers when offline
  }
  return FALLBACK_CENTERS;
}

export async function fetchAvailableSlots(centerId, date) {
  try {
    const res = await request(`/bookings/slots?franchiseId=${encodeURIComponent(centerId)}&date=${encodeURIComponent(date)}`);
    if (res?.success && Array.isArray(res.data)) {
      return res.data;
    }
  } catch {
    // Fallback slots
  }
  return [
    { time: '09:00 AM', available: true },
    { time: '10:30 AM', available: true },
    { time: '12:00 PM', available: false },
    { time: '02:00 PM', available: true },
    { time: '03:30 PM', available: true },
    { time: '05:00 PM', available: false },
    { time: '06:30 PM', available: true },
  ];
}

export async function createBookingApi(payload) {
  try {
    const res = await request('/bookings', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (res?.success && res.data) {
      return res.data;
    }
  } catch {
    // Offline fallback response
  }
  return {
    id: `CCCP${Math.floor(10000 + Math.random() * 90000)}`,
    ...payload,
    status: 'Confirmed',
    paymentStatus: payload.advancePaid > 0 ? 'Advance Paid' : 'Pending',
  };
}

export async function fetchMembershipPlans() {
  try {
    const res = await request('/membership-plans');
    if (res?.success && Array.isArray(res.data)) return res.data;
  } catch {}
  return [];
}

export async function fetchMyMemberships() {
  try {
    const res = await request('/memberships/my-memberships');
    if (res?.success && Array.isArray(res.data)) return res.data;
  } catch {}
  return [];
}

export async function purchaseMembershipApi(payload) {
  return request('/memberships/purchase', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchMembershipHistoryApi(membershipId) {
  try {
    const res = await request(`/memberships/${membershipId}/history`);
    if (res?.success && Array.isArray(res.data)) return res.data;
  } catch {}
  return [];
}
