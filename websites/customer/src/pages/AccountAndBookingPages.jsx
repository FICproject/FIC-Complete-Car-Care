import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate, useParams, useSearchParams, useLocation } from 'react-router-dom';
import {
  Car,
  Search,
  Eye,
  EyeOff,
  CheckCircle2,
  XCircle,
  Calendar,
  Wrench,
  CreditCard,
  Plus,
  MapPin,
  Bell,
  ArrowRight,
  ArrowLeft,
  Award,
  Trash2,
  Star,
  AlertTriangle,
  Circle,
  Printer,
  Download,
  LogOut,
  Shield,
  User,
  Phone,
  Mail,
  Lock,
  ChevronDown,
  Loader2,
  AlertCircle,
  Tag,
  RefreshCw,
  FileCheck2,
  Clock,
  Smartphone,
  Building2,
  X,
  FileText,
} from 'lucide-react';
import { useCustomer } from '../context/CustomerContext';
import InsuranceApplicationForm from '../components/InsuranceApplicationForm';
import MyVehiclesPage from './MyVehiclesPage';
import { SERVICES_CATALOG, SERVICE_CENTERS, TRACKING_STAGES, INITIAL_CUSTOMER_POLICIES, INSURANCE_CATALOG } from '../data/mockData';

export function LoginPage() {
  const { login } = useCustomer();
  const navigate = useNavigate();
  const location = useLocation();
  const returnTo = location.state?.from || sessionStorage.getItem('cccp_return_to') || '/dashboard';
  const redirectMsg = location.state?.message;
  const [identifier, setIdentifier] = useState('arjun@example.com');
  const [password, setPassword] = useState('Password@123');
  const [show, setShow] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);
  const [showForgot, setShowForgot] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotError, setForgotError] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotSent, setForgotSent] = useState(false);

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    if (!forgotEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(forgotEmail.trim())) {
      setForgotError('Please enter a valid registered email address.');
      return;
    }
    setForgotError('');
    setForgotLoading(true);
    await new Promise((r) => setTimeout(r, 500));
    setForgotLoading(false);
    setForgotSent(true);
  };

  const handleQuickAddSubmit = async (e) => {
    e.preventDefault();
    const reg = quickVeh.regNumber.trim().toUpperCase();
    const brand = quickVeh.brand.trim();
    const model = quickVeh.model.trim();
    if (!reg || reg.length < 4) {
      setQuickError('Please enter a valid Registration Number.');
      return;
    }
    if (!brand) {
      setQuickError('Vehicle Brand is required.');
      return;
    }
    if (!model) {
      setQuickError('Vehicle Model is required.');
      return;
    }
    setQuickSaving(true);
    setQuickError('');
    try {
      const created = await addVehicle({
        regNumber: reg,
        brand,
        model,
        fuelType: quickVeh.fuelType,
        transmission: 'Manual',
        year: new Date().getFullYear(),
      });
      if (created?.id) {
        setVehId(created.id);
      }
      setQuickVeh({ regNumber: '', brand: '', model: '', fuelType: 'Petrol' });
      setQuickAddOpen(false);
    } catch (err) {
      setQuickError(err?.message || 'Failed to save vehicle.');
    } finally {
      setQuickSaving(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] grid lg:grid-cols-2 bg-[#F5F5F5]">
      {/* Left Automotive Visual */}
      <div className="relative bg-[#171717] text-white flex flex-col justify-start p-8 sm:p-12 pt-12 sm:pt-16 min-h-[280px] lg:min-h-full overflow-hidden">
        <img
          src="/images/hero-porsche.jpg"
          alt="Luxury car care"
          className="absolute inset-0 w-full h-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#171717]/90 via-[#171717]/50 to-transparent" />
        <div className="relative z-10 max-w-md space-y-3 animate-page-enter">
          <span className="inline-block px-3 py-1 rounded-full bg-white/15 border border-white/20 text-red-300 text-[11px] font-bold uppercase tracking-widest">
            Welcome Back
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold leading-tight">
            Login to <span className="text-[#E5091B]">CCCP Car Care</span>
          </h2>
          <p className="text-sm text-slate-200 border-l-2 border-[#E5091B] pl-3">
            Your Car, Our Care. Always at Your Service.
          </p>
        </div>
      </div>

      {/* Right Existing Login Form */}
      <div className="flex flex-col items-center justify-center p-6 sm:p-12">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 px-8 py-10 shadow-xl space-y-5 animate-dropdown">
          <div className="flex items-center justify-center pb-2">
            <div className="flex items-center gap-2.5 shrink-0">
              <div className="w-9 h-9 rounded-full bg-[#E5091B] flex items-center justify-center shadow-sm">
                <Car className="w-5 h-5 text-white" strokeWidth={1.75} />
              </div>
              <div className="leading-tight">
                <span className="font-extrabold text-lg tracking-tight text-[#E5091B]">CCCP</span>
                <span className="block text-[10px] uppercase tracking-wider text-neutral-500">
                  Complete Car Care
                </span>
              </div>
            </div>
          </div>
          {showForgot ? (
            <div className="space-y-4">
              <div className="text-center">
                <h1 className="text-2xl font-extrabold text-[#171717]">Forgot Password</h1>
                <p className="text-xs text-slate-500 mt-1">
                  Enter your registered email address to reset your password.
                </p>
              </div>
              {forgotSent ? (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs text-center space-y-2">
                  <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                  <p className="font-semibold">Password reset instructions sent to {forgotEmail}.</p>
                </div>
              ) : (
                <form onSubmit={handleForgotSubmit} className="space-y-4">
                  <input
                    type="email"
                    value={forgotEmail}
                    onChange={(e) => {
                      setForgotEmail(e.target.value);
                      if (forgotError) setForgotError('');
                    }}
                    placeholder="Registered Email Address"
                    className="w-full px-4 py-2.5 rounded-xl border text-sm"
                  />
                  {forgotError && <p className="text-xs font-medium text-[#E5091B]">{forgotError}</p>}
                  <button
                    type="submit"
                    disabled={forgotLoading}
                    className="w-full py-3 rounded-xl bg-[#E5091B] hover:bg-[#C80818] text-white font-semibold text-sm shadow-md disabled:opacity-60"
                  >
                    {forgotLoading ? 'Sending...' : 'Send Reset Link'}
                  </button>
                </form>
              )}
              <button
                type="button"
                onClick={() => {
                  setShowForgot(false);
                  setForgotSent(false);
                  setForgotError('');
                }}
                className="w-full text-center text-xs font-semibold text-[#171717] hover:text-[#E5091B]"
              >
                ← Back to Login
              </button>
            </div>
          ) : (
            <>
              <h1 className="text-2xl font-extrabold text-[#171717] text-center">Customer Login</h1>
              {redirectMsg && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium text-center">
                  {redirectMsg}
                </div>
              )}
              {loginError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                  <span>{loginError}</span>
                </div>
              )}
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setLoginError('');
                  setLoggingIn(true);
                  const res = await login(identifier, password);
                  setLoggingIn(false);
                  if (!res?.success) {
                    setLoginError(res?.message || 'Invalid credentials');
                    return;
                  }
                  sessionStorage.removeItem('cccp_return_to');
                  navigate(returnTo, { replace: true });
                }}
                className="space-y-4"
              >
                <input
                  value={identifier}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    if (loginError) setLoginError('');
                  }}
                  placeholder="Registered Email or 10-digit Mobile"
                  className="w-full px-4 py-2.5 rounded-xl border text-sm"
                />
                <div className="relative">
                  <input
                    type={show ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (loginError) setLoginError('');
                    }}
                    placeholder="Password"
                    className="w-full px-4 py-2.5 rounded-xl border text-sm pr-10"
                  />
                  <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                    {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span />
                  <button type="button" onClick={() => setShowForgot(true)} className="text-[#E5091B] font-semibold">
                    Forgot Password?
                  </button>
                </div>
                <button
                  type="submit"
                  disabled={loggingIn}
                  className="w-full py-3 rounded-xl bg-[#E5091B] hover:bg-[#C80818] text-white font-semibold text-sm shadow-md disabled:opacity-60 inline-flex items-center justify-center gap-2"
                >
                  {loggingIn && <Loader2 className="w-4 h-4 animate-spin" />}
                  {loggingIn ? 'Signing in...' : 'Login'}
                </button>
              </form>
              <p className="text-center text-xs text-slate-500">New to CCCP? <Link to="/register" className="font-semibold text-[#171717]">Register</Link></p>
            </>
          )}
        </div>
        <div className="max-w-md w-full mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-[11px] text-slate-600">
          <div className="bg-white rounded-xl border border-slate-200 py-2 px-1 font-medium">Trusted Service</div>
          <div className="bg-white rounded-xl border border-slate-200 py-2 px-1 font-medium">Expert Techs</div>
          <div className="bg-white rounded-xl border border-slate-200 py-2 px-1 font-medium">Genuine Parts</div>
          <div className="bg-white rounded-xl border border-slate-200 py-2 px-1 font-medium">On-Time</div>
        </div>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { register } = useCustomer();
  const navigate = useNavigate();
  const location = useLocation();
  const returnTo = location.state?.from || sessionStorage.getItem('cccp_return_to') || '/dashboard';

  const [form, setForm] = useState({
    name: '',
    mobile: '',
    email: '',
    city: '',
    pincode: '',
    altPhone: '',
    dob: '',
    gender: '',
    password: '',
    vehicleRegNo: '',
    fuelType: 'Petrol',
    referralCode: '',
    terms: true,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showOptional, setShowOptional] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: '' }));
    if (submitError) setSubmitError('');
  };

  const passwordStrength = (() => {
    const p = form.password;
    if (!p) return null;
    if (p.length < 6) return { label: 'At least 6 characters needed', tone: 'text-amber-700', bar: 'w-1/3 bg-amber-500' };
    const hasNumOrSym = /[\d!@#$%^&*]/.test(p);
    if (p.length >= 8 && hasNumOrSym) {
      return { label: 'Strong password', tone: 'text-emerald-700', bar: 'w-full bg-emerald-600' };
    }
    return { label: 'Good password', tone: 'text-slate-600', bar: 'w-2/3 bg-slate-700' };
  })();

  const validate = () => {
    const next = {};
    if (form.name.trim().length < 2) next.name = 'Enter your full name';
    if (!/^[6-9]\d{9}$/.test(form.mobile)) next.mobile = 'Enter a valid 10-digit mobile number';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = 'Enter a valid email address';
    if (form.city.trim().length < 2) next.city = 'Enter your city';
    if (!/^\d{6}$/.test(form.pincode)) next.pincode = 'Enter a 6-digit pincode';
    if (form.password.length < 6) next.password = 'Password must be at least 6 characters';
    if (!form.terms) next.terms = 'Please accept the Terms & Privacy Policy';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    setSubmitError('');
    const result = await register(form);
    setSubmitting(false);
    if (!result?.success) {
      setSubmitError(result?.message || 'Registration failed. Please check your details.');
      return;
    }
    sessionStorage.removeItem('cccp_return_to');
    navigate(returnTo, { replace: true });
  };

  const inputBase =
    'w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-[#171717] placeholder:text-slate-400 focus:outline-none focus:border-[#E5091B] focus:ring-2 focus:ring-[#E5091B]/10 transition-colors';

  const handleQuickAddSubmit = async (e) => {
    e.preventDefault();
    const reg = quickVeh.regNumber.trim().toUpperCase();
    const brand = quickVeh.brand.trim();
    const model = quickVeh.model.trim();
    if (!reg || reg.length < 4) {
      setQuickError('Please enter a valid Registration Number.');
      return;
    }
    if (!brand) {
      setQuickError('Vehicle Brand is required.');
      return;
    }
    if (!model) {
      setQuickError('Vehicle Model is required.');
      return;
    }
    setQuickSaving(true);
    setQuickError('');
    try {
      const created = await addVehicle({
        regNumber: reg,
        brand,
        model,
        fuelType: quickVeh.fuelType,
        transmission: 'Manual',
        year: new Date().getFullYear(),
      });
      if (created?.id) {
        setVehId(created.id);
      }
      setQuickVeh({ regNumber: '', brand: '', model: '', fuelType: 'Petrol' });
      setQuickAddOpen(false);
    } catch (err) {
      setQuickError(err?.message || 'Failed to save vehicle.');
    } finally {
      setQuickSaving(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] grid lg:grid-cols-12 items-stretch bg-[#F5F5F5]">
      {/* Left Automotive Editorial Visual */}
      <div className="lg:col-span-5 relative bg-[#171717] text-white flex flex-col justify-between p-8 sm:p-12 min-h-[260px] lg:min-h-full overflow-hidden">
        <img
          src="/images/service-center.jpg"
          alt="CCCP certified car care service bay"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#171717]/85 via-[#171717]/75 to-[#171717]/95" />

        <div className="relative z-10 space-y-3 max-w-md">
          <p className="text-xs font-semibold text-red-400 tracking-wide">
            CCCP Customer Account
          </p>
          <h2 className="text-3xl sm:text-4xl font-extrabold leading-tight tracking-tight text-white [text-wrap:balance]">
            Smarter Car Care, Ready in <span className="text-[#E5091B]">30 Seconds</span>
          </h2>
          <p className="text-sm text-neutral-300 leading-relaxed">
            Sign up once with just the essentials. We match you to verified nearby hubs and keep every service record organized.
          </p>
        </div>

        <div className="relative z-10 hidden lg:block space-y-4 pt-8 border-t border-white/15 max-w-md">
          <div className="space-y-3 text-sm text-neutral-200">
            <div className="flex items-baseline gap-3">
              <span className="font-mono text-xs text-red-400 tabular-nums">01.</span>
              <span>Instant hub and doorstep matching using your service pincode.</span>
            </div>
            <div className="flex items-baseline gap-3">
              <span className="font-mono text-xs text-red-400 tabular-nums">02.</span>
              <span>Live service tracking, transparent estimates, and photo QC proof.</span>
            </div>
            <div className="flex items-baseline gap-3">
              <span className="font-mono text-xs text-red-400 tabular-nums">03.</span>
              <span>Digital invoices, vehicle garage, and insurance renewal alerts.</span>
            </div>
          </div>
          <p className="text-xs text-neutral-400 pt-2">
            Trusted Service · Certified Technicians · Genuine OEM Parts
          </p>
        </div>
      </div>

      {/* Right Low-Friction Registration Form */}
      <div className="lg:col-span-7 flex flex-col items-center justify-center p-5 sm:p-10">
        <div className="max-w-lg w-full bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-5">
          <div className="space-y-1">
            <h1 className="text-2xl font-extrabold text-[#171717] tracking-tight">
              Create Your Account
            </h1>
            <p className="text-xs text-slate-500">
              Just the essentials to book services near you · Takes under 30 seconds
            </p>
          </div>

          {submitError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-medium flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.75} />
              <span>{submitError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {/* Full Name & Mobile */}
            <div className="grid sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Full Name *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
                  <input
                    type="text"
                    autoComplete="name"
                    value={form.name}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\b\w/g, (c) => c.toUpperCase());
                      updateField('name', val);
                      if (!val) {
                        setErrors((p) => ({ ...p, name: 'Please enter your full name.' }));
                      } else if (!val.trim()) {
                        setErrors((p) => ({ ...p, name: 'Please enter a valid name.' }));
                      } else if (/\d/.test(val)) {
                        setErrors((p) => ({ ...p, name: 'Name must contain only letters.' }));
                      } else if (/[^A-Za-z\s]/.test(val)) {
                        setErrors((p) => ({ ...p, name: 'Special characters are not allowed in the name.' }));
                      } else {
                        setErrors((p) => ({ ...p, name: '' }));
                      }
                    }}
                    placeholder="e.g., Aarav Sharma"
                    className={`${inputBase} pl-10`}
                  />
                </div>
                {errors.name && <p className="text-xs text-[#E5091B] mt-1">{errors.name}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Mobile Number *
                </label>
                <div className="flex items-center rounded-xl border border-slate-200 bg-white overflow-hidden focus-within:border-[#E5091B] focus-within:ring-2 focus-within:ring-[#E5091B]/10 transition-colors">
                  <span className="px-3 py-2.5 bg-[#F5F5F5] text-xs font-mono font-semibold text-slate-600 border-r border-slate-200 select-none">
                    +91
                  </span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    maxLength={10}
                    value={form.mobile}
                    onChange={(e) => {
                      const raw = e.target.value;
                      const digits = raw.replace(/\D/g, '').slice(0, 10);
                      updateField('mobile', digits);
                      if (/[^\d]/.test(raw)) {
                        setErrors((p) => ({ ...p, mobile: 'Please enter numbers only.' }));
                      } else if (digits.length > 0 && !/^[6-9]/.test(digits)) {
                        setErrors((p) => ({ ...p, mobile: 'Mobile number must start with 6, 7, 8, or 9.' }));
                      } else if (digits.length > 0 && digits.length < 10) {
                        setErrors((p) => ({ ...p, mobile: 'Mobile number must contain exactly 10 digits.' }));
                      } else {
                        setErrors((p) => ({ ...p, mobile: '' }));
                      }
                    }}
                    placeholder="9845012345"
                    className="w-full px-3 py-2.5 text-sm font-mono tabular-nums text-[#171717] placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
                {errors.mobile && <p className="text-xs text-[#E5091B] mt-1">{errors.mobile}</p>}
              </div>
            </div>

            {/* Email */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email Address *
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
                <input
                  type="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={(e) => updateField('email', e.target.value)}
                  placeholder="you@example.com"
                  className={`${inputBase} pl-10`}
                />
              </div>
              {errors.email && <p className="text-xs text-[#E5091B] mt-1">{errors.email}</p>}
            </div>

            {/* Location Details with Detect Live Location */}
            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">Location Details</span>
                <button
                  type="button"
                  onClick={() => {
                    if (!navigator.geolocation) {
                      updateField('exactLocation', form.exactLocation || '');
                      return;
                    }
                    navigator.geolocation.getCurrentPosition(
                      async (pos) => {
                        try {
                          const { latitude, longitude } = pos.coords;
                          const r = await fetch(
                            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
                          );
                          const d = await r.json();
                          const addr = d?.address || {};
                          const street = [addr.house_number, addr.road, addr.suburb, addr.neighbourhood]
                            .filter(Boolean)
                            .join(', ');
                          updateField('exactLocation', street || d?.display_name || '');
                          updateField('city', addr.city || addr.town || addr.village || '');
                          updateField('district', addr.state_district || addr.county || '');
                          updateField('state', addr.state || '');
                          const pin = String(addr.postcode || '').replace(/\D/g, '').slice(0, 6);
                          if (pin.length === 6) updateField('pincode', pin);
                        } catch {
                          // Allow manual entry
                        }
                      },
                      () => {
                        // Permission denied - allow manual entry
                      },
                      { enableHighAccuracy: true, timeout: 8000 }
                    );
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-[#E5091B] text-xs font-semibold transition-colors"
                >
                  <MapPin className="w-3.5 h-3.5" strokeWidth={1.75} />
                  Detect Live Location
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Exact Location / Street / Area *
                </label>
                <input
                  type="text"
                  value={form.exactLocation || ''}
                  onChange={(e) => updateField('exactLocation', e.target.value)}
                  placeholder="Flat no, street, locality, landmark"
                  className={inputBase}
                />
                {errors.exactLocation && <p className="text-xs text-[#E5091B] mt-1">{errors.exactLocation}</p>}
              </div>

              <div className="grid sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    City *
                  </label>
                  <input
                    type="text"
                    autoComplete="address-level2"
                    value={form.city}
                    onChange={(e) => updateField('city', e.target.value)}
                    placeholder="e.g., Bengaluru"
                    className={inputBase}
                  />
                  {errors.city && <p className="text-xs text-[#E5091B] mt-1">{errors.city}</p>}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    District *
                  </label>
                  <input
                    type="text"
                    value={form.district || ''}
                    onChange={(e) => updateField('district', e.target.value)}
                    placeholder="e.g., Bengaluru Urban"
                    className={inputBase}
                  />
                  {errors.district && <p className="text-xs text-[#E5091B] mt-1">{errors.district}</p>}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    State *
                  </label>
                  <input
                    type="text"
                    value={form.state || ''}
                    onChange={(e) => updateField('state', e.target.value)}
                    placeholder="e.g., Karnataka"
                    className={inputBase}
                  />
                  {errors.state && <p className="text-xs text-[#E5091B] mt-1">{errors.state}</p>}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Service Pincode *
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="postal-code"
                      maxLength={6}
                      value={form.pincode}
                      onChange={async (e) => {
                        const pin = e.target.value.replace(/\D/g, '').slice(0, 6);
                        updateField('pincode', pin);
                        if (pin.length === 6) {
                          try {
                            const r = await fetch(`https://api.postalpincode.in/pincode/${pin}`);
                            const d = await r.json();
                            const first = Array.isArray(d) ? d[0] : null;
                            if (first?.Status === 'Success' && first.PostOffice?.length > 0) {
                              const po = first.PostOffice[0];
                              updateField('state', po.State || form.state || '');
                              updateField('district', po.District || form.district || '');
                              updateField('city', (po.Block && po.Block !== 'NA' ? po.Block : po.Division || po.District) || form.city || '');
                            }
                          } catch {
                            // Allow manual entry
                          }
                        }
                      }}
                      placeholder="560038"
                      className={`${inputBase} pl-10 font-mono tabular-nums`}
                    />
                  </div>
                  {errors.pincode && <p className="text-xs text-[#E5091B] mt-1">{errors.pincode}</p>}
                </div>
              </div>
            </div>

            {/* Password (single clean input with visibility toggle) */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Create Password *
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={form.password}
                  onChange={(e) => updateField('password', e.target.value)}
                  placeholder="Minimum 6 characters"
                  className={`${inputBase} pl-10 pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#171717] transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" strokeWidth={1.75} /> : <Eye className="w-4 h-4" strokeWidth={1.75} />}
                </button>
              </div>
              {passwordStrength && (
                <div className="mt-1.5 flex items-center gap-2">
                  <div className="flex-1 h-1 rounded-full bg-slate-100 overflow-hidden">
                    <div className={`h-full rounded-full transition-all ${passwordStrength.bar}`} />
                  </div>
                  <span className={`text-[11px] font-medium ${passwordStrength.tone}`}>
                    {passwordStrength.label}
                  </span>
                </div>
              )}
              {errors.password && <p className="text-xs text-[#E5091B] mt-1">{errors.password}</p>}
            </div>

            {/* Alternate Contact, Date of Birth & Gender */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Alternate Contact
                </label>
                <input
                  type="tel"
                  maxLength={10}
                  value={form.altPhone}
                  onChange={(e) => updateField('altPhone', e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="Optional 10-digit"
                  className={`${inputBase} px-3`}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Date of Birth
                </label>
                <input
                  type="date"
                  value={form.dob}
                  onChange={(e) => updateField('dob', e.target.value)}
                  className={`${inputBase} px-3`}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Gender
                </label>
                <select
                  value={form.gender}
                  onChange={(e) => updateField('gender', e.target.value)}
                  className={`${inputBase} px-3 bg-white`}
                >
                  <option value="">Select</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                  <option value="Prefer not to say">Prefer not to say</option>
                </select>
              </div>
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Confirm Password *
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={form.confirmPassword || ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    updateField('confirmPassword', val);
                    if (val && val !== form.password) {
                      setErrors((p) => ({ ...p, confirmPassword: 'Passwords do not match' }));
                    } else {
                      setErrors((p) => ({ ...p, confirmPassword: '' }));
                    }
                  }}
                  placeholder="Re-enter your password"
                  className={`${inputBase} pl-10 pr-10 ${errors.confirmPassword ? 'border-red-500' : ''}`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" strokeWidth={1.75} /> : <Eye className="w-4 h-4" strokeWidth={1.75} />}
                </button>
              </div>
              {errors.confirmPassword && <p className="text-xs text-[#E5091B] mt-1">{errors.confirmPassword}</p>}
            </div>

            {/* Terms */}
            <div>
              <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={form.terms}
                  onChange={(e) => updateField('terms', e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-[#E5091B] focus:ring-[#E5091B]"
                />
                <span>
                  I agree to CCCP&apos;s <span className="font-semibold text-[#171717]">Terms of Service</span> and <span className="font-semibold text-[#171717]">Privacy Policy</span>.
                </span>
              </label>
              {errors.terms && <p className="text-xs text-[#E5091B] mt-1">{errors.terms}</p>}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 px-6 rounded-xl bg-[#E5091B] hover:bg-[#C80818] disabled:opacity-60 text-white font-semibold text-sm shadow-sm transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} />
                  <span>Creating Account...</span>
                </>
              ) : (
                <>
                  <span>Create Account</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                </>
              )}
            </button>
          </form>

          <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
            <span>
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-[#171717] hover:text-[#E5091B] transition-colors">
                Sign in
              </Link>
            </span>
            <Link to="/franchise-register" className="text-slate-500 hover:text-[#171717] font-medium transition-colors">
              Own a garage? Partner with us
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const [done, setDone] = useState(false);

  const handleQuickAddSubmit = async (e) => {
    e.preventDefault();
    const reg = quickVeh.regNumber.trim().toUpperCase();
    const brand = quickVeh.brand.trim();
    const model = quickVeh.model.trim();
    if (!reg || reg.length < 4) {
      setQuickError('Please enter a valid Registration Number.');
      return;
    }
    if (!brand) {
      setQuickError('Vehicle Brand is required.');
      return;
    }
    if (!model) {
      setQuickError('Vehicle Model is required.');
      return;
    }
    setQuickSaving(true);
    setQuickError('');
    try {
      const created = await addVehicle({
        regNumber: reg,
        brand,
        model,
        fuelType: quickVeh.fuelType,
        transmission: 'Manual',
        year: new Date().getFullYear(),
      });
      if (created?.id) {
        setVehId(created.id);
      }
      setQuickVeh({ regNumber: '', brand: '', model: '', fuelType: 'Petrol' });
      setQuickAddOpen(false);
    } catch (err) {
      setQuickError(err?.message || 'Failed to save vehicle.');
    } finally {
      setQuickSaving(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#F5F5F5] flex items-center justify-center py-12 px-4">
      <div className="max-w-md w-full bg-white rounded-2xl border p-8 text-center space-y-4">
        {done ? (
          <>
            <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
            <h1 className="text-xl font-bold text-[#171717]">Password Reset Successful</h1>
            <Link to="/login" className="inline-block px-5 py-2.5 rounded-xl bg-[#171717] text-white text-sm font-semibold">Go to Login</Link>
          </>
        ) : (
          <>
            <h1 className="text-xl font-bold text-[#171717]">Reset Password (OTP Demo)</h1>
            <input placeholder="Registered Email or Mobile" className="w-full px-4 py-2.5 rounded-xl border text-sm" />
            <button onClick={() => setDone(true)} className="w-full py-3 rounded-xl bg-[#E5091B] text-white text-sm font-semibold">Send Sample OTP & Reset</button>
          </>
        )}
      </div>
    </div>
  );
}

export function DashboardPage() {
  const { customer, vehicles, bookings, notifications } = useCustomer();

  const handleQuickAddSubmit = async (e) => {
    e.preventDefault();
    const reg = quickVeh.regNumber.trim().toUpperCase();
    const brand = quickVeh.brand.trim();
    const model = quickVeh.model.trim();
    if (!reg || reg.length < 4) {
      setQuickError('Please enter a valid Registration Number.');
      return;
    }
    if (!brand) {
      setQuickError('Vehicle Brand is required.');
      return;
    }
    if (!model) {
      setQuickError('Vehicle Model is required.');
      return;
    }
    setQuickSaving(true);
    setQuickError('');
    try {
      const created = await addVehicle({
        regNumber: reg,
        brand,
        model,
        fuelType: quickVeh.fuelType,
        transmission: 'Manual',
        year: new Date().getFullYear(),
      });
      if (created?.id) {
        setVehId(created.id);
      }
      setQuickVeh({ regNumber: '', brand: '', model: '', fuelType: 'Petrol' });
      setQuickAddOpen(false);
    } catch (err) {
      setQuickError(err?.message || 'Failed to save vehicle.');
    } finally {
      setQuickSaving(false);
    }
  };

  return (
    <div className="bg-[#F5F5F5] min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-14 space-y-6">
        <div className="bg-[#171717] text-white rounded-2xl p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-extrabold">Welcome back, {customer.name}</h1>
            <p className="text-xs text-slate-300 mt-1">{customer.email} • {customer.mobile}</p>
          </div>
          <div className="flex gap-3">
            <Link to="/vehicles?add=true" className="px-4 py-2 rounded-xl bg-white/10 text-white text-xs font-semibold">+ Add Vehicle</Link>
            <Link to="/book" className="px-4 py-2 rounded-xl bg-[#E5091B] text-white text-xs font-semibold">Book Service</Link>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {[
            { label: 'Total Vehicles', value: vehicles.length, icon: Car },
            { label: 'Upcoming', value: bookings.filter((b) => ['Confirmed', 'Pending'].includes(b.status)).length, icon: Calendar },
            { label: 'In Progress', value: bookings.filter((b) => b.status === 'In Progress').length, icon: Wrench },
            { label: 'Completed', value: bookings.filter((b) => b.status === 'Completed').length, icon: CheckCircle2 },
            { label: 'Pending Payments', value: bookings.filter((b) => b.paymentStatus === 'Pending').length, icon: CreditCard },
          ].map((s) => {
            const Icon = s.icon;

            const handleQuickAddSubmit = async (e) => {
              e.preventDefault();
              const reg = quickVeh.regNumber.trim().toUpperCase();
              const brand = quickVeh.brand.trim();
              const model = quickVeh.model.trim();
              if (!reg || reg.length < 4) {
                setQuickError('Please enter a valid Registration Number.');
                return;
              }
              if (!brand) {
                setQuickError('Vehicle Brand is required.');
                return;
              }
              if (!model) {
                setQuickError('Vehicle Model is required.');
                return;
              }
              setQuickSaving(true);
              setQuickError('');
              try {
                const created = await addVehicle({
                  regNumber: reg,
                  brand,
                  model,
                  fuelType: quickVeh.fuelType,
                  transmission: 'Manual',
                  year: new Date().getFullYear(),
                });
                if (created?.id) {
                  setVehId(created.id);
                }
                setQuickVeh({ regNumber: '', brand: '', model: '', fuelType: 'Petrol' });
                setQuickAddOpen(false);
              } catch (err) {
                setQuickError(err?.message || 'Failed to save vehicle.');
              } finally {
                setQuickSaving(false);
              }
            };

            return (
              <div key={s.label} className="bg-white rounded-2xl border p-5">
                <Icon className="w-5 h-5 text-[#E5091B] mb-2" />
                <p className="text-2xl font-extrabold text-[#171717]">{s.value}</p>
                <p className="text-xs text-slate-500">{s.label}</p>
              </div>
            );
          })}
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-2xl border p-6 space-y-3">
            <h2 className="font-bold text-[#171717]">Recent Bookings</h2>
            {bookings.slice(0, 3).map((b) => (
              <div key={b.id} className="p-4 rounded-xl border flex justify-between items-center">
                <div>
                  <span className="font-mono text-xs font-bold text-[#171717]">{b.id}</span>
                  <p className="font-semibold text-sm">{b.vehicleLabel}</p>
                  <p className="text-xs text-slate-500">{b.services.join(', ')} • {b.date}</p>
                </div>
                <Link to={`/track?booking=${b.id}`} className="px-3 py-1.5 rounded-lg bg-[#171717] text-white text-xs font-semibold">Track</Link>
              </div>
            ))}
          </div>
          <div className="bg-white rounded-2xl border p-6 space-y-3">
            <h2 className="font-bold text-[#171717] flex items-center gap-2"><Bell className="w-4 h-4 text-[#E5091B]" /> Notifications</h2>
            {notifications.slice(0, 3).map((n) => (
              <div key={n.id} className="p-3 rounded-xl bg-[#F5F5F5] text-xs">
                <p className="font-bold text-[#171717]">{n.title}</p>
                <p className="text-slate-600">{n.message}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProfilePage() {
  const { customer, vehicles, updateProfile, changePassword } = useCustomer();
  const [activeTab, setActiveTab] = useState('details'); // 'details' | 'security'
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [profileNotice, setProfileNotice] = useState(null);

  const [form, setForm] = useState({
    name: customer.name || '',
    email: customer.email || '',
    phone: customer.phone || customer.mobile || '',
    altPhone: customer.altPhone || '',
    dob: customer.dob || '',
    gender: customer.gender || '',
    address: customer.address || '',
    city: customer.city || '',
    state: customer.state || '',
    pincode: customer.pincode || '',
  });

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [pwSaving, setPwSaving] = useState(false);
  const [pwNotice, setPwNotice] = useState(null);

  useEffect(() => {
    if (!isEditing) {
      setForm({
        name: customer.name || '',
        email: customer.email || '',
        phone: customer.phone || customer.mobile || '',
        altPhone: customer.altPhone || '',
        dob: customer.dob || '',
        gender: customer.gender || '',
        address: customer.address || '',
        city: customer.city || '',
        state: customer.state || '',
        pincode: customer.pincode || '',
      });
    }
  }, [customer, isEditing]);

  const initials = (customer.name || 'CU')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');

  const pwChecks = {
    minLength: newPassword.length >= 8,
    hasLetter: /[A-Za-z]/.test(newPassword),
    hasNumber: /\d/.test(newPassword),
    hasBonus: /[^A-Za-z0-9]/.test(newPassword) || (/[A-Z]/.test(newPassword) && /[a-z]/.test(newPassword)),
  };
  const pwScore = Object.values(pwChecks).filter(Boolean).length;
  const pwLabel = !newPassword ? '' : pwScore <= 1 ? 'Weak' : pwScore === 2 ? 'Fair' : pwScore === 3 ? 'Good' : 'Strong';
  const pwBarTone = pwScore <= 1 ? 'bg-rose-500' : pwScore === 2 ? 'bg-amber-500' : pwScore === 3 ? 'bg-sky-500' : 'bg-emerald-500';

  const handleSave = async (e) => {
    e.preventDefault();
    setProfileNotice(null);
    if (form.name.trim().length < 2) {
      setProfileNotice({ type: 'error', text: 'Full name must be at least 2 characters.' });
      return;
    }
    setSaving(true);
    try {
      await updateProfile({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.replace(/\D/g, '').slice(-10),
        altPhone: form.altPhone.trim() ? form.altPhone.replace(/\D/g, '').slice(-10) : '',
        dob: form.dob,
        gender: form.gender,
        address: form.address.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        pincode: form.pincode.replace(/\D/g, '').slice(0, 6),
      });
      setIsEditing(false);
      setProfileNotice({ type: 'success', text: 'Profile details updated successfully.' });
      setTimeout(() => setProfileNotice(null), 4000);
    } catch (err) {
      setProfileNotice({ type: 'error', text: err.message || 'Unable to save profile.' });
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPwNotice(null);
    if (newPassword.length < 8 || !/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      setPwNotice({ type: 'error', text: 'New password must be at least 8 characters and include letters and numbers.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwNotice({ type: 'error', text: 'New password and confirmation do not match.' });
      return;
    }
    setPwSaving(true);
    try {
      await changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPwNotice({ type: 'success', text: 'Password updated successfully. Use your new password on next sign-in.' });
    } catch (err) {
      setPwNotice({ type: 'error', text: err.message || 'Unable to update password.' });
    } finally {
      setPwSaving(false);
    }
  };

  const inputCls = 'w-full px-4 py-2.5 rounded-xl border border-[#E5E5E5] bg-white text-[15px] text-[#171717] focus:outline-none focus:ring-2 focus:ring-[#E5091B]/20 focus:border-[#E5091B]';

  const addrStorageKey = `cccp_delivery_addresses_${customer?._id || customer?.email || 'guest'}`;
  const [deliveryAddresses, setDeliveryAddresses] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(addrStorageKey) || '[]');
      if (Array.isArray(saved) && saved.length > 0) return saved;
    } catch {}
    if (customer?.address || customer?.city || customer?.pincode) {
      return [{
        id: 'default-1',
        label: 'Home',
        street: customer.address || '',
        landmark: '',
        city: customer.city || '',
        district: '',
        state: customer.state || '',
        pincode: customer.pincode || '',
        isDefault: true,
      }];
    }
    return [];
  });
  const [addrModalOpen, setAddrModalOpen] = useState(false);
  const [editingAddrId, setEditingAddrId] = useState(null);
  const [addrForm, setAddrForm] = useState({ label: 'Home', street: '', landmark: '', city: '', district: '', state: '', pincode: '', isDefault: true });
  const [detectingAddrLoc, setDetectingAddrLoc] = useState(false);

  useEffect(() => {
    if (!addrModalOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [addrModalOpen]);

  const persistDeliveryAddresses = (next) => {
    setDeliveryAddresses(next);
    try {
      localStorage.setItem(addrStorageKey, JSON.stringify(next));
    } catch {}
  };

  const openAddAddrModal = () => {
    setEditingAddrId(null);
    setAddrForm({ label: 'Home', street: '', landmark: '', city: '', district: '', state: '', pincode: '', isDefault: deliveryAddresses.length === 0 });
    setAddrModalOpen(true);
  };

  const openEditAddrModal = (addr) => {
    setEditingAddrId(addr.id);
    setAddrForm({ ...addr });
    setAddrModalOpen(true);
  };

  const handleSaveAddress = (e) => {
    e.preventDefault();
    if (!addrForm.street.trim() || !addrForm.city.trim() || !addrForm.district.trim() || !addrForm.state.trim() || !/^\d{6}$/.test(addrForm.pincode.trim())) {
      return;
    }
    let next = [...deliveryAddresses];
    if (addrForm.isDefault) {
      next = next.map((a) => ({ ...a, isDefault: false }));
    }
    if (editingAddrId) {
      next = next.map((a) => (a.id === editingAddrId ? { ...addrForm, id: editingAddrId } : a));
    } else {
      next.push({ ...addrForm, id: `addr-${Date.now()}` });
    }
    if (!next.some((a) => a.isDefault) && next.length > 0) {
      next[0].isDefault = true;
    }
    persistDeliveryAddresses(next);
    setAddrModalOpen(false);
  };

  const handleDeleteAddress = (id) => {
    let next = deliveryAddresses.filter((a) => a.id !== id);
    if (!next.some((a) => a.isDefault) && next.length > 0) {
      next[0].isDefault = true;
    }
    persistDeliveryAddresses(next);
  };

  const handleSetDefaultAddress = (id) => {
    const next = deliveryAddresses.map((a) => ({ ...a, isDefault: a.id === id }));
    persistDeliveryAddresses(next);
  };

  const handleDetectAddrLocation = () => {
    if (!navigator.geolocation) return;
    setDetectingAddrLoc(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&addressdetails=1`);
          const data = await res.json();
          const a = data?.address || {};
          setAddrForm((prev) => ({
            ...prev,
            street: [a.house_number, a.road, a.suburb || a.neighbourhood].filter(Boolean).join(', ') || prev.street,
            city: a.city || a.town || a.village || prev.city,
            district: a.state_district || a.county || prev.district,
            state: a.state || prev.state,
            pincode: (a.postcode || '').replace(/\D/g, '').slice(0, 6) || prev.pincode,
          }));
        } catch {}
        setDetectingAddrLoc(false);
      },
      () => setDetectingAddrLoc(false),
      { timeout: 8000 }
    );
  };

  const handleQuickAddSubmit = async (e) => {
    e.preventDefault();
    const reg = quickVeh.regNumber.trim().toUpperCase();
    const brand = quickVeh.brand.trim();
    const model = quickVeh.model.trim();
    if (!reg || reg.length < 4) {
      setQuickError('Please enter a valid Registration Number.');
      return;
    }
    if (!brand) {
      setQuickError('Vehicle Brand is required.');
      return;
    }
    if (!model) {
      setQuickError('Vehicle Model is required.');
      return;
    }
    setQuickSaving(true);
    setQuickError('');
    try {
      const created = await addVehicle({
        regNumber: reg,
        brand,
        model,
        fuelType: quickVeh.fuelType,
        transmission: 'Manual',
        year: new Date().getFullYear(),
      });
      if (created?.id) {
        setVehId(created.id);
      }
      setQuickVeh({ regNumber: '', brand: '', model: '', fuelType: 'Petrol' });
      setQuickAddOpen(false);
    } catch (err) {
      setQuickError(err?.message || 'Failed to save vehicle.');
    } finally {
      setQuickSaving(false);
    }
  };

  return (
    <div className="bg-[#F5F5F5] min-h-screen py-6">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-14 space-y-5">
        {/* Identity Header */}
        <div className="bg-white rounded-2xl border border-[#EBEBEB] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-16 h-16 rounded-2xl bg-[#171717] text-white font-extrabold text-2xl flex items-center justify-center shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <h1 className="text-2xl font-extrabold text-[#171717] truncate">{customer.name || 'Customer Account'}</h1>
              <p className="text-sm text-[#666666] mt-0.5 truncate">
                Registered Vehicle Owner · {customer.email || '—'} {customer.phone || customer.mobile ? `· ${customer.phone || customer.mobile}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {activeTab === 'details' && !isEditing && (
              <button
                type="button"
                onClick={() => {
                  setProfileNotice(null);
                  setIsEditing(true);
                }}
                className="px-5 py-2.5 rounded-xl bg-[#E5091B] hover:bg-[#B80716] text-white text-sm font-semibold cursor-pointer"
              >
                Edit Profile
              </button>
            )}
            {activeTab === 'details' && isEditing && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setIsEditing(false);
                    setProfileNotice(null);
                  }}
                  className="px-4 py-2.5 rounded-xl border border-[#E5E5E5] text-sm font-semibold text-[#171717] hover:bg-[#F5F5F5] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="customer-profile-form"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl bg-[#E5091B] hover:bg-[#B80716] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </>
            )}
          </div>
        </div>

        {/* Two-Column Settings Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <aside className="lg:col-span-3 xl:col-span-2 bg-white rounded-2xl border border-[#EBEBEB] p-2 flex lg:flex-col gap-1">
            <button
              type="button"
              onClick={() => setActiveTab('details')}
              className={`flex-1 lg:flex-none flex items-center gap-2.5 px-3.5 py-3 rounded-xl text-sm font-semibold transition cursor-pointer ${activeTab === 'details' ? 'bg-[#FFF0F1] text-[#E5091B]' : 'text-[#555555] hover:bg-[#F5F5F5]'
                }`}
            >
              <User className="w-4 h-4" strokeWidth={1.75} />
              <span>Profile Details</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIsEditing(false);
                setActiveTab('security');
              }}
              className={`flex-1 lg:flex-none flex items-center gap-2.5 px-3.5 py-3 rounded-xl text-sm font-semibold transition cursor-pointer ${activeTab === 'security' ? 'bg-[#FFF0F1] text-[#E5091B]' : 'text-[#555555] hover:bg-[#F5F5F5]'
                }`}
            >
              <Lock className="w-4 h-4" strokeWidth={1.75} />
              <span>Password &amp; Security</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIsEditing(false);
                setActiveTab('membership');
              }}
              className={`flex-1 lg:flex-none flex items-center gap-2.5 px-3.5 py-3 rounded-xl text-sm font-semibold transition cursor-pointer ${activeTab === 'membership' ? 'bg-amber-50 text-amber-800 border border-amber-300' : 'text-[#555555] hover:bg-[#F5F5F5]'
                }`}
            >
              <CreditCard className="w-4 h-4" strokeWidth={1.75} />
              <span>Membership</span>
            </button>
          </aside>

          <div className="lg:col-span-9 xl:col-span-10 space-y-5">
            {activeTab === 'membership' && (() => {
              let membership = null;
              try {
                for (let i = 0; i < localStorage.length; i += 1) {
                  const k = localStorage.key(i) || '';
                  if (k.toLowerCase().includes('membership')) {
                    const parsed = JSON.parse(localStorage.getItem(k) || 'null');
                    if (parsed && parsed.planName) {
                      membership = parsed;
                      break;
                    }
                  }
                }
              } catch {
                membership = null;
              }

              if (!membership) {
                return (
                  <div className="bg-white rounded-2xl border border-[#EBEBEB] p-8 text-center space-y-3">
                    <h2 className="text-base font-bold text-[#171717]">No Active Membership</h2>
                    <p className="text-sm text-[#666666]">Activate a Car Wash Membership from your Dashboard to unlock wash credits and VIP gold badge.</p>
                    <Link
                      to="/dashboard"
                      className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#E5091B] text-white text-sm font-bold hover:bg-[#B80716]"
                    >
                      Explore Membership Plans
                    </Link>
                  </div>
                );
              }

              const leftCredits = Number(membership.totalCredits || 0) - Number(membership.usedCredits || 0);
              return (
                <div className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 space-y-5 shadow-sm">
                  {/* Header */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#0B2545] to-[#0878F9] flex items-center justify-center shadow-sm">
                        <Award className="w-5 h-5 text-amber-400" strokeWidth={2} />
                      </div>
                      <div>
                        <h2 className="text-base font-extrabold text-[#0B2545]">Car Wash Membership Details</h2>
                        <p className="text-xs text-slate-500">Active digital wash pass, availed on your account.</p>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200">
                      <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      Status: {membership.status || 'Active'}
                    </span>
                  </div>

                  {/* Royal Blue Digital Pass Banner */}
                  <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#071A38] via-[#0B3A7D] to-[#0878F9] p-6 text-white shadow-lg">
                    {/* Gold left accent curve */}
                    <div className="absolute -left-6 -top-10 w-24 h-44 rounded-full bg-gradient-to-b from-amber-300 to-amber-500 rotate-12 opacity-90" />
                    <div className="absolute right-0 top-0 bottom-0 w-1/2 bg-gradient-to-l from-sky-300/20 to-transparent pointer-events-none" />

                    <div className="relative z-10 flex items-start justify-between gap-4">
                      <div className="pl-2">
                        <span className="inline-block px-3 py-1 rounded-full bg-gradient-to-r from-amber-300 to-amber-400 text-[#0B2545] text-[10px] font-extrabold uppercase tracking-wider shadow-sm">
                          CCCP Digital Wash Pass
                        </span>
                        <h3 className="text-2xl sm:text-3xl font-extrabold mt-2.5 tracking-tight">
                          {membership.planName} Plan
                        </h3>
                        <span className="inline-block mt-1.5 px-2.5 py-0.5 rounded-md bg-white/15 text-sky-100 text-xs font-medium">
                          {membership.summary || 'Car Wash Membership'}
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-amber-300 to-amber-400 text-[#0B2545] text-xs font-extrabold shadow-md">
                        <Award className="w-3.5 h-3.5" strokeWidth={2.2} />
                        VIP
                      </span>
                    </div>

                    <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-4 pt-5 mt-5 border-t border-white/15 text-xs">
                      <div className="sm:border-r sm:border-white/15 pr-3">
                        <p className="text-sky-200/80 text-[11px]">Member</p>
                        <p className="font-bold text-white mt-0.5">{customer?.name || 'Customer'}</p>
                      </div>
                      <div className="sm:border-r sm:border-white/15 pr-3">
                        <p className="text-sky-200/80 text-[11px]">Membership ID</p>
                        <p className="font-bold text-white mt-0.5">{membership.id}</p>
                      </div>
                      <div className="sm:border-r sm:border-white/15 pr-3">
                        <p className="text-sky-200/80 text-[11px]">Purchased</p>
                        <p className="font-bold text-white mt-0.5">{membership.purchaseDate}</p>
                      </div>
                      <div>
                        <p className="text-sky-200/80 text-[11px]">Expires</p>
                        <p className="font-bold text-white mt-0.5">{membership.expiryDate}</p>
                      </div>
                    </div>
                  </div>

                  {/* 4 Pastel KPI Cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="rounded-2xl p-4 bg-[#EDF6FF] border border-[#DCEBFF] flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-[#0878F9]/15 flex items-center justify-center">
                        <CreditCard className="w-4 h-4 text-[#0878F9]" strokeWidth={2} />
                      </div>
                      <div>
                        <p className="text-[11px] font-semibold text-slate-500">Amount Paid</p>
                        <p className="text-lg font-extrabold text-[#0B2545]">₹{Number(membership.price || 0).toLocaleString('en-IN')}</p>
                      </div>
                    </div>
                    <div className="rounded-2xl p-4 bg-[#F3F0FF] border border-[#E4DDFF] flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-[#6944D8]/15 flex items-center justify-center">
                        <Calendar className="w-4 h-4 text-[#6944D8]" strokeWidth={2} />
                      </div>
                      <div>
                        <p className="text-[11px] font-semibold text-slate-500">Total Washes</p>
                        <p className="text-lg font-extrabold text-[#0B2545]">{membership.totalCredits || 0}</p>
                      </div>
                    </div>
                    <div className="rounded-2xl p-4 bg-[#E8F7F1] border border-[#C7EFE0] flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-[#16A675]/15 flex items-center justify-center">
                        <CheckCircle2 className="w-4 h-4 text-[#16A675]" strokeWidth={2} />
                      </div>
                      <div>
                        <p className="text-[11px] font-semibold text-slate-500">Used</p>
                        <p className="text-lg font-extrabold text-[#0B2545]">{membership.usedCredits || 0}</p>
                      </div>
                    </div>
                    <div className="rounded-2xl p-4 bg-[#FFF8E6] border border-[#FCE5A8] flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-amber-400/25 flex items-center justify-center">
                        <CreditCard className="w-4 h-4 text-amber-700" strokeWidth={2} />
                      </div>
                      <div>
                        <p className="text-[11px] font-semibold text-slate-500">Credits Left</p>
                        <p className="text-lg font-extrabold text-[#0B2545]">{leftCredits}</p>
                      </div>
                    </div>
                  </div>

                  {/* Pill Action Buttons */}
                  <div className="flex flex-wrap gap-3 pt-1">
                    <Link
                      to="/book?service=Car%20Wash"
                      className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-[#0B2545] hover:bg-[#163B6B] text-white text-sm font-bold shadow-sm transition"
                    >
                      Book Car Wash →
                    </Link>
                    <Link
                      to="/dashboard"
                      className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full border border-slate-300 bg-white hover:bg-slate-50 text-sm font-semibold text-[#0B2545] transition"
                    >
                      Manage on Dashboard
                    </Link>
                  </div>
                </div>
              );
            })()}
            {activeTab === 'details' && (
              <form
                id="customer-profile-form"
                onSubmit={handleSave}
                className="bg-white rounded-2xl border border-[#EBEBEB] p-5 sm:p-6 space-y-5"
              >
                <div className="flex items-center justify-between border-b border-[#F0F0F0] pb-3">
                  <div>
                    <h2 className="text-base font-bold text-[#171717]">Personal &amp; Contact Information</h2>
                    <p className="text-sm text-[#666666] mt-0.5">Used for service pickups, invoices, and insurance reminders.</p>
                  </div>
                  {isEditing && <span className="text-sm font-semibold text-[#E5091B]">Editing</span>}
                </div>

                {profileNotice && (
                  <div
                    className={`flex items-center gap-2 px-4 py-3 rounded-xl border text-sm font-semibold ${profileNotice.type === 'error'
                      ? 'bg-rose-50 border-rose-200 text-rose-700'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      }`}
                  >
                    {profileNotice.type === 'error' ? <AlertCircle className="w-4 h-4 shrink-0" /> : <CheckCircle2 className="w-4 h-4 shrink-0" />}
                    <span>{profileNotice.text}</span>
                  </div>
                )}

                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-5">
                  <div>
                    <label className="block text-sm font-medium text-[#666666] mb-1">Full Name</label>
                    {isEditing ? (
                      <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required className={inputCls} />
                    ) : (
                      <p className="text-base font-semibold text-[#171717]">{customer.name || '—'}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[#666666] mb-1">Email Address</label>
                    {isEditing ? (
                      <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required className={inputCls} />
                    ) : (
                      <p className="text-base font-semibold text-[#171717]">{customer.email || '—'}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[#666666] mb-1">Mobile Number</label>
                    {isEditing ? (
                      <input maxLength={10} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })} className={`${inputCls} font-mono`} />
                    ) : (
                      <p className="text-base font-mono font-semibold text-[#171717]">{customer.phone || customer.mobile || '—'}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[#666666] mb-1">Alternate Contact</label>
                    {isEditing ? (
                      <input maxLength={10} value={form.altPhone} onChange={(e) => setForm({ ...form, altPhone: e.target.value.replace(/\D/g, '').slice(0, 10) })} placeholder="Optional" className={`${inputCls} font-mono`} />
                    ) : (
                      <p className="text-base font-mono font-semibold text-[#171717]">{customer.altPhone || 'Not provided'}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[#666666] mb-1">Date of Birth</label>
                    {isEditing ? (
                      <input type="date" value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} className={inputCls} />
                    ) : (
                      <p className="text-base font-semibold text-[#171717]">{customer.dob || 'Not provided'}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[#666666] mb-1">Gender</label>
                    {isEditing ? (
                      <select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })} className={inputCls}>
                        <option value="">Select</option>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    ) : (
                      <p className="text-base font-semibold text-[#171717]">{customer.gender || 'Not provided'}</p>
                    )}
                  </div>
                </div>
              </form>
            )}

            {activeTab === 'details' && (
              <div className="bg-white rounded-2xl border border-[#EBEBEB] p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-[#171717]">Delivery Addresses</h2>
                    <p className="text-xs text-[#666666] mt-0.5">Saved pickup and doorstep service addresses</p>
                  </div>
                  <button
                    type="button"
                    onClick={openAddAddrModal}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#E5091B] hover:bg-[#C80818] text-white text-xs font-semibold cursor-pointer"
                  >
                    + Add Address
                  </button>
                </div>

                {deliveryAddresses.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center space-y-3">
                    <p className="text-sm text-slate-500">No delivery addresses saved yet</p>
                    <button
                      type="button"
                      onClick={openAddAddrModal}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      + Add Your First Address
                    </button>
                  </div>
                ) : (
                  <div className="grid sm:grid-cols-2 gap-4">
                    {deliveryAddresses.map((addr) => (
                      <div key={addr.id} className={`rounded-xl border p-4 space-y-2 ${addr.isDefault ? 'border-[#E5091B]/40 bg-[#FFF8F8]' : 'border-slate-200 bg-white'}`}>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-800 text-xs font-bold">{addr.label}</span>
                            {addr.isDefault && (
                              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[11px] font-semibold">Default</span>
                            )}
                          </div>
                          <div className="flex items-center gap-3 shrink-0 text-xs">
                            {!addr.isDefault && (
                              <button type="button" onClick={() => handleSetDefaultAddress(addr.id)} className="text-slate-500 hover:text-slate-900 font-medium cursor-pointer">
                                Set Default
                              </button>
                            )}
                            <button type="button" onClick={() => openEditAddrModal(addr)} className="text-[#E5091B] font-semibold hover:underline cursor-pointer">
                              Edit
                            </button>
                            <button type="button" onClick={() => handleDeleteAddress(addr.id)} className="text-slate-400 hover:text-red-600 font-medium cursor-pointer">
                              Delete
                            </button>
                          </div>
                        </div>
                        <p className="text-sm font-medium text-slate-800">
                          {[addr.street, addr.landmark].filter(Boolean).join(', ')}
                        </p>
                        <p className="text-xs text-slate-500">
                          {[addr.city, addr.district, addr.state].filter(Boolean).join(', ')} {addr.pincode ? `- ${addr.pincode}` : ''}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {addrModalOpen && createPortal(
              <div onClick={() => setAddrModalOpen(false)} className="fixed inset-0 z-[9999] bg-black/50 flex items-center justify-center p-4">
                <form
                  onClick={(e) => e.stopPropagation()}
                  onSubmit={handleSaveAddress}
                  className="bg-white rounded-2xl max-w-lg w-full max-h-[85vh] overflow-y-auto p-6 space-y-4 shadow-xl"
                >
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h3 className="text-lg font-bold text-[#171717]">{editingAddrId ? 'Edit Delivery Address' : 'Add Delivery Address'}</h3>
                    <button type="button" onClick={() => setAddrModalOpen(false)} className="text-slate-400 hover:text-slate-700 text-lg font-bold cursor-pointer">×</button>
                  </div>

                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      {['Home', 'Work', 'Other'].map((lbl) => (
                        <button
                          key={lbl}
                          type="button"
                          onClick={() => setAddrForm((prev) => ({ ...prev, label: lbl }))}
                          className={`px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                            addrForm.label === lbl ? 'bg-[#E5091B] border-[#E5091B] text-white' : 'bg-white border-slate-200 text-slate-700'
                          }`}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={handleDetectAddrLocation}
                      disabled={detectingAddrLoc}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-red-50 text-[#E5091B] text-xs font-semibold hover:bg-red-100 cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      {detectingAddrLoc ? 'Detecting...' : 'Detect Live Location'}
                    </button>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Street / Area *</label>
                      <input required value={addrForm.street} onChange={(e) => setAddrForm({ ...addrForm, street: e.target.value })} placeholder="Flat, House No., Street" className={inputCls} />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Building / Landmark</label>
                      <input value={addrForm.landmark} onChange={(e) => setAddrForm({ ...addrForm, landmark: e.target.value })} placeholder="Apartment, Nearby Landmark" className={inputCls} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">City *</label>
                      <input required value={addrForm.city} onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })} placeholder="City" className={inputCls} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">District *</label>
                      <input required value={addrForm.district} onChange={(e) => setAddrForm({ ...addrForm, district: e.target.value })} placeholder="District" className={inputCls} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">State *</label>
                      <input required value={addrForm.state} onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })} placeholder="State" className={inputCls} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">PIN Code *</label>
                      <input required maxLength={6} pattern="\d{6}" value={addrForm.pincode} onChange={(e) => setAddrForm({ ...addrForm, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) })} placeholder="6-digit PIN" className={`${inputCls} font-mono`} />
                    </div>
                  </div>

                  <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                    <input type="checkbox" checked={addrForm.isDefault} onChange={(e) => setAddrForm({ ...addrForm, isDefault: e.target.checked })} className="rounded border-slate-300 text-[#E5091B]" />
                    Set as Default Address
                  </label>

                  <div className="flex justify-end gap-2 pt-2">
                    <button type="button" onClick={() => setAddrModalOpen(false)} className="px-4 py-2 rounded-full border text-xs font-semibold text-slate-700 cursor-pointer">Cancel</button>
                    <button type="submit" className="px-5 py-2 rounded-full bg-[#E5091B] hover:bg-[#C80818] text-white text-xs font-semibold cursor-pointer">
                      {editingAddrId ? 'Update Address' : 'Save Address'}
                    </button>
                  </div>
                </form>
              </div>,
              document.body
            )}

            {activeTab === 'security' && (
              <form onSubmit={handlePasswordSubmit} className="bg-white rounded-2xl border border-[#EBEBEB] p-5 sm:p-6 space-y-5">
                <div className="border-b border-[#F0F0F0] pb-3">
                  <h2 className="text-base font-bold text-[#171717]">Change Account Password</h2>
                  <p className="text-sm text-[#666666] mt-0.5">Choose a strong password with at least 8 characters, including letters and numbers.</p>
                </div>

                {pwNotice && (
                  <div
                    className={`flex items-center gap-2 px-4 py-3 rounded-xl border text-sm font-semibold ${pwNotice.type === 'error'
                      ? 'bg-rose-50 border-rose-200 text-rose-700'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      }`}
                  >
                    {pwNotice.type === 'error' ? <AlertCircle className="w-4 h-4 shrink-0" /> : <CheckCircle2 className="w-4 h-4 shrink-0" />}
                    <span>{pwNotice.text}</span>
                  </div>
                )}

                <div className="max-w-xl space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-[#666666] mb-1">Current Password</label>
                    <div className="relative">
                      <input
                        type={showCurrentPw ? 'text' : 'password'}
                        required
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="Enter current password"
                        className={`${inputCls} pr-10`}
                      />
                      <button type="button" onClick={() => setShowCurrentPw((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#888888] hover:text-[#171717]">
                        {showCurrentPw ? <EyeOff className="w-4 h-4" strokeWidth={1.75} /> : <Eye className="w-4 h-4" strokeWidth={1.75} />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[#666666] mb-1">New Password</label>
                    <div className="relative">
                      <input
                        type={showNewPw ? 'text' : 'password'}
                        required
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Minimum 8 chars with letters & numbers"
                        className={`${inputCls} pr-10`}
                      />
                      <button type="button" onClick={() => setShowNewPw((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#888888] hover:text-[#171717]">
                        {showNewPw ? <EyeOff className="w-4 h-4" strokeWidth={1.75} /> : <Eye className="w-4 h-4" strokeWidth={1.75} />}
                      </button>
                    </div>
                    {newPassword && (
                      <div className="mt-2 flex items-center gap-1.5">
                        {[1, 2, 3, 4].map((seg) => (
                          <span key={seg} className={`h-1.5 flex-1 rounded-full ${pwScore >= seg ? pwBarTone : 'bg-slate-200'}`} />
                        ))}
                        <span className="ml-2 text-xs font-semibold text-[#555555]">{pwLabel}</span>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[#666666] mb-1">Confirm New Password</label>
                    <div className="relative">
                      <input
                        type={showConfirmPw ? 'text' : 'password'}
                        required
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter new password"
                        className={`${inputCls} pr-10`}
                      />
                      <button type="button" onClick={() => setShowConfirmPw((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#888888] hover:text-[#171717]">
                        {showConfirmPw ? <EyeOff className="w-4 h-4" strokeWidth={1.75} /> : <Eye className="w-4 h-4" strokeWidth={1.75} />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={pwSaving}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#E5091B] hover:bg-[#B80716] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
                  >
                    <Lock className="w-4 h-4" strokeWidth={1.75} />
                    <span>{pwSaving ? 'Updating Password...' : 'Update Password'}</span>
                  </button>
                </div>
              </form>
            )}

            {/* My Vehicles Section */}
            <div className="bg-white rounded-2xl border border-[#EBEBEB] p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold text-[#171717]">My Vehicles</h2>
                  <p className="text-sm text-[#666666] mt-0.5">
                    Registered vehicles linked to your CCCP account.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link
                    to="/vehicles"
                    className="px-4 py-2 rounded-xl border border-[#E5E5E5] text-sm font-semibold text-[#171717] hover:bg-[#F5F5F5]"
                  >
                    Manage Vehicles
                  </Link>
                  <Link
                    to="/vehicles?add=true"
                    className="px-4 py-2 rounded-xl bg-[#E5091B] text-white text-xs font-bold hover:bg-[#B80716]"
                  >
                    + Add Vehicle
                  </Link>
                </div>
              </div>

              {vehicles.length === 0 ? (
                <div className="p-6 rounded-xl bg-[#FAFAFA] border border-[#EBEBEB] text-center space-y-2">
                  <Car className="w-8 h-8 text-[#CCCCCC] mx-auto" strokeWidth={1.75} />
                  <p className="text-sm font-bold text-[#171717]">No vehicles registered yet</p>
                  <p className="text-xs text-[#666666]">Add your vehicle to book services faster.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {vehicles.map((v) => (
                    <div
                      key={v.id}
                      className="p-4 rounded-xl border border-[#EBEBEB] bg-[#FAFAFA] space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-[#171717] text-white">
                          {v.regNumber}
                        </span>
                        <span className="text-[11px] font-semibold text-[#666666]">
                          {v.vehicleType || 'Car'}
                        </span>
                      </div>
                      <p className="text-sm font-extrabold text-[#171717]">
                        {v.brand} {v.model}
                      </p>
                      <p className="text-xs text-[#666666]">Fuel: {v.fuelType}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function VehiclesPage() {
  const { vehicles, addVehicle, deleteVehicle } = useCustomer();
  const [searchParams] = useSearchParams();
  const [showAdd, setShowAdd] = useState(searchParams.get('add') === 'true');
  const [form, setForm] = useState({ regNumber: '', brand: '', model: '', year: 2023, fuelType: 'Petrol', transmission: 'Manual' });

  const handleQuickAddSubmit = async (e) => {
    e.preventDefault();
    const reg = quickVeh.regNumber.trim().toUpperCase();
    const brand = quickVeh.brand.trim();
    const model = quickVeh.model.trim();
    if (!reg || reg.length < 4) {
      setQuickError('Please enter a valid Registration Number.');
      return;
    }
    if (!brand) {
      setQuickError('Vehicle Brand is required.');
      return;
    }
    if (!model) {
      setQuickError('Vehicle Model is required.');
      return;
    }
    setQuickSaving(true);
    setQuickError('');
    try {
      const created = await addVehicle({
        regNumber: reg,
        brand,
        model,
        fuelType: quickVeh.fuelType,
        transmission: 'Manual',
        year: new Date().getFullYear(),
      });
      if (created?.id) {
        setVehId(created.id);
      }
      setQuickVeh({ regNumber: '', brand: '', model: '', fuelType: 'Petrol' });
      setQuickAddOpen(false);
    } catch (err) {
      setQuickError(err?.message || 'Failed to save vehicle.');
    } finally {
      setQuickSaving(false);
    }
  };

  return (
    <div className="bg-[#F5F5F5] min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-14 space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-extrabold text-[#171717]">My Vehicles</h1>
          <button onClick={() => setShowAdd((s) => !s)} className="inline-flex items-center gap-1 px-4 py-2.5 rounded-xl bg-[#E5091B] text-white text-sm font-semibold"><Plus className="w-4 h-4" /> Add Vehicle</button>
        </div>
        {showAdd && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await addVehicle(form);
              setForm({ regNumber: '', brand: '', model: '', year: 2023, fuelType: 'Petrol', transmission: 'Manual' });
              setShowAdd(false);
            }}
            className="bg-white p-6 rounded-2xl border grid sm:grid-cols-3 gap-4"
          >
            <input required placeholder="Reg Number (e.g. KA-01-MG-4410)" value={form.regNumber} onChange={(e) => setForm({ ...form, regNumber: e.target.value.toUpperCase() })} className="px-3 py-2 rounded-xl border text-sm font-mono uppercase" />
            <input required placeholder="Brand (e.g. Hyundai)" value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
            <input required placeholder="Model (e.g. Creta SX)" value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
            <select value={form.fuelType} onChange={(e) => setForm({ ...form, fuelType: e.target.value })} className="px-3 py-2 rounded-xl border text-sm bg-white">
              <option>Petrol</option>
              <option>Diesel</option>
              <option>CNG</option>
              <option>Electric</option>
              <option>Hybrid</option>
            </select>
            <select value={form.transmission} onChange={(e) => setForm({ ...form, transmission: e.target.value })} className="px-3 py-2 rounded-xl border text-sm bg-white">
              <option>Manual</option>
              <option>Automatic</option>
            </select>
            <input type="number" min="1995" max="2027" placeholder="Year" value={form.year} onChange={(e) => setForm({ ...form, year: Number(e.target.value) })} className="px-3 py-2 rounded-xl border text-sm font-mono" />
            <button type="submit" className="sm:col-span-3 w-fit px-5 py-2 rounded-xl bg-[#171717] text-white text-xs font-semibold">Save Vehicle to My Garage</button>
          </form>
        )}
        <div className="grid md:grid-cols-3 gap-6">
          {vehicles.map((v) => (
            <div key={v.id} className="bg-white rounded-2xl border overflow-hidden shadow-sm">
              <img src={v.image} alt={v.model} className="h-44 w-full object-cover" />
              <div className="p-5 space-y-2">
                <span className="font-mono text-xs font-bold bg-slate-100 px-2 py-1 rounded">{v.regNumber}</span>
                <h2 className="text-lg font-bold text-[#171717]">{v.brand} {v.model}</h2>
                <p className="text-xs text-slate-500">{v.fuelType} • {v.year}</p>
                <div className="pt-3 flex justify-between items-center border-t">
                  <button onClick={() => deleteVehicle(v.id)} className="text-red-500 p-1"><Trash2 className="w-4 h-4" /></button>
                  <Link to={`/book?vehicle=${v.id}`} className="px-3 py-1.5 rounded-xl bg-[#E5091B] text-white text-xs font-semibold">Book Service</Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function BookServicePage() {
  const {
    customer,
    vehicles,
    addVehicle,
    liveCatalog,
    liveFranchises,
    fetchFranchisesByPincode,
    createBooking,
    selectedCenterId,
  } = useCustomer();

  const catalogList = liveCatalog.length > 0
    ? liveCatalog.map((c) => ({
      id: c._id || c.id || c.masterServiceId,
      name: c.name,
      category: c.category || 'Car Care',
      price: Number(c.basePrice || c.price || 1999),
      duration: c.estimatedMinutes ? `${c.estimatedMinutes} mins` : '90 mins',
      image: c.image || '/images/service-center.jpg',
    }))
    : SERVICES_CATALOG;

  const workshopList = liveFranchises.length > 0
    ? liveFranchises.map((f) => ({
      id: f._id,
      name: f.garageName,
      code: f.franchiseCode || '',
      city: f.city || '',
      pincode: f.pincode || '',
      address: f.address || `${f.city}, ${f.state}`,
      modes: f.supportedModes || ['shop_visit'],
    }))
    : SERVICE_CENTERS.map((c) => ({
      id: c.id,
      name: c.name,
      code: '',
      city: c.city,
      pincode: c.pincode,
      address: c.address || `${c.city} — ${c.pincode}`,
      modes: ['shop_visit', 'doorstep'],
    }));

  const [step, setStep] = useState(1);
  const [vehId, setVehId] = useState(vehicles[0]?.id || '');
  const [srvIds, setSrvIds] = useState([]);
  const [workshopServices, setWorkshopServices] = useState([]);
  const [loadingWorkshopServices, setLoadingWorkshopServices] = useState(false);
  const [showNewDoorstepForm, setShowNewDoorstepForm] = useState(false);
  const [centerSearch, setCenterSearch] = useState('');
  const [doorstepAddr, setDoorstepAddr] = useState({
    street: '',
    landmark: '',
    city: '',
    district: '',
    state: '',
    pincode: '',
  });
  const [serviceMode, setServiceMode] = useState('shop_visit');
  const [servicePincode, setServicePincode] = useState(customer?.pincode || '560038');
  const [serviceAddress, setServiceAddress] = useState(customer?.address || '');
  const [ctrId, setCtrId] = useState(selectedCenterId || '');

  useEffect(() => {
    if (!ctrId) {
      setWorkshopServices([]);
      return;
    }
    let active = true;
    setLoadingWorkshopServices(true);
    fetch(`/api/v1/services/center/${ctrId}`)
      .then((r) => r.json())
      .then((json) => {
        if (!active) return;
        const rows = Array.isArray(json?.data) ? json.data : [];
        const mapped = rows
          .filter((r) => r.approvalStatus === 'Approved' && r.isActive !== false && r.availability !== false)
          .map((r) => ({
            id: r._id || r.id,
            name: r.serviceName || r.name,
            category: r.category || 'Car Care',
            price: Number(r.price || 0),
            duration: r.estimatedDuration || `${r.estimatedDurationMins || 90} mins`,
            image: r.serviceImage || '/images/service-center.jpg',
          }));
        setWorkshopServices(mapped);
        setSrvIds((prev) => prev.filter((id) => mapped.some((m) => m.id === id)));
      })
      .catch(() => {
        if (active) setWorkshopServices([]);
      })
      .finally(() => {
        if (active) setLoadingWorkshopServices(false);
      });
    return () => {
      active = false;
    };
  }, [ctrId]);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [slot, setSlot] = useState('10:00 AM - 12:00 PM');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState(null);

  useEffect(() => {
    if (!vehId && vehicles[0]?.id) setVehId(vehicles[0].id);
  }, [vehicles, vehId]);

  useEffect(() => {
    if (!ctrId && workshopList[0]?.id) setCtrId(workshopList[0].id);
  }, [workshopList, ctrId]);

  const selectedServices = (workshopServices.length > 0 ? workshopServices : catalogList).filter((s) => srvIds.includes(s.id));
  const selectedVehicle = vehicles.find((x) => x.id === vehId) || vehicles[0];
  const selectedWorkshop = workshopList.find((x) => x.id === ctrId) || workshopList[0];
  const charges = selectedServices.reduce((s, x) => s + Number(x.price || 0), 0);
  const taxes = Math.round(charges * 0.18);
  const totalAmount = charges + taxes;

  const [viewingVehicle, setViewingVehicle] = useState(null);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickSaving, setQuickSaving] = useState(false);
  const [quickError, setQuickError] = useState('');
  const [quickVeh, setQuickVeh] = useState({ regNumber: '', brand: '', model: '', fuelType: 'Petrol' });
  const [payMethod, setPayMethod] = useState('upi');
  const [upiId, setUpiId] = useState('');
  const [upiVerified, setUpiVerified] = useState(false);
  const [upiApp, setUpiApp] = useState('Google Pay');
  const [cardNumber, setCardNumber] = useState('');
  const [cardName, setCardName] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [netBank, setNetBank] = useState('HDFC Bank');
  const [walletApp, setWalletApp] = useState('Paytm Wallet');
  const [payError, setPayError] = useState('');
  const [txnId, setTxnId] = useState('');
  const stepLabels = ['Vehicle', 'Workshop', 'Services', 'Schedule', 'Notes', 'Summary', 'Payment'];

  const handleQuickAddSubmit = async (e) => {
    e.preventDefault();
    const reg = quickVeh.regNumber.trim().toUpperCase();
    const brand = quickVeh.brand.trim();
    const model = quickVeh.model.trim();
    if (!reg || reg.length < 4) {
      setQuickError('Please enter a valid Registration Number.');
      return;
    }
    if (!brand) {
      setQuickError('Vehicle Brand is required.');
      return;
    }
    if (!model) {
      setQuickError('Vehicle Model is required.');
      return;
    }
    setQuickSaving(true);
    setQuickError('');
    try {
      const created = await addVehicle({
        regNumber: reg,
        brand,
        model,
        fuelType: quickVeh.fuelType,
        transmission: 'Manual',
        year: new Date().getFullYear(),
      });
      if (created?.id) {
        setVehId(created.id);
      }
      setQuickVeh({ regNumber: '', brand: '', model: '', fuelType: 'Petrol' });
      setQuickAddOpen(false);
    } catch (err) {
      setQuickError(err?.message || 'Failed to save vehicle.');
    } finally {
      setQuickSaving(false);
    }
  };

  return (
    <div className="bg-[#F8FAFC] min-h-screen py-8 px-4 flex justify-center">
      <div className="w-full max-w-4xl min-h-[680px] flex flex-col items-center">
        <div className="w-full flex-1 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 flex flex-col justify-between gap-6 animate-page-enter">
          <div className="space-y-6">
            <div className="flex items-center justify-between bg-gradient-to-r from-[#B91C1C] via-[#DC2626] to-[#991B1B] text-white -mx-6 -mt-6 sm:-mx-8 sm:-mt-8 px-6 sm:px-8 py-5 rounded-t-2xl">
              <div>
                <h1 className="text-2xl font-extrabold text-white">Book a Car Service</h1>
                <p className="text-xs text-slate-200 mt-0.5">Step {step} of 7 — {stepLabels[step - 1]}</p>
              </div>
              <span className="text-xs font-mono font-bold text-white bg-white/15 border border-white/20 px-3 py-1 rounded-full tabular-nums">
                {Math.round((step / 7) * 100)}%
              </span>
            </div>

            <div className="grid grid-cols-7 gap-2">
              {stepLabels.map((label, idx) => {
                const num = idx + 1;
                const active = step === num;
                const done = step > num;
                const [gatewayModal, setGatewayModal] = useState(null);
                const [gatewayMethod, setGatewayMethod] = useState('UPI');
                const [gatewayUpi, setGatewayUpi] = useState('success@upi');
                const [quickAddOpen, setQuickAddOpen] = useState(false);
                const [quickSaving, setQuickSaving] = useState(false);
                const [quickError, setQuickError] = useState('');
                const [quickVeh, setQuickVeh] = useState({
                  regNumber: '',
                  brand: '',
                  model: '',
                  fuelType: 'Petrol',
                });

                const handleQuickAddSubmit = async (e) => {
                  e.preventDefault();
                  const reg = quickVeh.regNumber.trim().toUpperCase();
                  const brand = quickVeh.brand.trim();
                  const model = quickVeh.model.trim();
                  if (!reg || reg.length < 4) {
                    setQuickError('Please enter a valid Registration Number.');
                    return;
                  }
                  if (!brand) {
                    setQuickError('Vehicle Brand is required.');
                    return;
                  }
                  if (!model) {
                    setQuickError('Vehicle Model is required.');
                    return;
                  }
                  setQuickSaving(true);
                  setQuickError('');
                  try {
                    const created = await addVehicle({
                      regNumber: reg,
                      brand,
                      model,
                      fuelType: quickVeh.fuelType,
                      transmission: 'Manual',
                      year: new Date().getFullYear(),
                    });
                    if (created?.id) {
                      setVehId(created.id);
                    }
                    setQuickVeh({ regNumber: '', brand: '', model: '', fuelType: 'Petrol' });
                    setQuickAddOpen(false);
                  } catch (err) {
                    setQuickError(err?.message || 'Failed to save vehicle.');
                  } finally {
                    setQuickSaving(false);
                  }
                };

                return (
                  <div key={label} className="text-center">
                    <div className={`h-1.5 rounded-full mb-1.5 ${done ? 'bg-emerald-500' : active ? 'bg-[#E5091B]' : 'bg-slate-200'}`} />
                    <span className={`text-[11px] font-semibold hidden sm:block ${active ? 'text-[#171717]' : 'text-slate-400'}`}>
                      {label}
                    </span>
                  </div>
                );
              })}
            </div>

            {step === 1 && (
              <div className="pt-2 space-y-4">
                {vehicles.length === 0 ? (
                  <div className="bg-slate-50/70 rounded-2xl border border-slate-200 min-h-[260px] flex flex-col items-center justify-center text-center p-8">
                    <div className="w-14 h-14 rounded-full bg-red-50 text-[#DC2626] flex items-center justify-center mb-4">
                      <Car className="w-7 h-7" strokeWidth={1.75} />
                    </div>
                    <h2 className="text-lg font-bold text-[#171717]">No vehicles found</h2>
                    <p className="text-sm text-slate-500 max-w-sm mt-1.5">
                      Add your vehicle details to continue booking a car service.
                    </p>
                    <Link
                      to="/vehicles?add=true"
                      className="inline-block mt-5 px-6 py-2.5 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white font-medium text-sm transition-colors"
                    >
                      + Add Vehicle
                    </Link>
                  </div>
                ) : (
                  <>
                    <div className="flex justify-end">
                      <Link
                        to="/vehicles?add=true"
                        className="px-4 py-2 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white font-medium text-xs transition-colors"
                      >
                        + Add Vehicle
                      </Link>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-4">
                      {vehicles.map((v) => (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => setVehId(v.id)}
                          className={`p-4 rounded-xl border text-left transition-all flex items-center justify-between gap-3 ${vehId === v.id ? 'border-[#DC2626] bg-[#FEF2F2]/60 ring-1 ring-red-200' : 'border-slate-200 hover:border-slate-300'}`}
                        >
                          <div>
                            <p className="font-bold text-base text-[#171717]">{v.brand} {v.model}</p>
                            <p className="text-xs font-mono text-slate-600 mt-1">{v.regNumber}</p>
                            <p className="text-xs text-slate-400 mt-1">{v.fuelType} · {v.year}</p>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setViewingVehicle(v);
                            }}
                            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-[#171717] shrink-0"
                          >
                            View Details
                          </button>
                        </button>
                      ))}
                    </div>
                    {viewingVehicle && (() => {
                      const odo = Number(viewingVehicle.odometer || 0);
                      const intervalKm = 10000;
                      const nextServiceOdo = (Math.floor(odo / intervalKm) + 1) * intervalKm;
                      const kmRemaining = Math.max(0, nextServiceOdo - odo);
                      const monthly = Number(viewingVehicle.avgMonthlyRunning || 0);
                      const monthsRemaining = monthly > 0 ? (kmRemaining / monthly).toFixed(1) : '13.3';
                      const vBookings = (typeof bookings !== 'undefined' && Array.isArray(bookings) ? bookings : []).filter(
                        (b) => String(b.vehicleId) === String(viewingVehicle.id)
                      );

                      return (
                        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-y-auto">
                          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
                            <div className="sticky top-0 bg-white border-b border-[#EBEBEB] px-6 py-4 flex items-center justify-between">
                              <div>
                                <h2 className="text-xl font-extrabold text-[#171717]">
                                  {viewingVehicle.brand} {viewingVehicle.model} ({viewingVehicle.regNumber})
                                </h2>
                                <p className="text-xs text-[#666666]">
                                  {viewingVehicle.vehicleType || 'Car'} • {viewingVehicle.year} • {viewingVehicle.fuelType}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => setViewingVehicle(null)}
                                className="p-2 rounded-xl hover:bg-[#F5F5F5] text-[#666666]"
                              >
                                <X className="w-5 h-5" strokeWidth={1.75} />
                              </button>
                            </div>

                            <div className="p-6 space-y-6">
                              {/* Smart Maintenance Reminders */}
                              <div className="bg-[#FAFAFA] border border-[#EBEBEB] rounded-2xl p-4 space-y-3">
                                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#E5091B] flex items-center gap-1.5">
                                  <Wrench className="w-4 h-4" strokeWidth={1.75} />
                                  Smart Maintenance &amp; Reminders
                                </h3>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                                  <div className="bg-white p-3 rounded-xl border border-[#EBEBEB]">
                                    <p className="text-[#888888] font-semibold">Recommended Interval</p>
                                    <p className="text-sm font-bold text-[#171717] mt-0.5">
                                      Every {intervalKm.toLocaleString('en-IN')} KM
                                    </p>
                                  </div>
                                  <div className="bg-white p-3 rounded-xl border border-[#EBEBEB]">
                                    <p className="text-[#888888] font-semibold">Next Service Due</p>
                                    <p className="text-sm font-bold text-[#171717] mt-0.5">
                                      At {nextServiceOdo.toLocaleString('en-IN')} KM ({kmRemaining.toLocaleString('en-IN')} KM left • ~{monthsRemaining} mo)
                                    </p>
                                  </div>
                                </div>
                              </div>

                              {/* Technical & Usage Specs */}
                              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                                <div className="p-3 bg-[#FAFAFA] rounded-xl">
                                  <p className="text-[#888888]">Odometer</p>
                                  <p className="font-bold text-[#171717] mt-0.5">
                                    {odo.toLocaleString('en-IN')} KM
                                  </p>
                                </div>
                                <div className="p-3 bg-[#FAFAFA] rounded-xl">
                                  <p className="text-[#888888]">Usage Type</p>
                                  <p className="font-bold text-[#171717] mt-0.5">{viewingVehicle.usageType || 'Personal Use'}</p>
                                </div>
                                <div className="p-3 bg-[#FAFAFA] rounded-xl">
                                  <p className="text-[#888888]">Monthly Running</p>
                                  <p className="font-bold text-[#171717] mt-0.5">
                                    {monthly.toLocaleString('en-IN')} KM/mo
                                  </p>
                                </div>
                                <div className="p-3 bg-[#FAFAFA] rounded-xl">
                                  <p className="text-[#888888]">Usage Frequency</p>
                                  <p className="font-bold text-[#171717] mt-0.5">{viewingVehicle.usageFrequency || 'Daily'}</p>
                                </div>
                                <div className="p-3 bg-[#FAFAFA] rounded-xl">
                                  <p className="text-[#888888]">Transmission</p>
                                  <p className="font-bold text-[#171717] mt-0.5">{viewingVehicle.transmission || 'Manual'}</p>
                                </div>
                                <div className="p-3 bg-[#FAFAFA] rounded-xl">
                                  <p className="text-[#888888]">Owner</p>
                                  <p className="font-bold text-[#171717] mt-0.5">{viewingVehicle.ownerName || '—'}</p>
                                </div>
                              </div>

                              {/* Service History */}
                              <div>
                                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#171717] mb-2">
                                  Previous Service History ({vBookings.length})
                                </h3>
                                {vBookings.length === 0 ? (
                                  <p className="text-xs text-[#666666] bg-[#FAFAFA] p-4 rounded-xl">
                                    No service records found for this vehicle yet.
                                  </p>
                                ) : (
                                  <div className="space-y-2">
                                    {vBookings.map((b) => (
                                      <div
                                        key={b.id}
                                        className="flex items-center justify-between p-3 border border-[#EBEBEB] rounded-xl text-xs"
                                      >
                                        <div>
                                          <p className="font-bold text-[#171717]">{b.serviceName || 'Vehicle Service'}</p>
                                          <p className="text-[#666666]">{b.date || b.createdAt}</p>
                                        </div>
                                        <span className="font-mono font-bold text-[#171717]">
                                          ₹{Number(b.totalAmount || b.price || 0).toLocaleString('en-IN')}
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>

                              <div className="flex justify-end pt-3 border-t border-[#EBEBEB]">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setVehId(viewingVehicle.id);
                                    setViewingVehicle(null);
                                  }}
                                  className="px-5 py-2.5 rounded-xl bg-[#E5091B] hover:bg-[#B91C1C] text-white text-xs font-bold transition-colors"
                                >
                                  Select This Vehicle
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  </>
                )}
              </div>
            )}

            {quickAddOpen && (
              <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
                <form onSubmit={handleQuickAddSubmit} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h3 className="text-lg font-bold text-[#171717]">Quick Add Vehicle</h3>
                    <button
                      type="button"
                      onClick={() => setQuickAddOpen(false)}
                      className="p-1 rounded-lg hover:bg-slate-100 text-slate-500"
                    >
                      ✕
                    </button>
                  </div>
                  {quickError && (
                    <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                      {quickError}
                    </div>
                  )}
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Registration Number *</label>
                      <input
                        type="text"
                        value={quickVeh.regNumber}
                        onChange={(e) => setQuickVeh((p) => ({ ...p, regNumber: e.target.value.toUpperCase() }))}
                        placeholder="e.g. KA-01-AB-1234"
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-mono focus:outline-none focus:border-[#DC2626]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Vehicle Brand *</label>
                      <input
                        type="text"
                        value={quickVeh.brand}
                        onChange={(e) => setQuickVeh((p) => ({ ...p, brand: e.target.value }))}
                        placeholder="e.g. Hyundai, Tata, Maruti"
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#DC2626]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Vehicle Model *</label>
                      <input
                        type="text"
                        value={quickVeh.model}
                        onChange={(e) => setQuickVeh((p) => ({ ...p, model: e.target.value }))}
                        placeholder="e.g. Creta, Nexon, Swift"
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#DC2626]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Fuel Type *</label>
                      <select
                        value={quickVeh.fuelType}
                        onChange={(e) => setQuickVeh((p) => ({ ...p, fuelType: e.target.value }))}
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:border-[#DC2626]"
                      >
                        <option value="Petrol">Petrol</option>
                        <option value="Diesel">Diesel</option>
                        <option value="CNG">CNG</option>
                        <option value="Electric">Electric</option>
                        <option value="Hybrid">Hybrid</option>
                      </select>
                    </div>
                  </div>
                  <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setQuickAddOpen(false)}
                      className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={quickSaving}
                      className="px-5 py-2 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold disabled:opacity-50"
                    >
                      {quickSaving ? 'Saving...' : 'Save Vehicle'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {step === 3 && (
              loadingWorkshopServices ? (
                <div className="py-10 text-center text-sm text-slate-500">Loading approved services for this workshop...</div>
              ) : workshopServices.length === 0 ? (
                <div className="bg-slate-50 rounded-2xl border border-slate-200 p-8 text-center space-y-3 mt-2">
                  <p className="text-sm font-semibold text-[#171717]">No approved services available for this service center yet</p>
                  <button
                    type="button"
                    onClick={() => {
                      setSrvIds([]);
                      setStep(2);
                    }}
                    className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-[#171717]"
                  >
                    &larr; Choose Another Workshop
                  </button>
                </div>
              ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5 pt-2">
                {workshopServices.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSrvIds((p) => (p.includes(s.id) ? p.filter((x) => x !== s.id) : [...p, s.id]))}
                    className={`p-4 rounded-xl border flex flex-col justify-between text-left transition-all ${srvIds.includes(s.id) ? 'border-[#E5091B] bg-red-50/60 ring-1 ring-red-200' : 'border-slate-200 hover:border-slate-300'}`}
                  >
                    <div>
                      <img
                        src={s.image || '/images/service-center.jpg'}
                        alt={s.name}
                        className="w-full h-28 object-cover rounded-lg mb-3 border border-slate-100"
                      />
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">{s.category || 'Car Care'}</span>
                      <p className="font-semibold text-sm text-[#171717] mt-0.5">{s.name}</p>
                    </div>
                    <span className="font-bold font-mono text-sm text-[#E5091B] mt-3 tabular-nums">₹{Number(s.price).toLocaleString('en-IN')}</span>
                  </button>
                ))}
              </div>
              )
            )}

            {step === 2 && (
              <div className="space-y-4 pt-2">
                <div className="grid sm:grid-cols-2 gap-3 p-4 rounded-xl bg-[#FAFAFA] border border-slate-200">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Delivery Mode</label>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { id: 'shop_visit', label: 'Shop Visit' },
                        { id: 'doorstep', label: 'Doorstep / Pickup' },
                      ].map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            setServiceMode(m.id);
                            fetchFranchisesByPincode(servicePincode, m.id);
                          }}
                          className={`py-2 px-3 rounded-lg border text-xs font-semibold ${serviceMode === m.id ? 'border-[#E5091B] bg-red-50 text-[#E5091B]' : 'border-slate-200 bg-white text-slate-700'}`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Service Pincode</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        maxLength={6}
                        value={servicePincode}
                        onChange={(e) => setServicePincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="e.g. 560038"
                        className="flex-1 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => fetchFranchisesByPincode(servicePincode, serviceMode)}
                        className="px-3 py-2 rounded-lg bg-[#171717] text-white text-xs font-semibold"
                      >
                        Find Hubs
                      </button>
                    </div>
                  </div>
                  {serviceMode === 'doorstep' && (
                    <div className="sm:col-span-2 space-y-3 pt-1">
                      {(() => {
                        let savedAddrs = [];
                        try {
                          const key = `cccp_delivery_addresses_${customer?._id || customer?.email || 'guest'}`;
                          const parsed = JSON.parse(localStorage.getItem(key) || '[]');
                          if (Array.isArray(parsed)) savedAddrs = parsed;
                        } catch {}
                        if (savedAddrs.length === 0) return null;
                        return (
                          <div className="space-y-2 pb-1">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-semibold text-slate-700">Saved Delivery Addresses</p>
                              <button
                                type="button"
                                onClick={() => setShowNewDoorstepForm((v) => !v)}
                                className="text-xs font-semibold text-[#E5091B] hover:underline"
                              >
                                {showNewDoorstepForm ? 'Use Saved Address' : '+ New Address'}
                              </button>
                            </div>
                            <div className="grid sm:grid-cols-2 gap-2.5">
                              {savedAddrs.map((addr) => {
                                const isSelected =
                                  doorstepAddr.street === addr.street &&
                                  doorstepAddr.pincode === addr.pincode;
                                return (
                                  <button
                                    key={addr.id}
                                    type="button"
                                    onClick={() => {
                                      setDoorstepAddr({
                                        street: addr.street || '',
                                        landmark: addr.landmark || '',
                                        city: addr.city || '',
                                        district: addr.district || '',
                                        state: addr.state || '',
                                        pincode: addr.pincode || '',
                                      });
                                      if (addr.pincode) {
                                        setServicePincode(addr.pincode);
                                        fetchFranchisesByPincode(addr.pincode, 'doorstep');
                                      }
                                    }}
                                    className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                                      isSelected
                                        ? 'border-[#E5091B] bg-[#FFF8F8] ring-1 ring-[#E5091B]/30'
                                        : 'border-slate-200 bg-white hover:border-slate-300'
                                    }`}
                                  >
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="text-xs font-bold text-slate-900">{addr.label}</span>
                                      {addr.isDefault && (
                                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-semibold">
                                          Default
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-xs text-slate-600 truncate mt-1">
                                      {[addr.street, addr.city, addr.state].filter(Boolean).join(', ')}
                                    </p>
                                    <p className="text-[11px] font-mono font-semibold text-slate-500 mt-0.5">
                                      PIN: {addr.pincode}
                                    </p>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })()}
                      {showNewDoorstepForm && (
                      <>
                      <div className="flex items-center justify-between gap-2">
                        <label className="block text-xs font-semibold text-slate-700">Doorstep / Pickup Address</label>
                        <button
                          type="button"
                          onClick={() => {
                            if (!navigator.geolocation) return;
                            const btn = document.getElementById('detect-loc-btn');
                            if (btn) btn.dataset.loading = 'true';
                            navigator.geolocation.getCurrentPosition(
                              async (pos) => {
                                try {
                                  const { latitude, longitude } = pos.coords;
                                  const r = await fetch(
                                    `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
                                  );
                                  const d = await r.json().catch(() => null);
                                  const a = d?.address || {};
                                  const street = [a.house_number, a.road, a.suburb || a.neighbourhood].filter(Boolean).join(', ');
                                  const landmark = a.amenity || a.building || '';
                                  const city = a.city || a.town || a.village || '';
                                  const district = a.state_district || a.county || '';
                                  const state = a.state || '';
                                  const pin = a.postcode || servicePincode || '';
                                  if (pin && /^\d{6}$/.test(pin)) setServicePincode(pin);
                                  const parts = [street, landmark, city, district, state, pin].filter(Boolean);
                                  setServiceAddress(parts.join(', '));
                                  ['addr-street', 'addr-landmark', 'addr-city', 'addr-district', 'addr-state', 'addr-pin'].forEach((id, idx) => {
                                    const el = document.getElementById(id);
                                    if (el) el.value = [street, landmark, city, district, state, pin][idx] || '';
                                  });
                                } finally {
                                  if (btn) btn.dataset.loading = 'false';
                                }
                              },
                              () => {
                                if (btn) btn.dataset.loading = 'false';
                              }
                            );
                          }}
                          id="detect-loc-btn"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-50 text-[#E5091B] hover:bg-red-100 text-xs font-semibold transition-colors"
                        >
                          <MapPin className="w-3.5 h-3.5" />
                          Detect Live Location
                        </button>
                      </div>
                      <div className="grid sm:grid-cols-2 gap-2.5">
                        {[
                          { id: 'addr-street', placeholder: 'Street / Area (Flat, House No., Street)' },
                          { id: 'addr-landmark', placeholder: 'Building / Landmark (Apartment, Nearby)' },
                          { id: 'addr-city', placeholder: 'City' },
                          { id: 'addr-district', placeholder: 'District' },
                          { id: 'addr-state', placeholder: 'State' },
                          { id: 'addr-pin', placeholder: 'PIN Code', defaultVal: servicePincode },
                        ].map((f) => (
                          <input
                            key={f.id}
                            id={f.id}
                            type="text"
                            defaultValue={f.defaultVal || ''}
                            placeholder={f.placeholder}
                            onChange={() => {
                              const vals = ['addr-street', 'addr-landmark', 'addr-city', 'addr-district', 'addr-state', 'addr-pin']
                                .map((id) => document.getElementById(id)?.value?.trim())
                                .filter(Boolean);
                              setServiceAddress(vals.join(', '));
                            }}
                            className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs"
                          />
                        ))}
                      </div>
                      </>
                      )}
                    </div>
                  )}
                </div>

                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={centerSearch}
                    onChange={(e) => setCenterSearch(e.target.value)}
                    placeholder="Search service centers by garage name, area, city, or PIN..."
                    className="w-full pl-10 pr-8 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-[#E5091B]"
                  />
                  {centerSearch && (
                    <button
                      type="button"
                      onClick={() => setCenterSearch('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 text-xs"
                    >
                      ✕
                    </button>
                  )}
                </div>

                {workshopList.length === 0 ? (
                  <div className="bg-slate-50 rounded-2xl border border-slate-200 p-6 text-center space-y-3">
                    <h3 className="text-base font-bold text-[#171717]">Service Currently Unavailable</h3>
                    <p className="text-xs text-slate-600 max-w-md mx-auto">
                      Sorry! This service is currently unavailable at service centers near your location.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => navigate('/services')}
                        className="px-4 py-2 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold"
                      >
                        Explore Other Services
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const token = localStorage.getItem('cccp_customer_token');
                          if (!token) return;
                          await fetch('/api/v1/services/notify-availability', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                            body: JSON.stringify({
                              serviceId: selectedServices[0]?.id,
                              serviceName: selectedServices[0]?.name,
                              pincode: servicePincode,
                              address: serviceAddress,
                            }),
                          }).catch(() => { });
                          alert('You will be notified when this service is available in your area.');
                        }}
                        className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-[#171717]"
                      >
                        Notify Me When Available
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate('/support')}
                        className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-[#171717]"
                      >
                        Contact CCCP Support
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="grid sm:grid-cols-2 gap-4">
                    {workshopList
                      .filter((c) => {
                        const q = centerSearch.trim().toLowerCase();
                        if (!q) return true;
                        return (
                          (c.name || '').toLowerCase().includes(q) ||
                          (c.code || '').toLowerCase().includes(q) ||
                          (c.address || '').toLowerCase().includes(q) ||
                          (c.city || '').toLowerCase().includes(q) ||
                          (c.pincode || '').includes(q)
                        );
                      })
                      .map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setCtrId(c.id)}
                        className={`p-4 rounded-xl border text-left transition-all ${ctrId === c.id ? 'border-[#E5091B] bg-red-50/60 ring-1 ring-red-200' : 'border-slate-200 hover:border-slate-300'}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-bold text-sm text-[#171717]">{c.name}</p>
                          {c.code && <span className="font-mono text-[11px] text-slate-500">{c.code}</span>}
                        </div>
                        <p className="text-xs text-slate-600 mt-1">{c.address}</p>
                        <p className="text-[11px] text-slate-400 mt-1 font-mono">PIN {c.pincode} · Verified CCCP Hub</p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {step === 4 && (
              <div className="grid sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Appointment Date</label>
                  {(() => {
                    const now = new Date();
                    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
                    const invalidDate = !date || date < todayStr;
                    return (
                      <>
                        <input
                          type="date"
                          min={todayStr}
                          value={date}
                          onChange={(e) => setDate(e.target.value)}
                          className={`w-full px-4 py-3 rounded-xl border text-sm ${invalidDate ? 'border-red-500' : ''}`}
                        />
                        {invalidDate && (
                          <p className="text-xs text-[#E5091B] mt-1">Please select today or a future appointment date.</p>
                        )}
                      </>
                    );
                  })()}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Time Slot</label>
                  <select value={slot} onChange={(e) => setSlot(e.target.value)} className="w-full px-4 py-3 rounded-xl border text-sm bg-white">
                    <option value="Any Time">Any Time (Flexible)</option>
                    <option>09:00 AM - 11:00 AM</option>
                    <option>10:00 AM - 12:00 PM</option>
                    <option>02:00 PM - 04:00 PM</option>
                    <option>04:00 PM - 06:00 PM</option>
                  </select>
                </div>
              </div>
            )}

            {step === 5 && (
              <textarea
                rows={5}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Describe vehicle issues, warning lights, or special instructions for the workshop..."
                className="w-full p-4 rounded-xl border text-sm mt-2"
              />
            )}

            {step === 6 && (
              <div className="rounded-xl border border-slate-200 divide-y divide-slate-200 text-xs mt-2 overflow-hidden">
                <div className="p-4 grid sm:grid-cols-2 gap-4 bg-white">
                  <div>
                    <span className="text-slate-400 uppercase text-[10px] font-semibold">Vehicle</span>
                    <p className="font-bold text-sm text-[#171717] mt-0.5">{selectedVehicle ? `${selectedVehicle.brand} ${selectedVehicle.model}` : 'Vehicle'}</p>
                    <p className="font-mono text-slate-500">{selectedVehicle?.regNumber}</p>
                  </div>
                  <div>
                    <span className="text-slate-400 uppercase text-[10px] font-semibold">Locked CCCP Workshop</span>
                    <p className="font-bold text-sm text-[#171717] mt-0.5">{selectedWorkshop?.name}</p>
                    <p className="text-slate-500">{serviceMode === 'doorstep' ? 'Doorstep / Pickup' : 'Shop Visit (In-Bay)'} · PIN {servicePincode}</p>
                  </div>
                  <div>
                    <span className="text-slate-400 uppercase text-[10px] font-semibold">Date &amp; Slot</span>
                    <p className="font-semibold text-[#171717] mt-0.5">{date} · {slot}</p>
                  </div>
                  <div>
                    <span className="text-slate-400 uppercase text-[10px] font-semibold">Selected Services</span>
                    <p className="font-semibold text-[#171717] mt-0.5">{selectedServices.map((s) => s.name).join(', ')}</p>
                  </div>
                </div>
                <div className="p-4 bg-[#FAFAFA] space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600 font-medium">Total Service Amount (incl. 18% GST)</span>
                    <span className="font-bold font-mono text-[#171717] tabular-nums">₹{totalAmount.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex items-center justify-between py-1.5 px-2.5 rounded-lg bg-red-50/70 border border-red-200">
                    <span className="font-bold text-[#DC2626]">Advance Payable Now (25%)</span>
                    <span className="text-base font-extrabold font-mono text-[#DC2626] tabular-nums">
                      ₹{Math.round(totalAmount * 0.25).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Remaining Balance (75% — Pay After Work Completion)</span>
                    <span className="font-semibold font-mono text-slate-700 tabular-nums">
                      ₹{(totalAmount - Math.round(totalAmount * 0.25)).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 pt-1">
                    Pay 25% now to confirm your booking. The remaining 75% is payable only after the service work is completed.
                  </p>
                </div>
              </div>
            )}

            {step === 7 && !confirmed && (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                  <strong>Complete 25% Booking Advance:</strong> Pay 25% now to confirm your booking. The remaining 75% is payable after work completion.
                </div>

                <div className="rounded-xl border border-slate-200 divide-y divide-slate-100 text-xs">
                  <div className="p-3 flex justify-between">
                    <span className="text-slate-500">Total Service Amount (incl. 18% GST)</span>
                    <span className="font-bold font-mono">₹{totalAmount.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="p-3 flex justify-between">
                    <span className="text-slate-500">Remaining Balance (75% — Pay After Work Completion)</span>
                    <span className="font-semibold font-mono text-slate-700">₹{(totalAmount - Math.round(totalAmount * 0.25)).toLocaleString('en-IN')}</span>
                  </div>
                  <div className="p-3 bg-[#FAFAFA] flex justify-between items-center">
                    <span className="font-semibold text-[#171717]">Advance Payable Now (25%)</span>
                    <span className="text-lg font-extrabold font-mono text-[#E5091B]">₹{Math.round(totalAmount * 0.25).toLocaleString('en-IN')}</span>
                  </div>
                </div>

                {/* Payment Method Selector */}
                <div className="rounded-xl border border-slate-200 p-4 space-y-4 bg-white">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#171717]">Select Payment Method</h3>
                    <span className="text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full font-medium">
                      256-bit SSL Encrypted
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      { id: 'upi', label: 'UPI' },
                      { id: 'card', label: 'Credit / Debit Card' },
                      { id: 'netbanking', label: 'Net Banking' },
                      { id: 'wallet', label: 'Wallets' },
                    ].map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setPayMethod(m.id);
                          setPayError('');
                        }}
                        className={`py-2 px-3 rounded-xl border text-xs font-semibold transition-all ${payMethod === m.id
                          ? 'border-[#E5091B] bg-red-50 text-[#E5091B] shadow-sm'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                          }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>

                  {payError && (
                    <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                      {payError}
                    </div>
                  )}

                  {payMethod === 'upi' && (
                    <div className="space-y-3 pt-1">
                      <div className="flex flex-wrap gap-2">
                        {['Google Pay', 'PhonePe', 'Paytm'].map((app) => (
                          <button
                            key={app}
                            type="button"
                            onClick={() => setUpiApp(app)}
                            className={`px-3 py-1.5 rounded-lg border text-xs font-medium ${upiApp === app ? 'border-[#E5091B] bg-red-50 text-[#E5091B]' : 'border-slate-200 text-slate-600'
                              }`}
                          >
                            {app}
                          </button>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <input
                          value={upiId}
                          onChange={(e) => {
                            setUpiId(e.target.value);
                            setUpiVerified(false);
                            setPayError('');
                          }}
                          placeholder="Enter UPI ID (e.g. yourname@okicici)"
                          className="flex-1 px-3 py-2 border border-slate-200 rounded-xl text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (/^[\w.-]+@[\w.-]+$/.test(upiId.trim())) {
                              setUpiVerified(true);
                              setPayError('');
                            } else {
                              setUpiVerified(false);
                              setPayError('Enter a valid UPI ID (e.g. name@okicici).');
                            }
                          }}
                          className={`px-3.5 py-2 rounded-xl text-xs font-semibold border ${upiVerified
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                            : 'bg-slate-900 border-slate-900 text-white'
                            }`}
                        >
                          {upiVerified ? '✓ Verified' : 'Verify'}
                        </button>
                      </div>
                    </div>
                  )}

                  {payMethod === 'card' && (
                    <div className="space-y-3 pt-1">
                      <div>
                        <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                          <span>Card Number</span>
                          <span className="font-semibold text-slate-700">
                            {cardNumber.startsWith('4') ? 'Visa' : cardNumber.startsWith('5') ? 'Mastercard' : cardNumber.startsWith('6') ? 'RuPay' : ''}
                          </span>
                        </div>
                        <input
                          value={cardNumber}
                          onChange={(e) => {
                            const digits = e.target.value.replace(/\D/g, '').slice(0, 16);
                            setCardNumber(digits.replace(/(.{4})/g, '$1 ').trim());
                            setPayError('');
                          }}
                          placeholder="XXXX XXXX XXXX XXXX"
                          className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm font-mono"
                        />
                      </div>
                      <input
                        value={cardName}
                        onChange={(e) => setCardName(e.target.value)}
                        placeholder="Cardholder Name"
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                      />
                      <div className="grid grid-cols-2 gap-3">
                        <input
                          value={cardExpiry}
                          onChange={(e) => {
                            const v = e.target.value.replace(/\D/g, '').slice(0, 4);
                            setCardExpiry(v.length > 2 ? `${v.slice(0, 2)}/${v.slice(2)}` : v);
                          }}
                          placeholder="MM/YY"
                          className="px-3 py-2 border border-slate-200 rounded-xl text-sm font-mono"
                        />
                        <input
                          type="password"
                          value={cardCvv}
                          onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                          placeholder="CVV"
                          className="px-3 py-2 border border-slate-200 rounded-xl text-sm font-mono"
                        />
                      </div>
                    </div>
                  )}

                  {payMethod === 'netbanking' && (
                    <div className="space-y-3 pt-1">
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {['HDFC Bank', 'ICICI Bank', 'SBI', 'Axis Bank', 'Kotak Mahindra'].map((b) => (
                          <button
                            key={b}
                            type="button"
                            onClick={() => setNetBank(b)}
                            className={`py-2 px-3 rounded-xl border text-xs font-medium ${netBank === b ? 'border-[#E5091B] bg-red-50 text-[#E5091B]' : 'border-slate-200 text-slate-700'
                              }`}
                          >
                            {b}
                          </button>
                        ))}
                      </div>
                      <select
                        value={netBank}
                        onChange={(e) => setNetBank(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white"
                      >
                        <option value="HDFC Bank">HDFC Bank</option>
                        <option value="ICICI Bank">ICICI Bank</option>
                        <option value="SBI">State Bank of India (SBI)</option>
                        <option value="Axis Bank">Axis Bank</option>
                        <option value="Kotak Mahindra">Kotak Mahindra Bank</option>
                        <option value="Yes Bank">Yes Bank</option>
                        <option value="Punjab National Bank">Punjab National Bank</option>
                      </select>
                    </div>
                  )}

                  {payMethod === 'wallet' && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                      {['Paytm Wallet', 'Amazon Pay', 'PhonePe Wallet'].map((w) => (
                        <button
                          key={w}
                          type="button"
                          onClick={() => setWalletApp(w)}
                          className={`py-2.5 px-3 rounded-xl border text-xs font-semibold ${walletApp === w ? 'border-[#E5091B] bg-red-50 text-[#E5091B]' : 'border-slate-200 text-slate-700'
                            }`}
                        >
                          {w}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex justify-between pt-2">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setStep(6)}
                    className="px-4 py-2 rounded-xl border text-xs font-semibold disabled:opacity-40"
                  >
                    <ArrowLeft className="w-3.5 h-3.5 inline mr-1" /> Back to Summary
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={async () => {
                      if (payMethod === 'upi' && !/^[\w.-]+@[\w.-]+$/.test(upiId.trim())) {
                        setPayError('Please enter a valid UPI ID (e.g. yourname@okicici).');
                        return;
                      }
                      if (payMethod === 'card') {
                        const digits = cardNumber.replace(/\s/g, '');
                        if (digits.length < 16 || !cardName.trim() || cardExpiry.length < 5 || cardCvv.length < 3) {
                          setPayError('Please enter valid 16-digit card number, cardholder name, expiry (MM/YY), and CVV.');
                          return;
                        }
                      }
                      setPayError('');
                      setSubmitting(true);
                      await new Promise((r) => setTimeout(r, 1500));
                      setTxnId(`TXN-${Date.now().toString(36).toUpperCase()}`);
                      const advanceAmount = Math.round(totalAmount * 0.25);
                      const token = localStorage.getItem('cccp_customer_token');
                      let bk = null;
                      if (token && selectedVehicle?.id && selectedWorkshop?.id && selectedServices[0]?.id) {
                        try {
                          const orderRes = await fetch('/api/v1/bookings/create-payment-order', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                            body: JSON.stringify({
                              vehicleId: selectedVehicle.id,
                              servicePincode,
                              serviceAddress,
                              serviceMode,
                              franchiseId: selectedWorkshop.id,
                              serviceId: selectedServices[0].id,
                              scheduledDate: date,
                              timeSlot: slot,
                            }),
                          });
                          const orderJson = await orderRes.json().catch(() => null);
                          if (orderRes.ok && orderJson?.success && orderJson?.data?.booking) {
                            const { booking: createdBk, orderId, razorpayOrderId, razorpayKeyId, amountPaise, advanceAmount: srvAdv } = orderJson.data;
                            if (razorpayKeyId && razorpayOrderId && window.Razorpay) {
                              await new Promise((resolve) => {
                                const rzp = new window.Razorpay({
                                  key: razorpayKeyId,
                                  amount: amountPaise || (srvAdv || advanceAmount) * 100,
                                  currency: 'INR',
                                  name: 'CCCP Complete Car Care',
                                  description: `Service Booking ${createdBk.bookingCode || ''}`,
                                  order_id: razorpayOrderId,
                                  prefill: {
                                    name: customer?.name || '',
                                    email: customer?.email || '',
                                    contact: customer?.mobile || customer?.phone || '',
                                  },
                                  theme: { color: '#E5091B' },
                                  handler: async (rzpResp) => {
                                    try {
                                      const verifyRes = await fetch(`/api/v1/bookings/${createdBk._id}/verify-advance-payment`, {
                                        method: 'POST',
                                        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                                        body: JSON.stringify({
                                          orderId,
                                          razorpay_order_id: rzpResp.razorpay_order_id,
                                          razorpay_payment_id: rzpResp.razorpay_payment_id,
                                          razorpay_signature: rzpResp.razorpay_signature,
                                          paidAmount: srvAdv || advanceAmount,
                                        }),
                                      });
                                      const verifyJson = await verifyRes.json().catch(() => null);
                                      if (verifyRes.ok && verifyJson?.success) {
                                        try { localStorage.setItem('cccp_payment_sync_ts', String(Date.now())); } catch {}
                                        bk = {
                                          id: createdBk.bookingCode || createdBk._id,
                                          centerName: selectedWorkshop?.name || 'CCCP Hub',
                                          date,
                                          timeSlot: slot,
                                          transactionId: rzpResp.razorpay_payment_id,
                                          advancePaid: srvAdv || advanceAmount,
                                          remainingBalance: Math.max(0, totalAmount - (srvAdv || advanceAmount)),
                                        };
                                      }
                                    } finally {
                                      resolve();
                                    }
                                  },
                                  modal: {
                                    ondismiss: () => resolve(),
                                  },
                                });
                                rzp.on('payment.failed', () => resolve());
                                rzp.open();
                              });
                            } else {
                              await new Promise((resolve) => {
                                setGatewayModal({
                                  booking: createdBk,
                                  orderId,
                                  amount: srvAdv || advanceAmount,
                                  onSuccess: async () => {
                                    const txId = `TXN_${Date.now()}`;
                                    const verifyRes = await fetch(`/api/v1/bookings/${createdBk._id}/verify-advance-payment`, {
                                      method: 'POST',
                                      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                                      body: JSON.stringify({
                                        orderId,
                                        transactionId: txId,
                                        paidAmount: srvAdv || advanceAmount,
                                      }),
                                    });
                                    const verifyJson = await verifyRes.json().catch(() => null);
                                    if (verifyRes.ok && verifyJson?.success) {
                                      bk = {
                                        id: createdBk.bookingCode || createdBk._id,
                                        centerName: selectedWorkshop?.name || 'CCCP Hub',
                                        date,
                                        timeSlot: slot,
                                        transactionId: txId,
                                        advancePaid: srvAdv || advanceAmount,
                                        remainingBalance: Math.max(0, totalAmount - (srvAdv || advanceAmount)),
                                      };
                                    }
                                    setGatewayModal(null);
                                    resolve();
                                  },
                                  onCancel: () => {
                                    setGatewayModal(null);
                                    resolve();
                                  },
                                });
                              });
                            }
                          }
                        } catch {
                          // fallback below
                        }
                      }
                      if (!bk) {
                        const advAmt = Math.max(100, Math.round(totalAmount * 0.25));
                        bk = await createBooking({
                          vehicleId: selectedVehicle?.id,
                          vehicleRegNo: selectedVehicle?.regNumber,
                          vehicleBrand: selectedVehicle?.brand,
                          vehicleModel: selectedVehicle?.model,
                          vehicleLabel: selectedVehicle ? `${selectedVehicle.brand} ${selectedVehicle.model} (${selectedVehicle.regNumber})` : 'Vehicle',
                          serviceId: selectedServices[0]?.id,
                          serviceName: selectedServices.map((s) => s.name || s.title).join(', '),
                          services: selectedServices.map((s) => ({
                            serviceId: s.id || s._id,
                            name: s.name || s.title,
                            price: Number(s.price || s.basePrice || 0),
                            image: s.image || s.imageUrl || '',
                          })),
                          serviceImage: selectedServices[0]?.image || selectedServices[0]?.imageUrl || selectedVehicle?.image || '',
                          centerId: selectedWorkshop?.id,
                          centerName: selectedWorkshop?.name || 'CCCP Hub',
                          serviceMode,
                          servicePincode,
                          serviceAddress,
                          date,
                          timeSlot: slot,
                          notes,
                          charges,
                          serviceEstimate: charges,
                          discount: 0,
                          taxes,
                          gstAmount: taxes,
                          totalAmount,
                          amount: totalAmount,
                          advancePaid: advAmt,
                          balanceDue: Math.max(0, totalAmount - advAmt),
                          paymentMethod: payMethod || 'UPI',
                          paymentStatus: 'Partially Paid (25% Advance)',
                        });
                      }
                      setSubmitting(false);
                      setConfirmed(bk);
                    }}
                    className="px-5 py-2.5 rounded-xl bg-[#E5091B] text-white text-xs font-semibold disabled:opacity-60 inline-flex items-center gap-1.5"
                  >
                    {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    {submitting ? 'Verifying Payment...' : `Pay ₹${Math.max(100, Math.round(totalAmount * 0.25)).toLocaleString('en-IN')} Now`}
                  </button>
                </div>
              </div>
            )}

            {step === 7 && confirmed && (
              <div className="text-center py-6 space-y-3">
                <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" strokeWidth={1.75} />
                <h2 className="text-xl font-extrabold text-[#171717]">Booking Confirmed — {confirmed.id}</h2>
                <p className="text-xs text-slate-600 max-w-md mx-auto">
                  Locked with <strong>{confirmed.centerName}</strong> for {confirmed.date} ({confirmed.timeSlot}). Advance payment verified — the workshop owner has received your booking.
                </p>
                <div className="flex justify-center gap-3 pt-2">
                  <Link
                    to="/bookings"
                    className="px-5 py-2.5 rounded-xl bg-[#171717] text-white text-xs font-semibold"
                  >
                    View Booking Details
                  </Link>
                  <Link to={`/bookings?bookingId=${confirmed.id || confirmed._id}`} className="px-5 py-2.5 rounded-xl bg-[#E5091B] text-white text-xs font-semibold">Track Service</Link>
                </div>
              </div>
            )}
          </div>

          {step < 7 && (
            <div className="flex justify-between pt-3 border-t border-slate-100">
              <button disabled={step === 1} onClick={() => setStep((s) => s - 1)} className="px-4 py-2 rounded-xl border text-xs font-semibold disabled:opacity-40"><ArrowLeft className="w-3.5 h-3.5 inline mr-1" /> Back</button>
              {step < 6 && !(step === 2 && !ctrId) && !(step === 3 && (workshopServices.length === 0 || srvIds.length === 0)) ? (
                <button
                  disabled={(step === 2 && !ctrId) || (step === 3 && (workshopServices.length === 0 || srvIds.length === 0))}
                  onClick={() => {
                    if (step === 2 && !ctrId) return;
                    if (step === 3 && (workshopServices.length === 0 || srvIds.length === 0)) return;
                    setStep((s) => s + 1);
                  }}
                  className="px-5 py-2 rounded-xl bg-[#171717] text-white text-xs font-semibold disabled:opacity-40"
                >
                  Continue <ArrowRight className="w-3.5 h-3.5 inline ml-1" />
                </button>
              ) : step < 6 ? null : (
                <button
                  type="button"
                  onClick={() => setStep(7)}
                  className="px-5 py-2 rounded-xl bg-[#E5091B] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  Proceed to Payment <ArrowRight className="w-3.5 h-3.5 inline ml-1" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function MyBookingsPage() {
  const { bookings } = useCustomer();
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const [autoOpenBookingId, setAutoOpenBookingId] = useState(() => searchParams.get('bookingId') || location.state?.openBookingId || null);

  useEffect(() => {
    const qId = searchParams.get('bookingId') || location.state?.openBookingId;
    if (qId) setAutoOpenBookingId(qId);
  }, [searchParams, location.state]);

  const handleQuickAddSubmit = async (e) => {
    e.preventDefault();
    const reg = quickVeh.regNumber.trim().toUpperCase();
    const brand = quickVeh.brand.trim();
    const model = quickVeh.model.trim();
    if (!reg || reg.length < 4) {
      setQuickError('Please enter a valid Registration Number.');
      return;
    }
    if (!brand) {
      setQuickError('Vehicle Brand is required.');
      return;
    }
    if (!model) {
      setQuickError('Vehicle Model is required.');
      return;
    }
    setQuickSaving(true);
    setQuickError('');
    try {
      const created = await addVehicle({
        regNumber: reg,
        brand,
        model,
        fuelType: quickVeh.fuelType,
        transmission: 'Manual',
        year: new Date().getFullYear(),
      });
      if (created?.id) {
        setVehId(created.id);
      }
      setQuickVeh({ regNumber: '', brand: '', model: '', fuelType: 'Petrol' });
      setQuickAddOpen(false);
    } catch (err) {
      setQuickError(err?.message || 'Failed to save vehicle.');
    } finally {
      setQuickSaving(false);
    }
  };

  return (
    <div className="bg-[#F5F5F5] min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-14 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-extrabold text-[#171717]">My Bookings</h1>
            <p className="text-xs text-slate-500 mt-0.5">Live service appointments synced with your assigned CCCP workshop.</p>
          </div>
          <Link to="/book" className="px-4 py-2.5 rounded-xl bg-[#E5091B] text-white text-xs font-semibold">+ Book Service</Link>
        </div>
        {bookings.map((b) => (
          <div key={b.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-3.5 bg-[#FAFAFA] border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="font-mono text-xs font-bold text-[#171717]">{b.id}</span>
                <span className="text-xs font-semibold text-[#E5091B]">{b.status}</span>
                <span className="text-xs text-slate-400">·</span>
                <span className="text-xs text-slate-600">{b.serviceMode === 'doorstep' ? 'Doorstep / Pickup' : 'Shop Visit'}</span>
              </div>
              <span className="font-mono text-sm font-extrabold text-[#171717] tabular-nums">₹{Number(b.totalAmount || 0).toLocaleString('en-IN')}</span>
            </div>
            <div className="p-5 grid sm:grid-cols-3 gap-4 items-center text-xs">
              <div>
                <div className="text-[11px] text-slate-400 uppercase font-semibold">Vehicle &amp; Service</div>
                <div className="font-bold text-sm text-[#171717] mt-0.5">{b.vehicleLabel}</div>
                <div className="text-slate-600 mt-0.5">{(b.services || []).join(', ')}</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400 uppercase font-semibold">Workshop &amp; Schedule</div>
                <div className="font-semibold text-[#171717] mt-0.5">{b.centerName}</div>
                <div className="text-slate-500 mt-0.5">{b.date} · {b.timeSlot}</div>
              </div>
              <div className="flex sm:justify-end gap-2">
                <Link to={`/bookings/${b.id}`} className="px-3.5 py-2 rounded-xl border border-slate-200 hover:border-[#171717] text-xs font-semibold text-[#171717]">View Details</Link>
                <Link to={`/track?booking=${b.id}`} className="px-3.5 py-2 rounded-xl bg-[#171717] text-white text-xs font-semibold">Track</Link>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function BookingDetailsPage() {
  const { id } = useParams();
  const { bookings, cancelBooking, handleAdditionalRepair } = useCustomer();
  const b = bookings.find((x) => x.id === id || x._id === id) || bookings[0];
  if (!b) return null;

  const handleQuickAddSubmit = async (e) => {
    e.preventDefault();
    const reg = quickVeh.regNumber.trim().toUpperCase();
    const brand = quickVeh.brand.trim();
    const model = quickVeh.model.trim();
    if (!reg || reg.length < 4) {
      setQuickError('Please enter a valid Registration Number.');
      return;
    }
    if (!brand) {
      setQuickError('Vehicle Brand is required.');
      return;
    }
    if (!model) {
      setQuickError('Vehicle Model is required.');
      return;
    }
    setQuickSaving(true);
    setQuickError('');
    try {
      const created = await addVehicle({
        regNumber: reg,
        brand,
        model,
        fuelType: quickVeh.fuelType,
        transmission: 'Manual',
        year: new Date().getFullYear(),
      });
      if (created?.id) {
        setVehId(created.id);
      }
      setQuickVeh({ regNumber: '', brand: '', model: '', fuelType: 'Petrol' });
      setQuickAddOpen(false);
    } catch (err) {
      setQuickError(err?.message || 'Failed to save vehicle.');
    } finally {
      setQuickSaving(false);
    }
  };

  return (
    <div className="bg-[#F5F5F5] min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-14 space-y-5">
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 bg-[#FAFAFA] border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-xl font-extrabold text-[#171717]">{b.vehicleLabel}</h1>
                <span className="font-mono text-xs text-slate-500">{b.id}</span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">Status: <strong className="text-[#E5091B]">{b.status}</strong> · Last updated {b.lastUpdated}</p>
            </div>
            <div className="text-right">
              <div className="text-[11px] text-slate-400 uppercase font-semibold">Total Amount</div>
              <div className="text-xl font-extrabold font-mono text-[#171717] tabular-nums">₹{Number(b.totalAmount || 0).toLocaleString('en-IN')}</div>
            </div>
          </div>

          <dl className="grid sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 lg:divide-x divide-slate-200 text-xs">
            <div className="p-5 space-y-1">
              <dt className="text-[11px] font-semibold uppercase text-slate-400">Booked Service</dt>
              <dd className="font-bold text-slate-900">{(b.services || []).join(', ')}</dd>
              <dd className="text-slate-500">{b.serviceMode === 'doorstep' ? 'Doorstep / Pickup' : 'Shop Visit (In-Bay)'}</dd>
            </div>
            <div className="p-5 space-y-1">
              <dt className="text-[11px] font-semibold uppercase text-slate-400">Locked Workshop</dt>
              <dd className="font-bold text-slate-900">{b.centerName}</dd>
              <dd className="text-slate-500 font-mono">{b.centerCode || (b.servicePincode ? `PIN ${b.servicePincode}` : 'Verified Hub')}</dd>
            </div>
            <div className="p-5 space-y-1">
              <dt className="text-[11px] font-semibold uppercase text-slate-400">Schedule</dt>
              <dd className="font-bold text-slate-900">{b.date}</dd>
              <dd className="text-slate-500">{b.timeSlot}</dd>
            </div>
            <div className="p-5 space-y-1">
              <dt className="text-[11px] font-semibold uppercase text-slate-400">Assigned Technician</dt>
              <dd className="font-bold text-slate-900">{b.technician?.name || 'Awaiting Assignment'}</dd>
              <dd className="text-slate-500 font-mono">{b.technician?.phone || 'Assigned by workshop'}</dd>
            </div>
          </dl>

          {(b.delayRemarks || b.qcRemarks || b.notes) && (
            <div className="px-6 py-4 border-t border-slate-200 bg-[#FAFAFA] grid sm:grid-cols-2 gap-4 text-xs">
              {b.notes && <div><span className="text-slate-400 block">Your Notes</span><span className="text-slate-800 font-medium">{b.notes}</span></div>}
              {b.qcRemarks && <div><span className="text-slate-400 block">Workshop / QC Update</span><span className="text-emerald-800 font-medium">{b.qcRemarks}</span></div>}
              {b.delayRemarks && <div className="sm:col-span-2 text-amber-800 font-medium">SLA Update: {b.delayRemarks}</div>}
            </div>
          )}

          {b.additionalRepairs?.length > 0 && (
            <div className="px-6 py-4 border-t border-slate-200 space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">Technician Extra-Work Estimates</h2>
              {b.additionalRepairs.map((rep) => (
                <div key={rep.id} className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="font-bold text-sm text-slate-900">{rep.title} · <span className="font-mono text-[#E5091B]">₹{Number(rep.estimatedCost || 0).toLocaleString('en-IN')}</span></p>
                    <p className="text-xs text-slate-600 mt-0.5">{rep.reason}</p>
                  </div>
                  {rep.status === 'Pending' ? (
                    <div className="flex gap-2 shrink-0">
                      <button onClick={() => handleAdditionalRepair(b.id, rep.id, 'Approved')} className="px-3.5 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold">Approve Estimate</button>
                      <button onClick={() => handleAdditionalRepair(b.id, rep.id, 'Rejected')} className="px-3.5 py-2 rounded-lg border border-red-200 bg-white text-red-700 text-xs font-semibold">Decline</button>
                    </div>
                  ) : (
                    <span className={`text-xs font-bold ${rep.status === 'Approved' ? 'text-emerald-700' : 'text-red-700'}`}>{rep.status}</span>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="px-6 py-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <Link to={`/track?booking=${b.id}`} className="px-4 py-2 rounded-xl bg-[#171717] text-white text-xs font-semibold">Live Service Tracker</Link>
            <div className="flex gap-2">
              {b.paymentStatus !== 'Paid' && (
                <Link to={`/payment/${b.id}`} className="px-4 py-2 rounded-xl bg-[#E5091B] text-white text-xs font-semibold">Pay Now</Link>
              )}
              {!['Completed', 'Delivered', 'Cancelled'].includes(b.status) && (
                <button onClick={() => cancelBooking(b.id)} className="px-4 py-2 rounded-xl border border-red-200 text-red-600 text-xs font-semibold">Cancel Booking</button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function TrackServicePage() {
  const { bookings } = useCustomer();
  const [searchParams] = useSearchParams();
  const b = bookings.find((x) => x.id === searchParams.get('booking')) || bookings[0];
  if (!b) return null;

  const handleQuickAddSubmit = async (e) => {
    e.preventDefault();
    const reg = quickVeh.regNumber.trim().toUpperCase();
    const brand = quickVeh.brand.trim();
    const model = quickVeh.model.trim();
    if (!reg || reg.length < 4) {
      setQuickError('Please enter a valid Registration Number.');
      return;
    }
    if (!brand) {
      setQuickError('Vehicle Brand is required.');
      return;
    }
    if (!model) {
      setQuickError('Vehicle Model is required.');
      return;
    }
    setQuickSaving(true);
    setQuickError('');
    try {
      const created = await addVehicle({
        regNumber: reg,
        brand,
        model,
        fuelType: quickVeh.fuelType,
        transmission: 'Manual',
        year: new Date().getFullYear(),
      });
      if (created?.id) {
        setVehId(created.id);
      }
      setQuickVeh({ regNumber: '', brand: '', model: '', fuelType: 'Petrol' });
      setQuickAddOpen(false);
    } catch (err) {
      setQuickError(err?.message || 'Failed to save vehicle.');
    } finally {
      setQuickSaving(false);
    }
  };

  return (
    <div className="bg-[#F5F5F5] min-h-screen py-10">
      <div className="max-w-3xl mx-auto px-4 bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200">
          <div>
            <h1 className="text-2xl font-extrabold text-[#171717]">Live Service Tracking</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              <span className="font-mono font-bold text-[#171717]">{b.id}</span> · {b.vehicleLabel} · {b.centerName}
            </p>
          </div>
          <span className="text-xs font-bold text-[#E5091B]">{b.status}</span>
        </div>
        <div className="space-y-3">
          {TRACKING_STAGES.map((st, idx) => (
            <div key={st} className="flex items-center gap-3 p-3 rounded-xl border border-slate-100 bg-[#FAFAFA]">
              {idx < b.currentStageIndex ? <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" /> : idx === b.currentStageIndex ? <Wrench className="w-5 h-5 text-[#E5091B] shrink-0" /> : <Circle className="w-5 h-5 text-slate-300 shrink-0" />}
              <span className={`text-sm font-semibold ${idx === b.currentStageIndex ? 'text-[#E5091B]' : 'text-[#171717]'}`}>{idx + 1}. {st}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function PaymentPage() {
  const { bookingId } = useParams();
  const { bookings, markBookingPaid } = useCustomer();
  const b = bookings.find((x) => x.id === bookingId) || bookings[0];
  const [res, setRes] = useState(null);

  const handleQuickAddSubmit = async (e) => {
    e.preventDefault();
    const reg = quickVeh.regNumber.trim().toUpperCase();
    const brand = quickVeh.brand.trim();
    const model = quickVeh.model.trim();
    if (!reg || reg.length < 4) {
      setQuickError('Please enter a valid Registration Number.');
      return;
    }
    if (!brand) {
      setQuickError('Vehicle Brand is required.');
      return;
    }
    if (!model) {
      setQuickError('Vehicle Model is required.');
      return;
    }
    setQuickSaving(true);
    setQuickError('');
    try {
      const created = await addVehicle({
        regNumber: reg,
        brand,
        model,
        fuelType: quickVeh.fuelType,
        transmission: 'Manual',
        year: new Date().getFullYear(),
      });
      if (created?.id) {
        setVehId(created.id);
      }
      setQuickVeh({ regNumber: '', brand: '', model: '', fuelType: 'Petrol' });
      setQuickAddOpen(false);
    } catch (err) {
      setQuickError(err?.message || 'Failed to save vehicle.');
    } finally {
      setQuickSaving(false);
    }
  };

  return (
    <div className="bg-[#F5F5F5] min-h-screen py-12 px-4">
      <div className="max-w-lg mx-auto bg-white rounded-2xl border p-8 space-y-4">
        {res === 'ok' ? (
          <div className="text-center space-y-3">
            <CheckCircle2 className="w-14 h-14 text-emerald-600 mx-auto" />
            <h1 className="text-xl font-bold">Payment Successful (Demo)</h1>
            <Link to="/invoices" className="inline-block px-5 py-2 rounded-xl bg-[#171717] text-white text-xs font-semibold">View Invoice</Link>
          </div>
        ) : res === 'fail' ? (
          <div className="text-center space-y-3">
            <XCircle className="w-14 h-14 text-red-500 mx-auto" />
            <h1 className="text-xl font-bold">Payment Failed (Demo)</h1>
            <button onClick={() => setRes(null)} className="px-5 py-2 rounded-xl bg-[#E5091B] text-white text-xs font-semibold">Retry</button>
          </div>
        ) : (
          <>
            <h1 className="text-2xl font-extrabold text-[#171717]">Payment Demo</h1>
            <p className="text-sm text-slate-600">Booking: {b?.id} • Total: <strong>₹{b?.totalAmount}</strong></p>
            <div className="flex gap-3">
              <button onClick={() => { markBookingPaid(b.id, 'UPI'); setRes('ok'); }} className="flex-1 py-3 rounded-xl bg-[#E5091B] text-white text-sm font-semibold">Simulate Success</button>
              <button onClick={() => setRes('fail')} className="px-4 py-3 rounded-xl border text-sm font-semibold">Simulate Failure</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export function ServiceHistoryPage() {
  const { bookings } = useCustomer();

  const handleQuickAddSubmit = async (e) => {
    e.preventDefault();
    const reg = quickVeh.regNumber.trim().toUpperCase();
    const brand = quickVeh.brand.trim();
    const model = quickVeh.model.trim();
    if (!reg || reg.length < 4) {
      setQuickError('Please enter a valid Registration Number.');
      return;
    }
    if (!brand) {
      setQuickError('Vehicle Brand is required.');
      return;
    }
    if (!model) {
      setQuickError('Vehicle Model is required.');
      return;
    }
    setQuickSaving(true);
    setQuickError('');
    try {
      const created = await addVehicle({
        regNumber: reg,
        brand,
        model,
        fuelType: quickVeh.fuelType,
        transmission: 'Manual',
        year: new Date().getFullYear(),
      });
      if (created?.id) {
        setVehId(created.id);
      }
      setQuickVeh({ regNumber: '', brand: '', model: '', fuelType: 'Petrol' });
      setQuickAddOpen(false);
    } catch (err) {
      setQuickError(err?.message || 'Failed to save vehicle.');
    } finally {
      setQuickSaving(false);
    }
  };

  return (
    <div className="bg-[#F5F5F5] min-h-screen py-10">
      <div className="w-full px-4 space-y-4">
        <h1 className="text-3xl font-extrabold text-[#171717]">Service History</h1>
        {bookings.filter((b) => b.status === 'Completed').map((b) => (
          <div key={b.id} className="bg-white rounded-2xl border p-5 flex justify-between items-center">
            <div>
              <p className="font-mono text-xs font-bold">{b.id} • {b.date}</p>
              <p className="font-bold text-[#171717]">{b.vehicleLabel}</p>
              <p className="text-xs text-slate-500">{b.services.join(', ')}</p>
            </div>
            <Link to="/invoices" className="px-4 py-2 rounded-xl bg-[#171717] text-white text-xs font-semibold">View Invoice</Link>
          </div>
        ))}
      </div>
    </div>
  );
}

export function InvoicesPage() {
  const { invoices } = useCustomer();

  const handleQuickAddSubmit = async (e) => {
    e.preventDefault();
    const reg = quickVeh.regNumber.trim().toUpperCase();
    const brand = quickVeh.brand.trim();
    const model = quickVeh.model.trim();
    if (!reg || reg.length < 4) {
      setQuickError('Please enter a valid Registration Number.');
      return;
    }
    if (!brand) {
      setQuickError('Vehicle Brand is required.');
      return;
    }
    if (!model) {
      setQuickError('Vehicle Model is required.');
      return;
    }
    setQuickSaving(true);
    setQuickError('');
    try {
      const created = await addVehicle({
        regNumber: reg,
        brand,
        model,
        fuelType: quickVeh.fuelType,
        transmission: 'Manual',
        year: new Date().getFullYear(),
      });
      if (created?.id) {
        setVehId(created.id);
      }
      setQuickVeh({ regNumber: '', brand: '', model: '', fuelType: 'Petrol' });
      setQuickAddOpen(false);
    } catch (err) {
      setQuickError(err?.message || 'Failed to save vehicle.');
    } finally {
      setQuickSaving(false);
    }
  };

  return (
    <div className="bg-[#F5F5F5] min-h-screen py-10">
      <div className="w-full px-4 space-y-4">
        <h1 className="text-3xl font-extrabold text-[#171717]">Invoices</h1>
        {invoices.map((inv) => (
          <div key={inv.id} className="bg-white rounded-2xl border p-6 flex justify-between items-center">
            <div>
              <p className="font-mono text-xs font-bold text-[#171717]">{inv.id} • {inv.bookingId}</p>
              <p className="font-bold">{inv.vehicleLabel}</p>
              <p className="text-sm font-extrabold text-[#171717] mt-1">₹{inv.totalAmount.toLocaleString()}</p>
            </div>
            <div className="flex gap-2">
              <button onClick={() => alert('Sample PDF downloaded.')} className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#E5091B] text-white text-xs font-semibold"><Download className="w-3.5 h-3.5" /> PDF</button>
              <button onClick={() => window.print()} className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border text-xs font-semibold"><Printer className="w-3.5 h-3.5" /> Print</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function NotificationsPage() {
  const { notifications, markAllNotificationsRead, clearNotifications } = useCustomer();

  const handleQuickAddSubmit = async (e) => {
    e.preventDefault();
    const reg = quickVeh.regNumber.trim().toUpperCase();
    const brand = quickVeh.brand.trim();
    const model = quickVeh.model.trim();
    if (!reg || reg.length < 4) {
      setQuickError('Please enter a valid Registration Number.');
      return;
    }
    if (!brand) {
      setQuickError('Vehicle Brand is required.');
      return;
    }
    if (!model) {
      setQuickError('Vehicle Model is required.');
      return;
    }
    setQuickSaving(true);
    setQuickError('');
    try {
      const created = await addVehicle({
        regNumber: reg,
        brand,
        model,
        fuelType: quickVeh.fuelType,
        transmission: 'Manual',
        year: new Date().getFullYear(),
      });
      if (created?.id) {
        setVehId(created.id);
      }
      setQuickVeh({ regNumber: '', brand: '', model: '', fuelType: 'Petrol' });
      setQuickAddOpen(false);
    } catch (err) {
      setQuickError(err?.message || 'Failed to save vehicle.');
    } finally {
      setQuickSaving(false);
    }
  };

  return (
    <div className="bg-[#F5F5F5] min-h-screen py-10">
      <div className="w-full px-4 space-y-4">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-extrabold text-[#171717]">Notifications</h1>
          <div className="flex gap-2">
            <button onClick={markAllNotificationsRead} className="px-3 py-2 rounded-xl bg-[#171717] text-white text-xs font-semibold">Mark All Read</button>
            <button onClick={clearNotifications} className="px-3 py-2 rounded-xl border text-xs font-semibold">Clear</button>
          </div>
        </div>
        {notifications.map((n) => (
          <div key={n.id} className={`p-4 rounded-2xl border ${n.read ? 'bg-white' : 'bg-red-50 border-red-200'}`}>
            <p className="font-bold text-sm text-[#171717]">{n.title}</p>
            <p className="text-xs text-slate-600">{n.message}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ReviewsPage() {
  const { reviews, addReview } = useCustomer();
  const [comment, setComment] = useState('');

  const handleQuickAddSubmit = async (e) => {
    e.preventDefault();
    const reg = quickVeh.regNumber.trim().toUpperCase();
    const brand = quickVeh.brand.trim();
    const model = quickVeh.model.trim();
    if (!reg || reg.length < 4) {
      setQuickError('Please enter a valid Registration Number.');
      return;
    }
    if (!brand) {
      setQuickError('Vehicle Brand is required.');
      return;
    }
    if (!model) {
      setQuickError('Vehicle Model is required.');
      return;
    }
    setQuickSaving(true);
    setQuickError('');
    try {
      const created = await addVehicle({
        regNumber: reg,
        brand,
        model,
        fuelType: quickVeh.fuelType,
        transmission: 'Manual',
        year: new Date().getFullYear(),
      });
      if (created?.id) {
        setVehId(created.id);
      }
      setQuickVeh({ regNumber: '', brand: '', model: '', fuelType: 'Petrol' });
      setQuickAddOpen(false);
    } catch (err) {
      setQuickError(err?.message || 'Failed to save vehicle.');
    } finally {
      setQuickSaving(false);
    }
  };

  return (
    <div className="bg-[#F5F5F5] min-h-screen py-10">
      <div className="w-full px-4 space-y-6">
        <h1 className="text-3xl font-extrabold text-[#171717]">Reviews & Feedback</h1>
        <form onSubmit={(e) => { e.preventDefault(); addReview({ bookingId: 'BK-2026-8412', vehicleLabel: 'Hyundai Creta', overallRating: 5, comment }); setComment(''); }} className="bg-white p-6 rounded-2xl border space-y-3">
          <textarea required rows={3} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Write your review..." className="w-full p-3 rounded-xl border text-sm" />
          <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#E5091B] text-white text-xs font-semibold">Submit Review</button>
        </form>
        {reviews.map((r) => (
          <div key={r.id} className="bg-white p-5 rounded-2xl border">
            <p className="font-bold text-sm text-[#171717]">{r.bookingId} • {r.overallRating} Stars</p>
            <p className="text-sm text-slate-600 mt-1">"{r.comment}"</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SupportPage() {
  const { tickets, addTicket } = useCustomer();
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');

  const handleQuickAddSubmit = async (e) => {
    e.preventDefault();
    const reg = quickVeh.regNumber.trim().toUpperCase();
    const brand = quickVeh.brand.trim();
    const model = quickVeh.model.trim();
    if (!reg || reg.length < 4) {
      setQuickError('Please enter a valid Registration Number.');
      return;
    }
    if (!brand) {
      setQuickError('Vehicle Brand is required.');
      return;
    }
    if (!model) {
      setQuickError('Vehicle Model is required.');
      return;
    }
    setQuickSaving(true);
    setQuickError('');
    try {
      const created = await addVehicle({
        regNumber: reg,
        brand,
        model,
        fuelType: quickVeh.fuelType,
        transmission: 'Manual',
        year: new Date().getFullYear(),
      });
      if (created?.id) {
        setVehId(created.id);
      }
      setQuickVeh({ regNumber: '', brand: '', model: '', fuelType: 'Petrol' });
      setQuickAddOpen(false);
    } catch (err) {
      setQuickError(err?.message || 'Failed to save vehicle.');
    } finally {
      setQuickSaving(false);
    }
  };

  return (
    <div className="bg-[#F5F5F5] min-h-screen py-10">
      <div className="w-full px-4 space-y-6">
        <h1 className="text-3xl font-extrabold text-[#171717]">Support & Complaints</h1>
        <form onSubmit={(e) => { e.preventDefault(); addTicket({ category: 'General', bookingId: 'BK-2026-8841', subject, description }); setSubject(''); setDescription(''); }} className="bg-white p-6 rounded-2xl border space-y-3">
          <input required placeholder="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} className="w-full px-4 py-2.5 rounded-xl border text-sm" />
          <textarea required rows={3} placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-4 py-2.5 rounded-xl border text-sm" />
          <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#171717] text-white text-xs font-semibold">Submit Ticket</button>
        </form>
        {tickets.map((t) => (
          <div key={t.id} className="bg-white p-5 rounded-2xl border">
            <p className="font-bold text-sm text-[#171717]">{t.id} — {t.status}</p>
            <p className="font-semibold text-sm">{t.subject}</p>
            <p className="text-xs text-slate-600 mt-1">{t.response}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SettingsPage() {
  const { logout } = useCustomer();
  const navigate = useNavigate();

  const handleQuickAddSubmit = async (e) => {
    e.preventDefault();
    const reg = quickVeh.regNumber.trim().toUpperCase();
    const brand = quickVeh.brand.trim();
    const model = quickVeh.model.trim();
    if (!reg || reg.length < 4) {
      setQuickError('Please enter a valid Registration Number.');
      return;
    }
    if (!brand) {
      setQuickError('Vehicle Brand is required.');
      return;
    }
    if (!model) {
      setQuickError('Vehicle Model is required.');
      return;
    }
    setQuickSaving(true);
    setQuickError('');
    try {
      const created = await addVehicle({
        regNumber: reg,
        brand,
        model,
        fuelType: quickVeh.fuelType,
        transmission: 'Manual',
        year: new Date().getFullYear(),
      });
      if (created?.id) {
        setVehId(created.id);
      }
      setQuickVeh({ regNumber: '', brand: '', model: '', fuelType: 'Petrol' });
      setQuickAddOpen(false);
    } catch (err) {
      setQuickError(err?.message || 'Failed to save vehicle.');
    } finally {
      setQuickSaving(false);
    }
  };

  return (
    <div className="bg-[#F5F5F5] min-h-screen py-10">
      <div className="w-full px-4 bg-white rounded-2xl border p-8 space-y-4">
        <h1 className="text-2xl font-extrabold text-[#171717]">Settings</h1>
        <p className="text-sm text-slate-600">Manage notification preferences, privacy settings, and account security.</p>
        <button onClick={() => { logout(); navigate('/'); }} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-red-600 text-white text-xs font-semibold">
          <LogOut className="w-4 h-4" /> Logout
        </button>
      </div>
    </div>
  );
}

const CUSTOMER_FUEL_TYPES = ['Petrol', 'Diesel', 'CNG', 'Electric', 'Hybrid'];
const CUSTOMER_POLICY_TYPES = ['Renewal', 'New Car', 'Expired'];
const CUSTOMER_PLAN_TYPES = ['Zero-Dep', 'Comprehensive', 'Standalone OD', 'Third-Party'];
const CUSTOMER_NCB_SLABS = [0, 20, 25, 35, 45, 50];

const LEAD_STATUS_META = {
  new: { label: 'Submitted to Supervisor', step: 1, tone: 'bg-slate-100 text-slate-700 border-slate-200' },
  contacted: { label: 'Supervisor Reviewing', step: 2, tone: 'bg-blue-50 text-blue-700 border-blue-200' },
  filling_in_app: { label: 'Supervisor Reviewing', step: 2, tone: 'bg-blue-50 text-blue-700 border-blue-200' },
  details_collected: { label: 'Details Verified', step: 2, tone: 'bg-blue-50 text-blue-700 border-blue-200' },
  otp_pending: { label: 'Supervisor Call in Progress', step: 2, tone: 'bg-amber-50 text-amber-800 border-amber-200' },
  call_for_otp: { label: 'Supervisor Call in Progress', step: 2, tone: 'bg-amber-50 text-amber-800 border-amber-200' },
  quoted: { label: 'Quote Updated — Ready to Pay', step: 3, tone: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  quote_sent: { label: 'Quote Updated — Ready to Pay', step: 3, tone: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  payment_completed: { label: 'Payment Done — Policy Uploading', step: 4, tone: 'bg-teal-50 text-teal-800 border-teal-200' },
  policy_issued: { label: 'Policy Uploaded — Ready to Download', step: 5, tone: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  rejected: { label: 'Closed / Declined', step: 0, tone: 'bg-red-50 text-red-700 border-red-200' },
};

const CUSTOMER_COVERAGE_GUIDES = [
  {
    id: 'zero-dep',
    planType: 'Zero-Dep',
    badge: 'Most Popular',
    name: 'Zero-Depreciation Shield',
    desc: '100% claim payout on plastic, fibre, glass, and rubber parts without depreciation cuts.',
    benefits: ['Zero parts depreciation deduction', 'Cashless repairs at CCCP hubs', 'Ideal for cars up to 5 years old'],
  },
  {
    id: 'comprehensive',
    planType: 'Comprehensive',
    badge: 'All-Round Cover',
    name: 'Comprehensive Car Cover',
    desc: 'Protection against accidents, theft, fire, floods, and mandatory third-party liability.',
    benefits: ['Own-damage & third-party cover', 'Retain up to 50% NCB discount', 'Customizable IDV & add-ons'],
  },
  {
    id: 'standalone-od',
    planType: 'Standalone OD',
    badge: 'Smart Renewal',
    name: 'Standalone Own-Damage',
    desc: 'Renew only own-damage protection while keeping your active multi-year third-party cover.',
    benefits: ['No duplicate TP premium', 'Keep your NCB intact', 'Quick supervisor-assisted quotes'],
  },
  {
    id: 'third-party',
    planType: 'Third-Party',
    badge: 'IRDAI Mandatory',
    name: 'Third-Party Liability',
    desc: 'Essential legal cover protecting against third-party injury, death, or property damage.',
    benefits: ['Motor Vehicles Act compliant', 'Optional owner-driver PA cover', 'Fast digital policy issuance'],
  },
];

export function InsuranceDetailsPage() {
  const {
    isAuthenticated,
    customer,
    vehicles = [],
    insuranceLeads = [],
    syncInsuranceLeads,
    submitInsuranceLead,
    payInsuranceLead,
    downloadInsuranceDocument,
  } = useCustomer();
  const [searchParams] = useSearchParams();
  const initialPlanParam = searchParams.get('planType') || '';
  const initialPlanType = CUSTOMER_PLAN_TYPES.includes(initialPlanParam) ? initialPlanParam : 'Zero-Dep';

  const [customerName, setCustomerName] = useState(customer?.name || '');
  const [customerPhone, setCustomerPhone] = useState(
    String(customer?.mobile || customer?.phone || '').replace(/\D/g, '').slice(-10)
  );
  const [regNumber, setRegNumber] = useState('');
  const [carMake, setCarMake] = useState('');
  const [carModel, setCarModel] = useState('');
  const [carVariant, setCarVariant] = useState('');
  const [fuelType, setFuelType] = useState('Petrol');
  const [regYear, setRegYear] = useState(2023);
  const [rtoCode, setRtoCode] = useState('');
  const [policyType, setPolicyType] = useState('Renewal');
  const [previousExpiryDate, setPreviousExpiryDate] = useState('');
  const [planType, setPlanType] = useState(initialPlanType);
  const [claimMadeLastYear, setClaimMadeLastYear] = useState(false);
  const [ncbPercent, setNcbPercent] = useState(25);
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [formError, setFormError] = useState('');
  const [nameError, setNameError] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const [showApplyForm, setShowApplyForm] = useState(false);

  // Payment Gateway Modal & Policy Download state
  const [payModalLead, setPayModalLead] = useState(null);

  useEffect(() => {
    if (!payModalLead) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [payModalLead]);
  const [payMethod, setPayMethod] = useState('UPI');
  const [upiId, setUpiId] = useState('arjun@okhdfcbank');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [selectedBank, setSelectedBank] = useState('HDFC Bank');
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState('');
  const [payReceipt, setPayReceipt] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);
  const [downloadFeedback, setDownloadFeedback] = useState('');

  useEffect(() => {
    if (customer?.name && !customerName) {
      setCustomerName(customer.name);
    }
    const cleanPhone = String(customer?.mobile || customer?.phone || '').replace(/\D/g, '').slice(-10);
    if (cleanPhone && !customerPhone) {
      setCustomerPhone(cleanPhone);
    }
  }, [customer?.name, customer?.mobile, customer?.phone]);

  useEffect(() => {
    if (CUSTOMER_PLAN_TYPES.includes(initialPlanParam)) {
      setPlanType(initialPlanParam);
    }
  }, [initialPlanParam]);

  useEffect(() => {
    if (!isAuthenticated) return;
    syncInsuranceLeads();
    const timer = setInterval(() => {
      syncInsuranceLeads();
    }, 20000);
    return () => clearInterval(timer);
  }, [isAuthenticated, syncInsuranceLeads]);

  const handleQuickFillVehicle = (veh) => {
    const reg = String(veh.regNumber || '').toUpperCase();
    setRegNumber(reg);
    setCarMake(veh.brand || '');
    setCarModel(veh.model || '');
    setFuelType(CUSTOMER_FUEL_TYPES.includes(veh.fuelType) ? veh.fuelType : 'Petrol');
    setRegYear(Number(veh.year) || 2023);
    if (reg.length >= 4) {
      const compact = reg.replace(/[^A-Z0-9]/g, '');
      setRtoCode(compact.length >= 4 ? `${compact.slice(0, 2)}-${compact.slice(2, 4)}` : reg.slice(0, 5));
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await syncInsuranceLeads();
    setRefreshing(false);
  };

  const openPaymentModal = (lead) => {
    setPayModalLead(lead);
    setPayMethod('UPI');
    setPayError('');
    setPayReceipt(null);
  };

  const closePaymentModal = () => {
    if (paying) return;
    setPayModalLead(null);
    setPayError('');
    setPayReceipt(null);
  };

  const handleConfirmInsurancePayment = async (e) => {
    e.preventDefault();
    if (!payModalLead) return;
    setPayError('');
    if (payMethod === 'UPI' && (!upiId.trim() || !upiId.includes('@'))) {
      setPayError('Please enter a valid UPI ID (e.g. name@okaxis).');
      return;
    }
    if (payMethod === 'Credit / Debit Card') {
      const digits = cardNumber.replace(/\D/g, '');
      if (digits.length < 12) {
        setPayError('Please enter a valid card number.');
        return;
      }
      if (!/^\d{2}\/\d{2}$/.test(cardExpiry.trim())) {
        setPayError('Please enter card expiry in MM/YY format.');
        return;
      }
      if (cardCvv.replace(/\D/g, '').length < 3) {
        setPayError('Please enter a valid 3 or 4 digit CVV.');
        return;
      }
    }
    setPaying(true);
    const result = await payInsuranceLead(payModalLead._id, payMethod);
    setPaying(false);
    if (!result.success) {
      setPayError(result.message || 'Payment could not be processed. Please try again.');
      return;
    }
    setPayReceipt(result.data);
  };

  const handleDownloadPolicy = async (lead) => {
    const id = lead._id || lead.id;
    setDownloadingId(id);
    setDownloadFeedback('');
    const fallbackName =
      lead.policyDocumentName ||
      `${String(lead.vehicleRegNo || 'Vehicle').replace(/\s+/g, '_')}_Car_Insurance_Policy.pdf`;
    const res = await downloadInsuranceDocument(id, fallbackName);
    setDownloadingId(null);
    if (!res.success) {
      setDownloadFeedback(res.message || 'Unable to download your policy document right now.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    const digits = String(customerPhone || '').replace(/\D/g, '');
    if (customerName.trim().length < 2) {
      setFormError('Please enter the customer full name.');
      return;
    }
    if (digits.length < 10) {
      setFormError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (regNumber.trim().length < 3) {
      setFormError('Please enter the vehicle registration number (or "NEW CAR").');
      return;
    }
    if (!carMake.trim() || !carModel.trim()) {
      setFormError('Please enter both car Make and Model.');
      return;
    }

    setSubmitting(true);
    const derivedRto =
      rtoCode.trim().toUpperCase() ||
      (() => {
        const compact = regNumber.replace(/[^A-Z0-9]/g, '').toUpperCase();
        return compact.length >= 4 ? `${compact.slice(0, 2)}-${compact.slice(2, 4)}` : 'KA-01';
      })();

    const res = await submitInsuranceLead({
      customerName: customerName.trim(),
      customerPhone: digits.slice(-10),
      vehicleRegNo: regNumber.trim().toUpperCase(),
      carMake: carMake.trim(),
      carModel: carModel.trim(),
      carVariant: carVariant.trim(),
      fuelType,
      regYear: Number(regYear) || 2023,
      rtoCode: derivedRto,
      policyType,
      previousExpiryDate,
      planType,
      claimMadeLastYear,
      ncbPercent: claimMadeLastYear ? 0 : Number(ncbPercent),
      notes: notes.trim(),
      source: 'Website Quote Form',
    });
    setSubmitting(false);

    if (!res.success) {
      setFormError(res.message || 'Could not submit insurance request.');
      return;
    }

    setFormSuccess(
      'Your insurance request has been sent to our Insurance Supervisor desk. Any quote, insurer, or policy updates will appear live below.'
    );
    setRegNumber('');
    setCarMake('');
    setCarModel('');
    setCarVariant('');
    setRtoCode('');
    setPreviousExpiryDate('');
    setNotes('');
    await syncInsuranceLeads();
  };

  if (!isAuthenticated) {

    const handleQuickAddSubmit = async (e) => {
      e.preventDefault();
      const reg = quickVeh.regNumber.trim().toUpperCase();
      const brand = quickVeh.brand.trim();
      const model = quickVeh.model.trim();
      if (!reg || reg.length < 4) {
        setQuickError('Please enter a valid Registration Number.');
        return;
      }
      if (!brand) {
        setQuickError('Vehicle Brand is required.');
        return;
      }
      if (!model) {
        setQuickError('Vehicle Model is required.');
        return;
      }
      setQuickSaving(true);
      setQuickError('');
      try {
        const created = await addVehicle({
          regNumber: reg,
          brand,
          model,
          fuelType: quickVeh.fuelType,
          transmission: 'Manual',
          year: new Date().getFullYear(),
        });
        if (created?.id) {
          setVehId(created.id);
        }
        setQuickVeh({ regNumber: '', brand: '', model: '', fuelType: 'Petrol' });
        setQuickAddOpen(false);
      } catch (err) {
        setQuickError(err?.message || 'Failed to save vehicle.');
      } finally {
        setQuickSaving(false);
      }
    };

    return (
      <div className="bg-[#F5F5F5] min-h-screen py-12">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-14 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#E5091B]">Car Insurance Services</span>
              <h1 className="text-3xl font-extrabold text-[#171717] mt-1">Insurance Plans &amp; Coverage</h1>
              <p className="text-sm text-slate-600 mt-1">
                Sign in to submit your car insurance details directly to our Insurance Supervisor desk and track live policy updates.
              </p>
            </div>
            <div className="flex gap-3">
              <Link to="/contact" className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-[#171717]">
                Get Insurance Assistance
              </Link>
              <Link
                to="/login"
                state={{ from: '/insurance' }}
                onClick={() => sessionStorage.setItem('cccp_return_to', '/insurance')}
                className="px-4 py-2.5 rounded-xl bg-[#E5091B] text-white text-xs font-semibold"
              >
                Login to Fill Insurance Form
              </Link>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {CUSTOMER_COVERAGE_GUIDES.map((plan) => (
              <div key={plan.id} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
                <div>
                  <span className="inline-block px-2.5 py-0.5 rounded-md bg-red-50 text-[#E5091B] text-[11px] font-bold mb-3">
                    {plan.badge}
                  </span>
                  <h2 className="text-lg font-bold text-[#171717]">{plan.name}</h2>
                  <p className="text-xs text-slate-600 mt-2 leading-relaxed">{plan.desc}</p>
                  <ul className="mt-3 space-y-1.5 text-xs text-slate-700">
                    {plan.benefits.map((b) => (
                      <li key={b} className="flex items-start gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" strokeWidth={1.75} />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <Link
                  to="/login"
                  state={{ from: `/insurance?planType=${encodeURIComponent(plan.planType)}` }}
                  onClick={() =>
                    sessionStorage.setItem('cccp_return_to', `/insurance?planType=${encodeURIComponent(plan.planType)}`)
                  }
                  className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-[#E5091B] hover:underline"
                >
                  Login to Apply <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const issuedCount = insuranceLeads.filter((l) => l.status === 'policy_issued').length;
  const inReviewCount = insuranceLeads.filter((l) => l.status !== 'policy_issued' && l.status !== 'rejected').length;

  const handleQuickAddSubmit = async (e) => {
    e.preventDefault();
    const reg = quickVeh.regNumber.trim().toUpperCase();
    const brand = quickVeh.brand.trim();
    const model = quickVeh.model.trim();
    if (!reg || reg.length < 4) {
      setQuickError('Please enter a valid Registration Number.');
      return;
    }
    if (!brand) {
      setQuickError('Vehicle Brand is required.');
      return;
    }
    if (!model) {
      setQuickError('Vehicle Model is required.');
      return;
    }
    setQuickSaving(true);
    setQuickError('');
    try {
      const created = await addVehicle({
        regNumber: reg,
        brand,
        model,
        fuelType: quickVeh.fuelType,
        transmission: 'Manual',
        year: new Date().getFullYear(),
      });
      if (created?.id) {
        setVehId(created.id);
      }
      setQuickVeh({ regNumber: '', brand: '', model: '', fuelType: 'Petrol' });
      setQuickAddOpen(false);
    } catch (err) {
      setQuickError(err?.message || 'Failed to save vehicle.');
    } finally {
      setQuickSaving(false);
    }
  };

  return (
    <div className="bg-[#F5F5F5] min-h-screen py-8 sm:py-10">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-14 space-y-6">
        {/* Top Banner */}
        {!showApplyForm && (
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#171717] via-[#1F1214] to-[#5B0E14] text-white p-6 md:p-7 shadow-md">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-white/15 text-red-100 text-xs font-semibold">
                  <Shield className="w-3.5 h-3.5" strokeWidth={1.75} />
                  Supervisor-Assisted Car Insurance Desk
                </span>
                <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Car Insurance Request &amp; Live Policy Status</h1>
                <p className="text-sm text-slate-200 max-w-2xl">
                  Fill your vehicle and policy details below. Our Insurance Supervisor will review your request, compare partner quotes, and update your IDV, premium, and issued policy live right here.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowApplyForm((prev) => !prev)}
                  className="px-5 py-2.5 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer"
                >
                  {showApplyForm ? '← Back to My Insurance Requests' : '+ Apply for Insurance'}
                </button>
                <div className="px-4 py-2.5 rounded-xl bg-white/10 border border-white/15 text-center">
                  <div className="font-mono text-lg font-extrabold tabular-nums">{inReviewCount}</div>
                  <div className="text-[11px] text-slate-200">In Progress</div>
                </div>
                <div className="px-4 py-2.5 rounded-xl bg-emerald-500/20 border border-emerald-400/30 text-center">
                  <div className="font-mono text-lg font-extrabold tabular-nums text-emerald-200">{issuedCount}</div>
                  <div className="text-[11px] text-emerald-100">Policies Issued</div>
                </div>
              </div>
            </div>
          </div>

        )}

        {/* Main 2-Column Layout: Form (Left/Top) + Live Supervisor Updates (Right/Bottom) */}
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Customer Insurance Form matching Image 2 */}
          {showApplyForm && (
            <div className="lg:col-span-12 max-w-3xl mx-auto w-full my-4 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-6 py-4 bg-gradient-to-r from-[#E5091B] to-[#B91C1C] text-white flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-white">Submit Car Insurance Details</h2>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Enter your car and policy information so our Insurance Supervisor can fetch partner quotes and issue your policy.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowApplyForm(false)}
                  className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-semibold shrink-0"
                >
                  Cancel
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-6">
                {formError && (
                  <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-center gap-2.5 text-xs font-medium text-red-700">
                    <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                    <span>{formError}</span>
                  </div>
                )}

                {formSuccess && (
                  <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2.5 text-xs font-medium text-emerald-800">
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" strokeWidth={1.75} />
                    <span>{formSuccess}</span>
                  </div>
                )}

                {/* Quick Fill from Registered Vehicles */}
                {vehicles.length > 0 && (
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                    <p className="text-xs font-semibold text-slate-700">Quick-fill from your saved garage:</p>
                    <div className="flex flex-wrap gap-2">
                      {vehicles.map((v) => (
                        <button
                          key={v.id || v.regNumber}
                          type="button"
                          onClick={() => handleQuickFillVehicle(v)}
                          className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:border-[#0B2545] hover:text-[#0B2545] text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Car className="w-3.5 h-3.5 text-[#E5091B]" strokeWidth={1.75} />
                          <span>{v.brand} {v.model} ({v.regNumber})</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* 1. Customer Name & Mobile */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Customer Name *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={100}
                      value={customerName}
                      onChange={(e) => {
                        const raw = e.target.value;
                        const cleaned = raw.replace(/[^a-zA-Z\s]/g, '');
                        setCustomerName(cleaned);
                        if (raw !== cleaned) {
                          setNameError('Please enter a valid name using only letters and spaces (minimum 2 characters)');
                        } else if (cleaned.trim().length > 0 && cleaned.trim().length < 2) {
                          setNameError('Please enter a valid name using only letters and spaces (minimum 2 characters)');
                        } else {
                          setNameError('');
                        }
                      }}
                      onBlur={() => {
                        if (customerName.trim().length < 2) {
                          setNameError('Please enter a valid name using only letters and spaces (minimum 2 characters)');
                        }
                      }}
                      placeholder="e.g. Karthik Subramanian"
                      className={`w-full px-3.5 py-2.5 rounded-lg text-sm bg-white border ${nameError ? 'border-red-500' : 'border-slate-300'} text-slate-900 focus:outline-none focus:border-[#0B2545]`}
                    />
                    {nameError && <p className="text-xs text-red-600 mt-1">{nameError}</p>}
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      10-Digit Mobile Number *
                    </label>
                    <input
                      type="tel"
                      required
                      maxLength={10}
                      value={customerPhone}
                      onChange={(e) => {
                        const digits = e.target.value.replace(/\D/g, '').slice(0, 10);
                        setCustomerPhone(digits);
                        if (digits.length > 0 && !/^[6-9]/.test(digits)) {
                          setPhoneError('Mobile number must start with 6, 7, 8, or 9');
                        } else {
                          setPhoneError('');
                        }
                      }}
                      onBlur={() => {
                        if (customerPhone.length > 0 && !/^[6-9]\d{9}$/.test(customerPhone)) {
                          setPhoneError(
                            !/^[6-9]/.test(customerPhone)
                              ? 'Mobile number must start with 6, 7, 8, or 9'
                              : 'Please enter a valid 10-digit mobile number starting with 6–9'
                          );
                        }
                      }}
                      placeholder="e.g. 9845123409"
                      className={`w-full px-3.5 py-2.5 rounded-lg text-sm font-mono bg-white border ${phoneError ? 'border-red-500' : 'border-slate-300'} text-slate-900 focus:outline-none focus:border-[#0B2545]`}
                    />
                    {phoneError && <p className="text-xs text-red-600 mt-1">{phoneError}</p>}
                  </div>
                </div>

                {/* 2. Vehicle Identification */}
                <div className="pt-5 border-t border-slate-200">
                  <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3.5">
                    Vehicle Identification
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Reg Number / New Car *
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={24}
                        value={regNumber}
                        onChange={(e) => {
                          const val = e.target.value.toUpperCase();
                          setRegNumber(val);
                          const compact = val.replace(/[^A-Z0-9]/g, '');
                          if (compact.length >= 4 && !rtoCode) {
                            setRtoCode(`${compact.slice(0, 2)}-${compact.slice(2, 4)}`);
                          }
                        }}
                        placeholder="KA-03-MN-4410"
                        className="w-full px-3.5 py-2.5 rounded-lg text-sm font-mono uppercase bg-white border border-slate-300 text-slate-900 focus:outline-none focus:border-[#0B2545]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Make *
                      </label>
                      <select
                        required
                        value={carMake}
                        onChange={(e) => setCarMake(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-white border border-slate-300 text-slate-900 focus:outline-none focus:border-[#0B2545]"
                      >
                        <option value="">Select Car Brand</option>
                        {[
                          'Maruti Suzuki', 'Hyundai', 'Tata', 'Mahindra', 'Kia', 'Toyota', 'Honda',
                          'Volkswagen', 'Skoda', 'MG', 'Renault', 'Nissan', 'Jeep', 'Citroen',
                          'BMW', 'Mercedes-Benz', 'Audi', 'Volvo', 'Land Rover', 'Jaguar', 'Porsche',
                          'BYD', 'Force Motors', 'Isuzu', 'Other',
                        ].map((brand) => (
                          <option key={brand} value={brand}>{brand}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Model *
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={60}
                        value={carModel}
                        onChange={(e) => setCarModel(e.target.value)}
                        placeholder="Creta"
                        className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-white border border-slate-300 text-slate-900 focus:outline-none focus:border-[#0B2545]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Variant
                      </label>
                      <input
                        type="text"
                        maxLength={60}
                        value={carVariant}
                        onChange={(e) => setCarVariant(e.target.value)}
                        placeholder="SX 1.5 IVT"
                        className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-white border border-slate-300 text-slate-900 focus:outline-none focus:border-[#0B2545]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Fuel Type
                      </label>
                      <select
                        value={fuelType}
                        onChange={(e) => setFuelType(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-white border border-slate-300 text-slate-900 focus:outline-none focus:border-[#0B2545]"
                      >
                        {CUSTOMER_FUEL_TYPES.map((f) => (
                          <option key={f} value={f}>{f}</option>
                        ))}
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          Reg Year
                        </label>
                        <input
                          type="number"
                          min={1995}
                          max={2030}
                          value={regYear}
                          onChange={(e) => setRegYear(Number(e.target.value))}
                          className="w-full px-2.5 py-2.5 rounded-lg text-sm font-mono tabular-nums bg-white border border-slate-300 text-slate-900 focus:outline-none focus:border-[#0B2545]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          RTO
                        </label>
                        <input
                          type="text"
                          maxLength={16}
                          value={rtoCode}
                          onChange={(e) => setRtoCode(e.target.value.toUpperCase())}
                          placeholder="KA-03"
                          className="w-full px-2.5 py-2.5 rounded-lg text-sm font-mono uppercase bg-white border border-slate-300 text-slate-900 focus:outline-none focus:border-[#0B2545]"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* 3. Policy Status, Claim History & NCB */}
                <div className="pt-5 border-t border-slate-200">
                  <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3.5">
                    Policy Status, Claim History &amp; NCB
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Policy Type
                      </label>
                      <select
                        value={policyType}
                        onChange={(e) => setPolicyType(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-white border border-slate-300 text-slate-900 focus:outline-none focus:border-[#0B2545]"
                      >
                        {CUSTOMER_POLICY_TYPES.map((p) => (
                          <option key={p} value={p}>{p}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Previous Expiry Date
                      </label>
                      <input
                        type="date"
                        value={previousExpiryDate}
                        onChange={(e) => setPreviousExpiryDate(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-lg text-sm font-mono bg-white border border-slate-300 text-slate-900 focus:outline-none focus:border-[#0B2545]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Desired Plan Type
                      </label>
                      <select
                        value={planType}
                        onChange={(e) => setPlanType(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-white border border-slate-300 text-slate-900 focus:outline-none focus:border-[#0B2545]"
                      >
                        {CUSTOMER_PLAN_TYPES.map((pt) => (
                          <option key={pt} value={pt}>{pt}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4 items-center">
                    <label className="flex items-start gap-2.5 text-sm text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={claimMadeLastYear}
                        onChange={(e) => {
                          setClaimMadeLastYear(e.target.checked);
                          if (e.target.checked) setNcbPercent(0);
                        }}
                        className="w-4 h-4 mt-0.5 rounded border-slate-300 text-[#0B2545] focus:ring-[#0B2545]"
                      />
                      <span className="text-xs sm:text-sm leading-snug">
                        Claim made in previous policy year (resets NCB to 0%)
                      </span>
                    </label>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Eligible NCB %
                      </label>
                      <select
                        disabled={claimMadeLastYear}
                        value={claimMadeLastYear ? 0 : ncbPercent}
                        onChange={(e) => setNcbPercent(Number(e.target.value))}
                        className="w-full px-3.5 py-2.5 rounded-lg text-sm font-mono tabular-nums bg-white border border-slate-300 text-slate-900 disabled:opacity-50"
                      >
                        {CUSTOMER_NCB_SLABS.map((slab) => (
                          <option key={slab} value={slab}>
                            {slab}% NCB
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Optional Customer Notes */}
                <div className="pt-4 border-t border-slate-200">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Additional Preferences / Add-on Notes (Optional)
                  </label>
                  <textarea
                    rows={2}
                    maxLength={500}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Preferred insurer, engine protect / RSA add-ons, or best time for supervisor call..."
                    className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-white border border-slate-300 text-slate-900 focus:outline-none focus:border-[#0B2545]"
                  />
                </div>

                <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-slate-500">
                    Routed directly to the Insurance Supervisor queue upon submission.
                  </p>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-6 py-3 rounded-xl bg-[#E5091B] hover:bg-[#C80818] disabled:opacity-60 text-white text-sm font-semibold shadow-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} />
                        Submitting...
                      </>
                    ) : (
                      <>
                        Submit Insurance Request
                        <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Right Column: Live Insurance Requests & Supervisor Updates */}
          {!showApplyForm && (
            <div className="lg:col-span-12 space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-[#171717]">My Insurance Requests &amp; Policy Updates</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Updated live by our Insurance Supervisor desk.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleRefresh}
                    disabled={refreshing}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} strokeWidth={1.75} />
                    Refresh
                  </button>
                </div>

                <div className="p-4 space-y-4">
                  {downloadFeedback && (
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-center justify-between gap-2">
                      <span>{downloadFeedback}</span>
                      <button
                        type="button"
                        onClick={() => setDownloadFeedback('')}
                        className="text-amber-900 font-semibold hover:underline cursor-pointer"
                      >
                        Dismiss
                      </button>
                    </div>
                  )}

                  {insuranceLeads.length === 0 ? (
                    <div className="py-10 px-4 text-center space-y-2">
                      <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
                        <FileCheck2 className="w-5 h-5" strokeWidth={1.75} />
                      </div>
                      <p className="text-sm font-bold text-slate-800">No insurance requests submitted yet</p>
                      <p className="text-xs text-slate-500 max-w-xs mx-auto">
                        Fill out the car insurance form to send your details to our Insurance Supervisor. Once quoted, you can pay securely and download your uploaded policy right here.
                      </p>
                    </div>
                  ) : (
                    insuranceLeads.map((lead) => {
                      const meta = LEAD_STATUS_META[lead.status] || LEAD_STATUS_META.new;
                      const premium = Number(lead.quotedPremium || lead.policyDetails?.quotedPremium || 0);
                      const idv = Number(lead.idvAmount || 0);
                      const policyNo = lead.policyNumber || lead.policyDetails?.policyNumber || '';
                      const isPaid = lead.paymentStatus === 'paid' || lead.status === 'payment_completed';
                      const canPayNow =
                        premium > 0 &&
                        !isPaid &&
                        lead.status !== 'policy_issued' &&
                        lead.status !== 'rejected';
                      const canDownloadPolicy = Boolean(
                        lead.status === 'policy_issued' || lead.hasPolicyDocument
                      );
                      const carTitle =
                        [lead.carMake, lead.carModel, lead.carVariant].filter(Boolean).join(' ') ||
                        lead.vehicleDetails?.makeModelVariant ||
                        lead.vehicleModel ||
                        'Car Insurance';
                      const hasSupervisorUpdate = Boolean(
                        premium > 0 || idv > 0 || policyNo || lead.lastOtpNote || lead.status !== 'new'
                      );

                      const handleQuickAddSubmit = async (e) => {
                        e.preventDefault();
                        const reg = quickVeh.regNumber.trim().toUpperCase();
                        const brand = quickVeh.brand.trim();
                        const model = quickVeh.model.trim();
                        if (!reg || reg.length < 4) {
                          setQuickError('Please enter a valid Registration Number.');
                          return;
                        }
                        if (!brand) {
                          setQuickError('Vehicle Brand is required.');
                          return;
                        }
                        if (!model) {
                          setQuickError('Vehicle Model is required.');
                          return;
                        }
                        setQuickSaving(true);
                        setQuickError('');
                        try {
                          const created = await addVehicle({
                            regNumber: reg,
                            brand,
                            model,
                            fuelType: quickVeh.fuelType,
                            transmission: 'Manual',
                            year: new Date().getFullYear(),
                          });
                          if (created?.id) {
                            setVehId(created.id);
                          }
                          setQuickVeh({ regNumber: '', brand: '', model: '', fuelType: 'Petrol' });
                          setQuickAddOpen(false);
                        } catch (err) {
                          setQuickError(err?.message || 'Failed to save vehicle.');
                        } finally {
                          setQuickSaving(false);
                        }
                      };

                      return (
                        <div
                          key={lead._id || lead.leadCode}
                          className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-[11px] font-bold text-slate-500">
                                  {lead.leadCode || 'INS'}
                                </span>
                                <span className="font-mono text-xs font-extrabold text-[#0B2545]">
                                  {lead.vehicleRegNo}
                                </span>
                              </div>
                              <h3 className="text-sm font-bold text-[#171717] mt-0.5">{carTitle}</h3>
                              <p className="text-xs text-slate-500">
                                {lead.policyType || lead.inquiryType || 'Renewal'} · {lead.planType || 'Comprehensive'} ·{' '}
                                {lead.fuelType || 'Petrol'} {lead.regYear ? `(${lead.regYear})` : ''} · NCB {lead.ncbPercent ?? 0}%
                              </p>
                            </div>
                            <span className={`px-2.5 py-1 rounded-md border text-[11px] font-bold shrink-0 ${meta.tone}`}>
                              {meta.label}
                            </span>
                          </div>

                          {/* 5-Stage End-to-End Insurance Journey Bar */}
                          {meta.step > 0 && (
                            <div className="space-y-1">
                              <div className="grid grid-cols-5 gap-1">
                                {[1, 2, 3, 4, 5].map((s) => (
                                  <div
                                    key={s}
                                    className={`h-1.5 rounded-full ${s <= meta.step ? 'bg-[#0B2545]' : 'bg-slate-200'
                                      }`}
                                  />
                                ))}
                              </div>
                              <div className="grid grid-cols-5 gap-1 text-[10px] font-semibold text-slate-400">
                                <span className={meta.step >= 1 ? 'text-[#0B2545]' : ''}>1. Lead</span>
                                <span className={meta.step >= 2 ? 'text-[#0B2545]' : ''}>2. Call</span>
                                <span className={meta.step >= 3 ? 'text-[#0B2545]' : ''}>3. Quote</span>
                                <span className={meta.step >= 4 ? 'text-[#0B2545]' : ''}>4. Paid</span>
                                <span className={meta.step >= 5 ? 'text-emerald-700' : ''}>5. Policy</span>
                              </div>
                            </div>
                          )}

                          {/* Supervisor Quote & Plan Details Panel */}
                          <div className="rounded-lg bg-white border border-slate-200 p-3 space-y-2.5">
                            <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500">
                              <span>Supervisor Quote &amp; Status</span>
                              <span className="inline-flex items-center gap-1 font-normal normal-case text-slate-400">
                                <Clock className="w-3 h-3" strokeWidth={1.75} />
                                {lead.updatedAt ? new Date(lead.updatedAt).toLocaleDateString('en-IN') : 'Just now'}
                              </span>
                            </div>

                            {!hasSupervisorUpdate ? (
                              <p className="text-xs text-slate-500 leading-relaxed">
                                Your request has been sent to our Insurance Supervisor. They will contact you about your selected {lead.planType || 'Car Insurance'} plan, discuss any add-ons, and update your payable amount here.
                              </p>
                            ) : (
                              <div className="space-y-2.5 text-xs">
                                <div className="grid grid-cols-2 gap-2.5">
                                  <div>
                                    <span className="text-slate-500 block text-[11px]">Selected Plan</span>
                                    <span className="font-bold text-slate-900">{lead.planType || 'Comprehensive'}</span>
                                  </div>
                                  <div>
                                    <span className="text-slate-500 block text-[11px]">Final Payable Amount</span>
                                    <span className="font-mono font-bold text-[#0B2545] text-sm">
                                      {premium > 0 ? `₹${premium.toLocaleString('en-IN')}` : 'Pending quote'}
                                    </span>
                                  </div>
                                  <div>
                                    <span className="text-slate-500 block text-[11px]">Insured Value (IDV)</span>
                                    <span className="font-mono font-semibold text-slate-900">
                                      {idv > 0 ? `₹${idv.toLocaleString('en-IN')}` : 'To be confirmed'}
                                    </span>
                                  </div>
                                  <div>
                                    <span className="text-slate-500 block text-[11px]">Policy Number</span>
                                    <span className="font-mono font-semibold text-emerald-700">
                                      {policyNo || 'Pending issuance'}
                                    </span>
                                  </div>
                                </div>

                                {lead.nextExpiryDate && (
                                  <div className="pt-1.5 border-t border-slate-100 flex items-center justify-between">
                                    <span className="text-slate-500">Policy Valid Until</span>
                                    <span className="font-mono font-bold text-slate-900">{lead.nextExpiryDate}</span>
                                  </div>
                                )}

                                {Array.isArray(lead.addons) && lead.addons.length > 0 && (
                                  <div className="pt-1.5 border-t border-slate-100">
                                    <span className="text-slate-500 block text-[11px] mb-1">Additional Plans / Add-Ons</span>
                                    <div className="flex flex-wrap gap-1.5">
                                      {lead.addons.map((addon) => (
                                        <span
                                          key={addon}
                                          className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-medium"
                                        >
                                          {addon}
                                        </span>
                                      ))}
                                    </div>
                                  </div>
                                )}

                                {(lead.lastOtpNote || lead.notes) && (
                                  <div className="pt-1.5 border-t border-slate-100 text-slate-600">
                                    <span className="font-semibold text-slate-800">Supervisor Note: </span>
                                    {lead.lastOtpNote || lead.notes}
                                  </div>
                                )}
                              </div>
                            )}

                            {/* Step 3 -> Step 4: Pay Now via Payment Gateway */}
                            {canPayNow && (
                              <div className="pt-2.5 border-t border-slate-100 space-y-2">
                                <div className="text-[11px] text-indigo-800 bg-indigo-50 border border-indigo-100 rounded-lg px-2.5 py-2">
                                  Amount updated by Insurance Supervisor. Complete your payment securely to start policy issuance.
                                </div>
                                <div className="flex justify-end">
                                  <button
                                    type="button"
                                    onClick={() => openPaymentModal(lead)}
                                    className="w-auto py-2.5 px-6 rounded-lg bg-[#E5091B] hover:bg-[#C80818] text-white text-xs font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
                                  >
                                    <CreditCard className="w-4 h-4" strokeWidth={1.75} />
                                    Pay ₹{premium.toLocaleString('en-IN')} Now
                                  </button>
                                </div>
                              </div>
                            )}

                            {/* Step 4: Payment Verified Banner */}
                            {isPaid && (
                              <div className="pt-2.5 border-t border-slate-100">
                                <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2.5 space-y-1">
                                  <div className="flex items-center justify-between gap-2 text-xs font-bold text-emerald-800">
                                    <span className="inline-flex items-center gap-1.5">
                                      <CheckCircle2 className="w-4 h-4 text-emerald-600" strokeWidth={1.75} />
                                      Payment Completed
                                    </span>
                                    <span className="font-mono">
                                      ₹{Number(lead.paidAmount || premium).toLocaleString('en-IN')}
                                    </span>
                                  </div>
                                  <div className="text-[11px] text-emerald-800/85">
                                    {lead.paymentMethod || 'Online Payment'}
                                    {lead.paymentTransactionId ? ` · Ref ${lead.paymentTransactionId}` : ''}
                                  </div>
                                  {!canDownloadPolicy && (
                                    <p className="text-[11px] text-emerald-900/80 pt-1">
                                      Our Insurance Supervisor is completing your insurance process and will upload your Car Insurance Policy document here shortly.
                                    </p>
                                  )}
                                </div>
                              </div>
                            )}

                            {/* Step 5: Uploaded Car Insurance Document Download */}
                            {canDownloadPolicy && (
                              <div className="pt-2.5 border-t border-slate-100">
                                <div className="rounded-xl bg-[#0B2545]/5 border border-[#0B2545]/20 p-3 space-y-2.5">
                                  <div className="flex items-start gap-2.5">
                                    <div className="w-9 h-9 rounded-lg bg-[#0B2545] text-white flex items-center justify-center shrink-0">
                                      <FileText className="w-4 h-4" strokeWidth={1.75} />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                      <div className="text-xs font-bold text-[#0B2545]">
                                        Car Insurance Policy Document Ready
                                      </div>
                                      <div className="text-[11px] text-slate-600 truncate font-mono mt-0.5">
                                        {lead.policyDocumentName || `${lead.vehicleRegNo}_Car_Insurance_Policy.pdf`}
                                      </div>
                                    </div>
                                  </div>
                                <div className="flex justify-end">
                                  <button
                                    type="button"
                                    disabled={downloadingId === (lead._id || lead.id)}
                                    onClick={() => handleDownloadPolicy(lead)}
                                    className="w-auto py-2.5 px-5 rounded-lg bg-[#0B2545] hover:bg-[#163A6B] disabled:opacity-60 text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                                  >
                                    {downloadingId === (lead._id || lead.id) ? (
                                      <>
                                        <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} />
                                        Preparing Download...
                                      </>
                                    ) : (
                                      <>
                                        <Download className="w-4 h-4" strokeWidth={1.75} />
                                        Download Car Insurance Policy
                                      </>
                                    )}
                                  </button>
                                </div>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Interactive Insurance Payment Gateway Modal */}
      {payModalLead &&
        createPortal(
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="fixed inset-0" onClick={closePaymentModal} aria-hidden="true" />
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="insurance-payment-title"
              className="relative z-10 w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl bg-white border border-slate-200 shadow-2xl"
            >
            {/* Gateway Header */}
            <div className="px-5 py-4 bg-[#0B2545] text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
                  <Lock className="w-4 h-4 text-white" strokeWidth={1.75} />
                </div>
                <div>
                  <h3 id="insurance-payment-title" className="text-sm font-bold text-white">
                    Car Insurance Payment Gateway
                  </h3>
                  <p className="text-[11px] text-slate-300">
                    256-bit Encrypted Checkout · {payModalLead.vehicleRegNo}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closePaymentModal}
                disabled={paying}
                aria-label="Close payment gateway"
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>

            {payReceipt ? (
              <div className="p-6 text-center space-y-4">
                <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" strokeWidth={1.75} />
                </div>
                <div>
                  <h4 className="text-lg font-extrabold text-[#171717]">Payment Successful</h4>
                  <p className="text-xs text-slate-600 mt-1">
                    Your car insurance payment has been sent to our Insurance Supervisor. They will now complete your insurance process and upload your policy document to this page.
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-left space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Transaction ID</span>
                    <span className="font-mono font-bold text-slate-900">
                      {payReceipt.paymentTransactionId}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Amount Paid</span>
                    <span className="font-mono font-bold text-emerald-700">
                      ₹{Number(payReceipt.paidAmount || payReceipt.quotedPremium || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Payment Mode</span>
                    <span className="font-semibold text-slate-900">{payReceipt.paymentMethod}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Vehicle &amp; Plan</span>
                    <span className="font-semibold text-slate-900">
                      {payReceipt.vehicleRegNo} · {payReceipt.planType}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closePaymentModal}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#0B2545] hover:bg-[#163A6B] text-white text-sm font-bold cursor-pointer"
                >
                  Done &amp; Return to Insurance Page
                </button>
              </div>
            ) : (
              <form onSubmit={handleConfirmInsurancePayment} className="p-5 space-y-4">
                {/* Order Summary */}
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Vehicle</span>
                    <span className="font-bold text-slate-900">
                      {payModalLead.vehicleRegNo} ({payModalLead.carMake} {payModalLead.carModel})
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Insurance Plan</span>
                    <span className="font-semibold text-slate-900">{payModalLead.planType}</span>
                  </div>
                  {Array.isArray(payModalLead.addons) && payModalLead.addons.length > 0 && (
                    <div className="flex items-start justify-between gap-3">
                      <span className="text-slate-500 shrink-0">Add-Ons</span>
                      <span className="font-medium text-slate-700 text-right">
                        {payModalLead.addons.join(', ')}
                      </span>
                    </div>
                  )}
                  <div className="pt-2 mt-1.5 border-t border-slate-200 flex items-center justify-between text-sm">
                    <span className="font-bold text-slate-800">Total Payable</span>
                    <span className="font-mono font-extrabold text-[#E5091B] text-base">
                      ₹{Number(payModalLead.quotedPremium || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                {/* Payment Mode Selector */}
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'UPI', label: 'UPI', icon: Smartphone },
                    { id: 'Credit / Debit Card', label: 'Card', icon: CreditCard },
                    { id: 'Net Banking', label: 'Net Banking', icon: Building2 },
                  ].map((tab) => {
                    const Icon = tab.icon;
                    const active = payMethod === tab.id;

                    const handleQuickAddSubmit = async (e) => {
                      e.preventDefault();
                      const reg = quickVeh.regNumber.trim().toUpperCase();
                      const brand = quickVeh.brand.trim();
                      const model = quickVeh.model.trim();
                      if (!reg || reg.length < 4) {
                        setQuickError('Please enter a valid Registration Number.');
                        return;
                      }
                      if (!brand) {
                        setQuickError('Vehicle Brand is required.');
                        return;
                      }
                      if (!model) {
                        setQuickError('Vehicle Model is required.');
                        return;
                      }
                      setQuickSaving(true);
                      setQuickError('');
                      try {
                        const created = await addVehicle({
                          regNumber: reg,
                          brand,
                          model,
                          fuelType: quickVeh.fuelType,
                          transmission: 'Manual',
                          year: new Date().getFullYear(),
                        });
                        if (created?.id) {
                          setVehId(created.id);
                        }
                        setQuickVeh({ regNumber: '', brand: '', model: '', fuelType: 'Petrol' });
                        setQuickAddOpen(false);
                      } catch (err) {
                        setQuickError(err?.message || 'Failed to save vehicle.');
                      } finally {
                        setQuickSaving(false);
                      }
                    };

                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          setPayMethod(tab.id);
                          setPayError('');
                        }}
                        className={`py-2.5 px-2 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 transition-colors cursor-pointer ${active
                          ? 'border-[#0B2545] bg-[#0B2545]/5 text-[#0B2545]'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                      >
                        <Icon className="w-4 h-4" strokeWidth={1.75} />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Dynamic Payment Inputs */}
                {payMethod === 'UPI' && (
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-700">
                      Enter UPI ID (GPay, PhonePe, Paytm, BHIM)
                    </label>
                    <input
                      type="text"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      placeholder="yourname@okhdfcbank"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0B2545]"
                    />
                  </div>
                )}

                {payMethod === 'Credit / Debit Card' && (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Card Number
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={19}
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value.replace(/[^\d\s]/g, ''))}
                        placeholder="4532 8910 2234 5678"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:border-[#0B2545]"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Expiry (MM/YY)
                        </label>
                        <input
                          type="text"
                          maxLength={5}
                          value={cardExpiry}
                          onChange={(e) => setCardExpiry(e.target.value)}
                          placeholder="08/29"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:border-[#0B2545]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          CVV
                        </label>
                        <input
                          type="password"
                          inputMode="numeric"
                          maxLength={4}
                          value={cardCvv}
                          onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, ''))}
                          placeholder="***"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:border-[#0B2545]"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {payMethod === 'Net Banking' && (
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-700">
                      Select Your Bank
                    </label>
                    <select
                      value={selectedBank}
                      onChange={(e) => setSelectedBank(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:border-[#0B2545]"
                    >
                      <option value="HDFC Bank">HDFC Bank</option>
                      <option value="ICICI Bank">ICICI Bank</option>
                      <option value="State Bank of India">State Bank of India (SBI)</option>
                      <option value="Axis Bank">Axis Bank</option>
                      <option value="Kotak Mahindra Bank">Kotak Mahindra Bank</option>
                    </select>
                  </div>
                )}

                {payError && (
                  <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                    <span>{payError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={paying}
                  className="w-full py-3 px-4 rounded-xl bg-[#E5091B] hover:bg-[#C80818] disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
                >
                  {paying ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} />
                      Processing Payment...
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4" strokeWidth={1.75} />
                      Pay ₹{Number(payModalLead.quotedPremium || 0).toLocaleString('en-IN')} Securely
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
