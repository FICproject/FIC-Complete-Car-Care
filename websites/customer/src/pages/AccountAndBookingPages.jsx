import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useParams, useSearchParams, useLocation } from 'react-router-dom';
import {
  Car,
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
  Trash2,
  Star,
  AlertTriangle,
  Circle,
  Printer,
  Download,
  LogOut,
  Shield,
} from 'lucide-react';
import { useCustomer } from '../context/CustomerContext';
import InsuranceApplicationForm from '../components/InsuranceApplicationForm';
import { SERVICES_CATALOG, SERVICE_CENTERS, TRACKING_STAGES, INITIAL_CUSTOMER_POLICIES, INSURANCE_CATALOG } from '../data/mockData';

export function LoginPage() {
  const { login } = useCustomer();
  const navigate = useNavigate();
  const location = useLocation();
  const returnTo = location.state?.from || sessionStorage.getItem('cccp_return_to') || '/dashboard';
  const redirectMsg = location.state?.message;
  const [identifier, setIdentifier] = useState('aarav.sharma@example.com');
  const [password, setPassword] = useState('Password@123');
  const [show, setShow] = useState(false);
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
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-8 shadow-xl space-y-4 animate-dropdown">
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
                  <p className="font-semibold">Password reset link sent to {forgotEmail} (demo).</p>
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
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  login(identifier);
                  sessionStorage.removeItem('cccp_return_to');
                  navigate(returnTo, { replace: true });
                }}
                className="space-y-4"
              >
                <input value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder="Email or Mobile" className="w-full px-4 py-2.5 rounded-xl border text-sm" />
                <div className="relative">
                  <input type={show ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} className="w-full px-4 py-2.5 rounded-xl border text-sm pr-10" />
                  <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                    {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <div className="flex justify-end text-xs">
                  <button type="button" onClick={() => setShowForgot(true)} className="text-[#E5091B] font-semibold">
                    Forgot Password?
                  </button>
                </div>
                <button type="submit" className="w-full py-3 rounded-xl bg-[#E5091B] hover:bg-[#C80818] text-white font-semibold text-sm shadow-md">Login</button>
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
  const [form, setForm] = useState({ name: '', email: '', mobile: '', password: '', confirm: '', terms: false });
  return (
    <div className="min-h-[calc(100vh-4rem)] grid lg:grid-cols-2 bg-[#F5F5F5]">
      {/* Left Automotive Visual */}
      <div className="relative bg-[#171717] text-white flex flex-col justify-end p-8 sm:p-12 min-h-[280px] lg:min-h-full overflow-hidden">
        <img
          src="https://images.unsplash.com/photo-1530046339160-ce3e530c7d2f?auto=format&fit=crop&w=1200&q=80"
          alt="Technician inspecting vehicle"
          className="absolute inset-0 w-full h-full object-cover opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#171717] via-[#171717]/70 to-transparent" />
        <div className="relative z-10 max-w-md space-y-3 animate-page-enter">
          <span className="inline-block px-3 py-1 rounded-full bg-white/15 border border-white/20 text-red-300 text-[11px] font-bold uppercase tracking-widest">
            Join CCCP
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold leading-tight">
            Create Your <span className="text-[#E5091B]">Car Care</span> Account
          </h2>
          <p className="text-sm text-slate-200 border-l-2 border-[#E5091B] pl-3">
            Your Car, Our Care. Always at Your Service.
          </p>
        </div>
      </div>

      {/* Right Existing Registration Form */}
      <div className="flex flex-col items-center justify-center p-6 sm:p-12">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-8 shadow-xl space-y-4">
          <h1 className="text-2xl font-extrabold text-[#171717] text-center">Create Account</h1>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!form.terms || form.password !== form.confirm) return;
              register(form);
              sessionStorage.removeItem('cccp_return_to');
              navigate(returnTo, { replace: true });
            }}
            className="space-y-3"
          >
            <input required placeholder="Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-4 py-2.5 rounded-xl border text-sm" />
            <input required type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-4 py-2.5 rounded-xl border text-sm" />
            <input required placeholder="Mobile Number" value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className="w-full px-4 py-2.5 rounded-xl border text-sm" />
            <input required type="password" placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="w-full px-4 py-2.5 rounded-xl border text-sm" />
            <input required type="password" placeholder="Confirm Password" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} className="w-full px-4 py-2.5 rounded-xl border text-sm" />
            <label className="flex items-center gap-2 text-xs text-slate-600">
              <input type="checkbox" checked={form.terms} onChange={(e) => setForm({ ...form, terms: e.target.checked })} /> I accept Terms & Conditions
            </label>
            <button type="submit" className="w-full py-3 rounded-xl bg-[#E5091B] hover:bg-[#C80818] text-white font-semibold text-sm shadow-md">Register</button>
          </form>
          <p className="text-center text-xs text-slate-500">Already have an account? <Link to="/login" className="font-semibold text-[#171717]">Login</Link></p>
        </div>
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const [done, setDone] = useState(false);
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
  return (
    <div className="bg-[#F5F5F5] min-h-screen py-10">
      <div className="w-full px-4 sm:px-6 lg:px-8 space-y-6">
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
  const { customer, vehicles, updateProfile } = useCustomer();
  const [name, setName] = useState(customer.name);
  const [address, setAddress] = useState(customer.address);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setAddress(customer.address || '');
  }, [customer.address]);

  return (
    <div className="bg-[#F5F5F5] min-h-screen py-10">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="bg-white rounded-2xl border border-[#EBEBEB] p-6 sm:p-8 space-y-4">
          <h1 className="text-2xl font-extrabold text-[#171717]">My Profile</h1>
          {saved && <p className="text-sm text-emerald-600 font-semibold">Profile saved!</p>}
          <input value={name} onChange={(e) => setName(e.target.value)} className="w-full px-4 py-2.5 rounded-xl border text-sm" />
          <input disabled value={customer.email} className="w-full px-4 py-2.5 rounded-xl border text-sm bg-[#F5F5F5]" />
          <textarea rows={2} value={address} onChange={(e) => setAddress(e.target.value)} className="w-full px-4 py-2.5 rounded-xl border text-sm" />
          <button onClick={() => { updateProfile({ name, address }); setSaved(true); }} className="px-5 py-2.5 rounded-xl bg-[#E5091B] text-white text-sm font-semibold">Save Changes</button>
        </div>

        {/* My Vehicles Section */}
        <div className="bg-white rounded-2xl border border-[#EBEBEB] p-6 sm:p-8 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-extrabold text-[#171717]">My Vehicles</h2>
              <p className="text-xs text-[#666666] mt-0.5">
                Registered vehicles linked to your CCCP account.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                to="/vehicles"
                className="px-4 py-2 rounded-xl border border-[#E5E5E5] text-xs font-semibold text-[#171717] hover:bg-[#F5F5F5]"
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
  );
}

