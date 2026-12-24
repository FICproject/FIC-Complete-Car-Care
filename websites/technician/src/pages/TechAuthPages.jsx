import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Wrench, Eye, EyeOff, CheckCircle2, Mail, Lock, Car, ArrowRight } from 'lucide-react';
import { useTech } from '../store/techStore';
import TechnicianRegistrationModal from '../components/TechnicianRegistrationModal';

export function TechLoginPage() {
  const { login, authError } = useTech();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const resetToken = searchParams.get('resetToken');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [show, setShow] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [forgotMode, setForgotMode] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotError, setForgotError] = useState('');
  const [sentToken, setSentToken] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [resetError, setResetError] = useState('');
  const [resetSuccess, setResetSuccess] = useState(false);
  const [showRegisterModal, setShowRegisterModal] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoginError('');
    setSubmitting(true);
    try {
      await login(identifier, password);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setLoginError(err?.message || 'Unable to sign in. Check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-[#F8FAFC]">
      {/* Left Hero Panel */}
      <div
        className="lg:col-span-7 relative bg-[#121A1D] text-white p-8 sm:p-12 flex flex-col justify-between overflow-hidden bg-cover bg-center min-h-[380px] lg:min-h-screen"
        style={{ backgroundImage: `url('${import.meta.env.BASE_URL}images/tech-bg.jpg')` }}
      >
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#121A1D]/95 via-[#121A1D]/70 to-[#109B76]/30" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#121A1D]/90 via-transparent to-[#121A1D]/60" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex items-center gap-2.5 bg-white/95 backdrop-blur-sm px-3.5 py-2 rounded-xl shadow-md">
            <Car className="w-6 h-6 text-[#121A1D]" strokeWidth={1.75} />
            <Wrench className="w-4 h-4 text-[#109B76] -ml-1.5" strokeWidth={2} />
            <div className="border-l border-slate-200 pl-2.5">
              <p className="text-sm font-bold text-[#121A1D] leading-none">Car Care</p>
              <p className="text-[11px] font-semibold text-[#109B76] leading-tight">Technician Portal</p>
            </div>
          </div>
        </div>

        <div className="relative z-10 my-10 max-w-lg space-y-4">
          <h2 className="text-3xl sm:text-5xl font-extrabold leading-tight tracking-tight">
            Power Your Skills <br />
            <span className="text-[#34D399]">Grow</span> Your Career
          </h2>
          <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-md">
            Manage your service jobs, track performance, and deliver trusted automotive care.
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap gap-3 border-t border-white/15 pt-5 text-xs font-semibold">
          <span className="px-3.5 py-2 rounded-xl bg-white/10 backdrop-blur-sm border border-white/15">
            View Bookings
          </span>
          <span className="px-3.5 py-2 rounded-xl bg-white/10 backdrop-blur-sm border border-white/15">
            Track Performance
          </span>
          <span className="px-3.5 py-2 rounded-xl bg-white/10 backdrop-blur-sm border border-white/15">
            Manage Services
          </span>
        </div>
      </div>

      {/* Right Login Card */}
      <div className="lg:col-span-5 flex items-center justify-center p-6 sm:p-10">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 shadow-xl p-8 sm:p-10">
          <div className="flex items-center justify-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-[#109B76] text-white flex items-center justify-center">
              <Wrench className="w-5 h-5" strokeWidth={1.75} />
            </div>
            <div className="text-left">
              <p className="text-base font-extrabold text-[#0F172A] leading-none">Car Care</p>
              <p className="text-xs font-semibold text-[#109B76] leading-tight mt-0.5">Technician Portal</p>
            </div>
          </div>

          <div className="text-center mb-6">
            <h1 className="text-2xl font-extrabold text-[#0F172A]">
              {resetToken ? 'Reset Your Password' : forgotMode ? 'Forgot Password?' : 'Welcome Back!'}
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              {resetToken
                ? 'Enter and confirm your new password below.'
                : forgotMode
                ? 'Enter your registered email address to receive a password reset link.'
                : 'Login to your technician account'}
            </p>
          </div>

          {resetToken ? (
            <div className="space-y-4">
              {resetError && (
                <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-medium">{resetError}</div>
              )}
              {resetSuccess ? (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
                  Your password has been reset successfully.
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setResetError('');
                    const raw = localStorage.getItem(TECH_RESET_KEY);
                    const saved = raw ? JSON.parse(raw) : null;
                    if (!saved || saved.token !== resetToken || saved.used || Date.now() > saved.expiresAt) {
                      setResetError('This reset link is invalid or has expired.');
                      return;
                    }
                    if (newPass.length < 6) {
                      setResetError('Password must be at least 6 characters.');
                      return;
                    }
                    if (newPass !== confirmPass) {
                      setResetError('New password and confirmation do not match.');
                      return;
                    }
                    localStorage.setItem(TECH_RESET_KEY, JSON.stringify({ ...saved, used: true }));
                    setResetSuccess(true);
                    setNewPass('');
                    setConfirmPass('');
                    setTimeout(() => {
                      setResetSuccess(false);
                      navigate('/login', { replace: true });
                    }, 1500);
                  }}
                  className="space-y-4"
                >
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
                    <input
                      type={show ? 'text' : 'password'}
                      required
                      value={newPass}
                      onChange={(e) => setNewPass(e.target.value)}
                      placeholder="New Password"
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#109B76]"
                    />
                    <button
                      type="button"
                      onClick={() => setShow((s) => !s)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
                    <input
                      type={show ? 'text' : 'password'}
                      required
                      value={confirmPass}
                      onChange={(e) => setConfirmPass(e.target.value)}
                      placeholder="Confirm New Password"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#109B76]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-[#109B76] to-[#136F5E] hover:opacity-95 text-white font-semibold text-sm shadow-md transition-opacity"
                  >
                    Reset Password
                  </button>
                </form>
              )}
              <div className="text-center">
                <button
                  type="button"
                  onClick={() => navigate('/login', { replace: true })}
                  className="text-xs font-semibold text-[#109B76] hover:underline"
                >
                  Back to Login
                </button>
              </div>
            </div>
          ) : forgotMode ? (
            <div className="space-y-4">
              {forgotError && (
                <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-medium">{forgotError}</div>
              )}
              {sentToken ? (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-3 text-xs text-emerald-800">
                  <p className="font-semibold">
                    Password reset link has been sent to your registered email address.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotMode(false);
                      setSentToken('');
                      navigate(`/login?resetToken=${sentToken}`);
                    }}
                    className="block w-full text-center py-2.5 rounded-xl bg-[#109B76] text-white font-semibold hover:bg-[#0d8565]"
                  >
                    Open Reset Password Link
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setForgotError('');
                    if (!forgotEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(forgotEmail)) {
                      setForgotError('Please enter a valid registered email address.');
                      return;
                    }
                    const token = `tech_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
                    localStorage.setItem(
                      TECH_RESET_KEY,
                      JSON.stringify({ token, email: forgotEmail.trim(), expiresAt: Date.now() + 15 * 60 * 1000, used: false })
                    );
                    setSentToken(token);
                  }}
                  className="space-y-4"
                >
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
                    <input
                      type="email"
                      required
                      placeholder="Registered Email Address"
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#109B76]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-[#109B76] to-[#136F5E] hover:opacity-95 text-white font-semibold text-sm shadow-md transition-opacity"
                  >
                    Send Reset Link
                  </button>
                </form>
              )}
              <div className="text-center">
                <button
                  type="button"
                  onClick={() => {
                    setForgotMode(false);
                    setForgotError('');
                    setSentToken('');
                  }}
                  className="text-xs font-semibold text-[#109B76] hover:underline"
                >
                  Back to Login
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {(loginError || authError) && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                  {loginError || authError}
                </div>
              )}
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
                <input
                  required
                  placeholder="Email ID / Mobile Number"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#109B76]"
                />
              </div>

              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
                <input
                  required
                  placeholder="Password"
                  type={show ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#109B76]"
                />
                <button
                  type="button"
                  onClick={() => setShow((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              <div className="flex items-center justify-between text-xs">
                <label className="flex items-center gap-2 text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-slate-300 text-[#109B76] focus:ring-[#109B76]"
                  />
                  Remember Me
                </label>
                <button
                  type="button"
                  onClick={() => setForgotMode(true)}
                  className="font-semibold text-[#109B76] hover:underline"
                >
                  Forgot Password?
                </button>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#109B76] to-[#136F5E] hover:opacity-95 disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-md transition-opacity"
              >
                {submitting ? 'Verifying...' : 'Login'} <ArrowRight className="w-4 h-4" strokeWidth={2} />
              </button>

              <p className="text-center text-[13px] text-[#64748B] pt-1">
                Don&apos;t have an account?{' '}
                <button
                  type="button"
                  onClick={() => setShowRegisterModal(true)}
                  className="font-bold text-[#0E8F68] hover:underline cursor-pointer"
                >
                  Register
                </button>
              </p>
            </form>
          )}
        </div>
      </div>
      {showRegisterModal && (
        <TechnicianRegistrationModal
          onClose={() => setShowRegisterModal(false)}
          onSuccess={() => {
            setShowRegisterModal(false);
            navigate('/dashboard', { replace: true });
          }}
        />
      )}
    </div>
  );
}

export function TechRegisterPage() {
  const { registerTech } = useTech();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    mobile: '',
    email: '',
    password: '',
    address: '',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '',
    category: 'Periodic & Engine Diagnostics',
    experience: '3 Years',
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    registerTech(form);
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen bg-slate-100 py-10 px-4">
      <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-slate-200 shadow-sm p-8">
        <h1 className="text-2xl font-extrabold text-[#0B1F3A] mb-1">Technician Registration</h1>
        <p className="text-xs text-slate-500 mb-6">Complete personal, professional, and document details for verification.</p>
        <form onSubmit={handleSubmit} className="grid sm:grid-cols-2 gap-4">
          <input required placeholder="Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="px-4 py-2.5 rounded-xl border text-sm" />
          <input required placeholder="Mobile Number" value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className="px-4 py-2.5 rounded-xl border text-sm" />
          <input required type="email" placeholder="Email Address" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="px-4 py-2.5 rounded-xl border text-sm" />
          <input required type="password" placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="px-4 py-2.5 rounded-xl border text-sm" />
          <input required placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="px-4 py-2.5 rounded-xl border text-sm" />
          <input required placeholder="PIN Code" value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })} className="px-4 py-2.5 rounded-xl border text-sm" />
          <input placeholder="Service Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="px-4 py-2.5 rounded-xl border text-sm" />
          <input placeholder="Experience (e.g. 5 Years)" value={form.experience} onChange={(e) => setForm({ ...form, experience: e.target.value })} className="px-4 py-2.5 rounded-xl border text-sm" />
          <button type="submit" className="sm:col-span-2 py-3 rounded-xl bg-orange-500 text-white font-semibold text-sm">
            Submit Registration & Documents
          </button>
        </form>
      </div>
    </div>
  );
}

const TECH_RESET_KEY = 'cccp_tech_reset_token_v1';

export function TechForgotPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sentToken, setSentToken] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Please enter a valid registered email address.');
      return;
    }
    const token = `tech_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(
      TECH_RESET_KEY,
      JSON.stringify({ token, email: email.trim(), expiresAt: Date.now() + 15 * 60 * 1000, used: false })
    );
    setSentToken(token);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 shadow-xl p-8 space-y-5">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-[#0F172A]">Forgot Password?</h1>
          <p className="text-xs text-slate-500 mt-1">
            Enter your registered email address to receive a password reset link.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-medium">{error}</div>
        )}

        {sentToken ? (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-3 text-xs text-emerald-800">
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              Password reset link has been sent to your registered email address.
            </div>
            <Link
              to={`/reset-password?token=${sentToken}`}
              className="block w-full text-center py-2.5 rounded-xl bg-[#109B76] text-white font-semibold hover:bg-[#0d8565]"
            >
              Open Reset Password Link
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Registered Email Address"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#109B76]"
              />
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#109B76] hover:bg-[#0d8565] text-white text-sm font-semibold"
            >
              Send Reset Link
            </button>
          </form>
        )}

        <div className="text-center">
          <Link to="/login" className="text-xs font-semibold text-[#109B76] hover:underline">
            Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
}