export function VehiclesPage() {
  const { vehicles, addVehicle, deleteVehicle } = useCustomer();
  const [searchParams] = useSearchParams();
  const [showAdd, setShowAdd] = useState(searchParams.get('add') === 'true');
  const [form, setForm] = useState({ regNumber: '', brand: '', model: '', year: 2023, fuelType: 'Petrol', transmission: 'Manual' });
  return (
    <div className="bg-[#F5F5F5] min-h-screen py-10">
      <div className="w-full px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-extrabold text-[#171717]">My Vehicles</h1>
          <button onClick={() => setShowAdd((s) => !s)} className="inline-flex items-center gap-1 px-4 py-2.5 rounded-xl bg-[#E5091B] text-white text-sm font-semibold"><Plus className="w-4 h-4" /> Add Vehicle</button>
        </div>
        {showAdd && (
          <form onSubmit={(e) => { e.preventDefault(); addVehicle(form); setShowAdd(false); }} className="bg-white p-6 rounded-2xl border grid sm:grid-cols-3 gap-4">
            <input required placeholder="Reg Number" value={form.regNumber} onChange={(e) => setForm({ ...form, regNumber: e.target.value.toUpperCase() })} className="px-3 py-2 rounded-xl border text-sm" />
            <input required placeholder="Brand" value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
            <input required placeholder="Model" value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
            <button type="submit" className="sm:col-span-3 w-fit px-5 py-2 rounded-xl bg-[#171717] text-white text-xs font-semibold">Save Vehicle</button>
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
  const { vehicles, createBooking, selectedCenterId } = useCustomer();
  const [step, setStep] = useState(1);
  const [vehId, setVehId] = useState(vehicles[0]?.id || '');
  const [srvIds, setSrvIds] = useState(['srv-1']);
  const [ctrId, setCtrId] = useState(selectedCenterId || SERVICE_CENTERS[0].id);
  const [date, setDate] = useState('2026-12-12');
  const [slot, setSlot] = useState('10:00 AM - 11:00 AM');
  const [notes, setNotes] = useState('');
  const [confirmed, setConfirmed] = useState(null);

  const selectedServices = SERVICES_CATALOG.filter((s) => srvIds.includes(s.id));
  const charges = selectedServices.reduce((s, x) => s + x.price, 0);
  const taxes = Math.round(charges * 0.18);
  const totalAmount = charges + taxes;

  const stepLabels = ['Vehicle', 'Services', 'Center', 'Schedule', 'Details', 'Summary', 'Done'];

  return (
    <div className="bg-[#F5F5F5] min-h-screen py-8 px-4 flex justify-center">
      <div className="w-full max-w-[820px] min-h-[680px] flex flex-col items-center">
        <div className="w-full max-w-[750px] flex-1 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h1 className="text-2xl font-extrabold text-[#171717]">Book a Car Service</h1>
                <p className="text-xs text-slate-500 mt-0.5">Step {step} of 7 — {stepLabels[step - 1]}</p>
              </div>
              <span className="text-xs font-bold text-[#E5091B] bg-red-50 px-3 py-1 rounded-full">
                {Math.round((step / 7) * 100)}%
              </span>
            </div>

            {/* Progress Bar */}
            <div className="grid grid-cols-7 gap-2">
              {stepLabels.map((label, idx) => {
                const num = idx + 1;
                const active = step === num;
                const done = step > num;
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
          <div className="grid sm:grid-cols-2 gap-4 pt-2">
            {vehicles.map((v) => (
              <button key={v.id} onClick={() => setVehId(v.id)} className={`p-4 rounded-xl border text-left transition-all ${vehId === v.id ? 'border-[#E5091B] bg-red-50/60 ring-1 ring-red-200' : 'border-slate-200 hover:border-slate-300'}`}>
                <p className="font-bold text-base text-[#171717]">{v.brand} {v.model}</p>
                <p className="text-xs font-mono text-slate-500 mt-1">{v.regNumber}</p>
                <p className="text-xs text-slate-400 mt-1">{v.fuelType} • {v.year}</p>
              </button>
            ))}
          </div>
        )}
        {step === 2 && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5 pt-2">
            {SERVICES_CATALOG.map((s) => (
              <button key={s.id} onClick={() => setSrvIds((p) => (p.includes(s.id) ? p.filter((x) => x !== s.id) : [...p, s.id]))} className={`p-4 rounded-xl border flex flex-col justify-between text-left transition-all ${srvIds.includes(s.id) ? 'border-[#E5091B] bg-red-50/60 ring-1 ring-red-200' : 'border-slate-200 hover:border-slate-300'}`}>
                <span className="font-semibold text-sm text-[#171717]">{s.name}</span>
                <span className="font-bold text-sm text-[#E5091B] mt-2">₹{s.price.toLocaleString()}</span>
              </button>
            ))}
          </div>
        )}
        {step === 3 && (
          <div className="grid sm:grid-cols-2 gap-4 pt-2">
            {SERVICE_CENTERS.map((c) => (
              <button key={c.id} onClick={() => setCtrId(c.id)} className={`p-4 rounded-xl border text-left transition-all ${ctrId === c.id ? 'border-[#E5091B] bg-red-50/60 ring-1 ring-red-200' : 'border-slate-200 hover:border-slate-300'}`}>
                <p className="font-bold text-base text-[#171717]">{c.name}</p>
                <p className="text-xs text-slate-500 mt-1">{c.city} • {c.pincode}</p>
                <p className="text-xs text-slate-400 mt-1">{c.hours}</p>
              </button>
            ))}
          </div>
        )}
        {step === 4 && (
          <div className="grid sm:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Appointment Date</label>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full px-4 py-3 rounded-xl border text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Time Slot</label>
              <select value={slot} onChange={(e) => setSlot(e.target.value)} className="w-full px-4 py-3 rounded-xl border text-sm">
                <option>09:00 AM - 10:00 AM</option><option>10:00 AM - 11:00 AM</option><option>02:00 PM - 03:00 PM</option>
              </select>
            </div>
          </div>
        )}
        {step === 5 && <textarea rows={6} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Describe vehicle issues or special instructions..." className="w-full p-4 rounded-xl border text-sm mt-2" />}
        {step === 6 && (
          <div className="p-5 rounded-xl bg-[#F5F5F5] border border-slate-200 space-y-3 text-sm mt-2">
            <p><strong>Date & Slot:</strong> {date} • {slot}</p>
            <p><strong>Services:</strong> {selectedServices.map((s) => s.name).join(', ')}</p>
            <p className="text-lg font-extrabold text-[#171717] pt-2 border-t border-slate-200">Total (incl. GST): ₹{totalAmount.toLocaleString()}</p>
          </div>
        )}
        {step === 7 && confirmed && (
          <div className="text-center py-4 space-y-2.5">
            <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
            <h2 className="text-xl font-bold text-[#171717]">Booking Confirmed! ({confirmed.id})</h2>
            <Link to="/bookings" className="inline-block px-5 py-2 rounded-xl bg-[#171717] text-white text-xs font-semibold">View My Bookings</Link>
          </div>
        )}
        </div>
        {step < 7 && (
          <div className="flex justify-between pt-3 border-t border-slate-100">
            <button disabled={step === 1} onClick={() => setStep((s) => s - 1)} className="px-4 py-2 rounded-xl border text-xs font-semibold disabled:opacity-40"><ArrowLeft className="w-3.5 h-3.5 inline mr-1" /> Back</button>
            {step < 6 ? (
              <button onClick={() => setStep((s) => s + 1)} className="px-5 py-2 rounded-xl bg-[#171717] text-white text-xs font-semibold">Continue <ArrowRight className="w-3.5 h-3.5 inline ml-1" /></button>
            ) : (
              <button
                onClick={() => {
                  const v = vehicles.find((x) => x.id === vehId);
                  const c = SERVICE_CENTERS.find((x) => x.id === ctrId);
                  const bk = createBooking({ vehicleId: vehId, vehicleLabel: v ? `${v.brand} ${v.model} (${v.regNumber})` : 'Vehicle', services: selectedServices.map((s) => s.name), centerId: ctrId, centerName: c?.name || 'CCCP Hub', date, timeSlot: slot, notes, charges, discount: 0, taxes, totalAmount });
                  setConfirmed(bk);
                  setStep(7);
                }}
                className="px-5 py-2 rounded-xl bg-[#E5091B] text-white text-xs font-semibold"
              >
                Confirm Booking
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
  return (
    <div className="bg-[#F5F5F5] min-h-screen py-10">
      <div className="w-full px-4 space-y-4">
        <h1 className="text-3xl font-extrabold text-[#171717]">My Bookings</h1>
        {bookings.map((b) => (
          <div key={b.id} className="bg-white rounded-2xl border p-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <span className="font-mono text-xs font-bold text-[#171717]">{b.id}</span> <span className="px-2 py-0.5 rounded-full bg-red-50 text-[#E5091B] text-xs font-semibold">{b.status}</span>
              <h2 className="font-bold text-lg text-[#171717]">{b.vehicleLabel}</h2>
              <p className="text-xs text-slate-500">{b.services.join(', ')} • {b.centerName} • {b.date}</p>
            </div>
            <div className="flex gap-2">
              <Link to={`/bookings/${b.id}`} className="px-3.5 py-2 rounded-xl border text-xs font-semibold">Details</Link>
              <Link to={`/track?booking=${b.id}`} className="px-3.5 py-2 rounded-xl bg-[#171717] text-white text-xs font-semibold">Track</Link>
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
  const b = bookings.find((x) => x.id === id) || bookings[0];
  if (!b) return null;
  return (
    <div className="bg-[#F5F5F5] min-h-screen py-10">
      <div className="w-full px-4 bg-white rounded-2xl border p-8 space-y-4">
        <h1 className="text-2xl font-extrabold text-[#171717]">{b.id} — {b.vehicleLabel}</h1>
        <p className="text-sm text-slate-600">{b.services.join(', ')} • {b.centerName} • {b.date} ({b.timeSlot})</p>
        <p className="text-sm"><strong>Status:</strong> {b.status} • <strong>Payment:</strong> {b.paymentStatus} (₹{b.totalAmount})</p>
        {b.additionalRepairs?.map((rep) => (
          <div key={rep.id} className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex justify-between items-center">
            <div>
              <p className="font-bold text-sm">{rep.title} (₹{rep.estimatedCost})</p>
              <p className="text-xs text-slate-600">{rep.reason}</p>
            </div>
            {rep.status === 'Pending' ? (
              <div className="flex gap-2">
                <button onClick={() => handleAdditionalRepair(b.id, rep.id, 'Approved')} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold">Approve</button>
                <button onClick={() => handleAdditionalRepair(b.id, rep.id, 'Rejected')} className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold">Reject</button>
              </div>
            ) : (
              <span className="text-xs font-bold">{rep.status}</span>
            )}
          </div>
        ))}
        <div className="flex gap-3 pt-4">
          <Link to={`/payment/${b.id}`} className="px-4 py-2 rounded-xl bg-[#E5091B] text-white text-xs font-semibold">Pay Now (Demo)</Link>
          <button onClick={() => cancelBooking(b.id)} className="px-4 py-2 rounded-xl border border-red-200 text-red-600 text-xs font-semibold">Cancel Booking</button>
        </div>
      </div>
    </div>
  );
}

export function TrackServicePage() {
  const { bookings } = useCustomer();
  const [searchParams] = useSearchParams();
  const b = bookings.find((x) => x.id === searchParams.get('booking')) || bookings[0];
  return (
    <div className="bg-[#F5F5F5] min-h-screen py-10">
      <div className="w-full px-4 bg-white rounded-2xl border p-8 space-y-4">
        <h1 className="text-2xl font-extrabold text-[#171717]">Track Service — {b?.id}</h1>
        <div className="space-y-3 pt-2">
          {TRACKING_STAGES.map((st, idx) => (
            <div key={st} className="flex items-center gap-3">
              {idx < b.currentStageIndex ? <CheckCircle2 className="w-5 h-5 text-emerald-600" /> : idx === b.currentStageIndex ? <Wrench className="w-5 h-5 text-[#E5091B]" /> : <Circle className="w-5 h-5 text-slate-300" />}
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

export function InsuranceDetailsPage() {
  const { isAuthenticated, customer } = useCustomer();
  const [showAppForm, setShowAppForm] = useState(false);
  const appsKey = `cccp_insurance_apps_${customer?.email || 'guest'}`;
  const [submittedApps, setSubmittedApps] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(appsKey) || '[]');
    } catch {
      return [];
    }
  });

  if (!isAuthenticated) {
    return (
      <div className="bg-[#F5F5F5] min-h-screen py-12">
        <div className="w-full px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#E5091B]">Car Insurance Services</span>
              <h1 className="text-3xl font-extrabold text-[#171717] mt-1">Insurance Plans & Coverage</h1>
              <p className="text-sm text-slate-600 mt-1">Explore partner insurance providers, coverage options, and claim assistance.</p>
            </div>
            <div className="flex gap-3">
              <Link to="/contact" className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-[#171717]">
                Get Insurance Assistance
              </Link>
              <Link to="/login" className="px-4 py-2.5 rounded-xl bg-[#E5091B] text-white text-xs font-semibold">
                Login to View My Insurance
              </Link>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {INSURANCE_CATALOG.map((ins) => (
              <div key={ins.id} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
                <div>
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-red-50 text-[#E5091B] text-[11px] font-semibold mb-3">
                    {ins.badge}
                  </span>
                  <h2 className="text-lg font-bold text-[#171717]">{ins.name}</h2>
                  <p className="text-xs font-semibold text-slate-500 mt-1">{ins.provider}</p>
                  <p className="text-xs text-slate-600 mt-3">{ins.coverage}</p>
                  <ul className="mt-3 space-y-1.5 text-xs text-slate-700">
                    {ins.benefits.map((b) => (
                      <li key={b} className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" /> {b}
                      </li>
                    ))}
                  </ul>
                </div>
                <Link to="/login" className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-[#E5091B] hover:underline">
                  Login to View My Insurance <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#F5F5F5] min-h-screen py-10">
      <div className="w-full px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-neutral-900 via-neutral-800 to-red-950 text-white p-6 md:p-8 mb-6 shadow-md">
          {/* Decorative CSS-only glow accents */}
          <div className="pointer-events-none absolute -top-12 -right-12 w-48 h-48 rounded-full bg-red-600/20 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-14 left-1/3 w-56 h-56 rounded-full bg-red-600/15 blur-2xl" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-red-200 text-xs font-semibold">
                <Shield className="w-3.5 h-3.5" strokeWidth={1.75} />
                Instant Digital Policy & Zero Paperwork
              </span>
              <div>
                <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Insurance Details</h1>
                <p className="text-sm text-neutral-300 mt-1">
                  Policies associated with {customer.name}'s registered vehicles.
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5 pt-1">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-xs font-medium text-neutral-200">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  2 Active Policies
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-xs font-medium text-neutral-200">
                  <span className="w-2 h-2 rounded-full bg-amber-400" />
                  1 Expiring Soon
                </span>
              </div>
            </div>

            <div className="flex flex-col items-start md:items-end gap-1.5 shrink-0">
              <button
                onClick={() => setShowAppForm((v) => !v)}
                className="inline-flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white font-semibold px-5 py-3 rounded-xl shadow-md text-sm transition-colors"
              >
                {showAppForm ? 'Back to Insurance' : 'Apply for Insurance'}
                <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
              </button>
              {!showAppForm && (
                <span className="text-[11px] text-neutral-300 font-medium">Get Quote in 2 Mins →</span>
              )}
            </div>
          </div>
        </div>

        {showAppForm ? (
          <InsuranceApplicationForm
            onClose={() => setShowAppForm(false)}
            onSubmitted={(app) => setSubmittedApps((prev) => [app, ...prev])}
          />
        ) : (
          <>
            {submittedApps.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                <h2 className="text-lg font-extrabold text-[#171717]">Submitted Insurance Applications</h2>
                <div className="grid md:grid-cols-2 gap-4">
                  {submittedApps.map((app) => (
                    <div key={app.id} className="p-4 rounded-xl bg-[#FAFAFA] border border-[#EBEBEB] text-xs space-y-1">
                      <div className="flex justify-between items-center">
                        <span className="font-mono font-bold text-[#171717]">{app.id}</span>
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold">{app.status}</span>
                      </div>
                      <p className="font-bold text-sm text-[#171717]">{app.brand} {app.model} ({app.regNumber})</p>
                      <p className="text-[#555555]">{app.planLabel} • ₹{Number(app.totalPremium).toLocaleString('en-IN')}</p>
                      <p className="text-[#888888]">Submitted on {app.submittedDate}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid md:grid-cols-2 gap-6">
          {INITIAL_CUSTOMER_POLICIES.map((pol) => (
            <div key={pol.id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="font-mono text-xs font-bold text-slate-500">{pol.policyNumber}</span>
                  <h2 className="text-xl font-bold text-[#171717] mt-0.5">{pol.vehicleBrand} {pol.vehicleModel}</h2>
                  <p className="text-xs font-mono text-slate-500">{pol.vehicleReg}</p>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-bold ${pol.status === 'Active' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                  {pol.status}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs bg-[#F5F5F5] p-4 rounded-xl">
                <div><p className="text-slate-500">Provider</p><p className="font-bold text-[#171717]">{pol.provider}</p></div>
                <div><p className="text-slate-500">Policy Type</p><p className="font-bold text-[#171717]">{pol.policyType}</p></div>
                <div><p className="text-slate-500">Start Date</p><p className="font-semibold">{pol.startDate}</p></div>
                <div><p className="text-slate-500">Expiry Date</p><p className="font-semibold text-[#E5091B]">{pol.expiryDate}</p></div>
                <div><p className="text-slate-500">IDV</p><p className="font-bold">₹{pol.idv.toLocaleString()}</p></div>
                <div><p className="text-slate-500">Premium</p><p className="font-bold">₹{pol.premiumAmount.toLocaleString()}</p></div>
              </div>

              <div className="text-xs text-slate-600">
                <p><strong>Coverage:</strong> {pol.coverage}</p>
                {pol.claims.length > 0 && (
                  <p className="mt-1"><strong>Last Claim:</strong> {pol.claims[0].id} — {pol.claims[0].status} (₹{pol.claims[0].amount.toLocaleString()})</p>
                )}
              </div>

              <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                <button onClick={() => alert(`Viewing ${pol.documentName} (demo).`)} className="px-3.5 py-2 rounded-xl bg-[#171717] text-white text-xs font-semibold">
                  View Policy Document
                </button>
                <button onClick={() => alert(`Downloading ${pol.documentName} (demo).`)} className="px-3.5 py-2 rounded-xl border text-xs font-semibold">
                  Download Document
                </button>
                <Link to="/support" className="px-3.5 py-2 rounded-xl bg-[#E5091B] text-white text-xs font-semibold">
                  Renew Insurance
                </Link>
              </div>
            </div>
          ))}
        </div>
          </>
        )}
      </div>
    </div>
  );
}