export function TechResetPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    const raw = localStorage.getItem(TECH_RESET_KEY);
    const saved = raw ? JSON.parse(raw) : null;
    if (!saved || saved.token !== token || saved.used || Date.now() > saved.expiresAt) {
      setError('This reset link is invalid or has expired.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirm) {
      setError('New password and confirmation do not match.');
      return;
    }
    localStorage.setItem(TECH_RESET_KEY, JSON.stringify({ ...saved, used: true }));
    setSuccess(true);
    setTimeout(() => navigate('/login'), 1800);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 shadow-xl p-8 space-y-5">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-[#0F172A]">Reset Password</h1>
          <p className="text-xs text-slate-500 mt-1">Create a new password for your technician account.</p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-medium">{error}</div>
        )}

        {success ? (
          <div className="p-4 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" /> Your password has been reset successfully. Redirecting to login...
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={show ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="New Password"
                className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
              <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={show ? 'text' : 'password'}
                required
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="Confirm New Password"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <button type="submit" className="w-full py-3 rounded-xl bg-[#109B76] hover:bg-[#0d8565] text-white text-sm font-semibold">
              Reset Password
            </button>
          </form>
        )}

        <div className="text-center">
          <Link to="/login" className="text-xs font-semibold text-[#109B76] hover:underline">
            Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
}
