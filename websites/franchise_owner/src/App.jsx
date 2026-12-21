import React, { useState } from 'react';
import { PartsStorePage } from './pages/PartsStorePage.jsx';
import { BrowserRouter, Routes, Route, Navigate, Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Building2,
  Eye,
  EyeOff,
  Car,
  Wrench,
  Mail,
  Lock,
  ArrowRight,
  Handshake,
  TrendingUp,
  Headphones,
  Award,
  Clock,
  CheckCircle2,
  XCircle,
  RefreshCw,
  AlertCircle,
  MapPin,
  ArrowLeft,
  ShieldCheck,
} from 'lucide-react';
import { FranchiseProvider, useFranchise } from './store/franchiseStore';
import FranchiseRegisterPage from './pages/FranchiseRegisterPage';
import { ServiceManagementPage } from './pages/ServiceManagementPage';
import { MembershipPlansPage } from './pages/MembershipPlansPage';
import FranchiseRegisterPageNew from './pages/FranchiseRegisterPage';
import FranchiseLayout from './components/FranchiseLayout';
import DashboardPage from './pages/DashboardPage';
import { ServiceBookingsPage, JobManagementPage } from './pages/BookingsAndJobsPages';
import {
  TechnicianManagementPage,
  ScheduleManagementPage,
  VehicleManagementPage,
  InventoryPage,
  ServiceReportsPage,
  CustomerManagementPage,
} from './pages/OperationsPages';
import {
  BillingPage,
  PaymentsPage,
  FinancePage,
  TechnicianPaymentsPage,
  ServiceCentresPage,
  ReviewsPage,
  AnalyticsPage,
  NotificationsPage,
  ProfilePage,
  SupportPage,
} from './pages/FinanceAndBusinessPages';
import {
  FranchiseForgotPasswordPage,
  FranchiseResetPasswordPage,
} from './pages/FranchisePasswordPages';
import {
  BookingsAndJobsHub,
  TechniciansHub,
  FinanceHub,
  ReportsAndAnalyticsHub,
  SettingsHub,
} from './pages/TabbedHubPages';
import EmergencyBookingsPage from './pages/EmergencyBookingsPage';

function FranchiseLoginPage() {
  const { isAuth, login } = useFranchise();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const resetToken = searchParams.get('resetToken');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('Password@123');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [applicationGate, setApplicationGate] = useState(null);
  const [lastCheckedAt, setLastCheckedAt] = useState('');
  const [forgotMode, setForgotMode] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotError, setForgotError] = useState('');
  const [sentToken, setSentToken] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [resetError, setResetError] = useState('');
  const [resetSuccess, setResetSuccess] = useState(false);

  if (isAuth) return <Navigate to="/franchise/dashboard" replace />;

  const authenticate = async (identifierValue, passwordValue) => {
    setSubmitting(true);
    setLoginError('');
    try {
      const res = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: identifierValue.trim(),
          password: passwordValue,
        }),
      });
      const payload = await res.json().catch(() => ({}));

      if (res.status === 403 && payload?.data?.portalAccessGranted === false && payload?.data?.applicationStatus) {
        setApplicationGate({
          kycStatus: payload.data.kycStatus || 'pending',
          message: payload.message || 'Your application is currently awaiting Main Admin verification.',
          status: payload.data.applicationStatus,
        });
        setLastCheckedAt(
          new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
        );
        return;
      }

      if (!res.ok || !payload?.success) {
        setApplicationGate(null);
        setLoginError(payload?.message || 'Invalid email, mobile number, or password.');
        return;
      }

      if (payload?.data?.user?.role !== 'franchise_owner') {
        setApplicationGate(null);
        setLoginError('This account is not a Franchise Partner account. Please sign in through the matching portal.');
        return;
      }

      setApplicationGate(null);
      login(payload.data);
      navigate('/franchise/dashboard', { replace: true });
    } catch {
      setLoginError('Unable to reach the authentication server. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    authenticate(email, password);
  };

  const gateStatus = applicationGate?.kycStatus;
  const gateDetails = applicationGate?.status;
  const isRejected = gateStatus === 'rejected';
  const isSuspended = gateStatus === 'suspended';

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-white relative overflow-hidden">
      {/* Left Brand & Visual Panel */}
      <div
        className="lg:col-span-7 relative bg-[#0A2A5E] text-white p-8 sm:p-12 flex flex-col justify-between overflow-hidden bg-no-repeat min-h-[420px] lg:min-h-screen"
        style={{
          backgroundImage: `url('${import.meta.env.BASE_URL}images/franchise-bg.jpg')`,
          backgroundSize: '165% auto',
          backgroundPosition: 'left center',
        }}
      >
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0A2A5E] via-[#0A2A5E]/90 to-[#0A2A5E]/25" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A2A5E]/90 via-transparent to-[#0A2A5E]/80" />

        {/* Top Brand Logo */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex items-center gap-2.5 bg-white/95 backdrop-blur-sm px-3.5 py-2 rounded-xl shadow-md">
            <Car className="w-6 h-6 text-[#0A2A5E]" strokeWidth={1.75} />
            <Wrench className="w-4 h-4 text-[#EAB308] -ml-1.5" strokeWidth={2} />
            <div className="border-l border-slate-200 pl-2.5">
              <p className="text-sm font-bold text-[#0A2A5E] leading-none">Car Care</p>
              <p className="text-[11px] font-semibold text-[#EAB308] leading-tight">Franchise Partner</p>
            </div>
          </div>
        </div>

        {/* Hero Copy */}
        <div className="relative z-10 my-10 max-w-lg space-y-4">
          <h2 className="text-3xl sm:text-5xl font-bold leading-tight tracking-tight !text-white">
            Grow Together with <br />
            Our{' '}
            <span className="text-[#FACC15] underline decoration-[#FACC15] decoration-4 underline-offset-8">
              Franchise
            </span>
          </h2>
          <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-md pt-2">
            Partner with us and be a part of a trusted car care network.
          </p>
        </div>

        {/* Bottom Feature Highlights */}
        <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-4 border-t border-white/15 pt-5">
          <div className="flex items-center gap-2.5">
            <Handshake className="w-6 h-6 text-[#FACC15] shrink-0" strokeWidth={1.75} />
            <div className="text-xs leading-tight">
              <p className="font-semibold text-white">Trusted</p>
              <p className="text-slate-300">Brand</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <TrendingUp className="w-6 h-6 text-[#FACC15] shrink-0" strokeWidth={1.75} />
            <div className="text-xs leading-tight">
              <p className="font-semibold text-white">Growing</p>
              <p className="text-slate-300">Business</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <Headphones className="w-6 h-6 text-[#FACC15] shrink-0" strokeWidth={1.75} />
            <div className="text-xs leading-tight">
              <p className="font-semibold text-white">Dedicated</p>
              <p className="text-slate-300">Support</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <Award className="w-6 h-6 text-[#FACC15] shrink-0" strokeWidth={1.75} />
            <div className="text-xs leading-tight">
              <p className="font-semibold text-white">Profitable</p>
              <p className="text-slate-300">Opportunity</p>
            </div>
          </div>
        </div>
      </div>

      {/* Right Login / Application Status Card */}
      <div className="lg:col-span-5 flex flex-col items-center justify-center p-6 sm:p-10 bg-gradient-to-br from-slate-50 via-white to-blue-50/40 relative">
        <div className="animate-card-enter bg-white rounded-2xl border border-slate-200/80 max-w-md w-full p-8 shadow-xl space-y-6 relative z-10">
          {/* Card Logo */}
          <div className="flex justify-center">
            <img
              src={`${import.meta.env.BASE_URL}images/franchise-logo.jpg`}
              alt="Car Care Franchise Partner"
              className="h-20 w-auto object-contain"
            />
          </div>

          {applicationGate && gateDetails ? (
            <div className="space-y-5">
              {/* Status Header */}
              <div
                className={`rounded-xl border p-4 ${
                  isRejected || isSuspended
                    ? 'bg-rose-50 border-rose-200'
                    : 'bg-amber-50 border-amber-200'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      isRejected || isSuspended
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-amber-100 text-amber-700'
                    }`}
                  >
                    {isRejected || isSuspended ? (
                      <XCircle className="w-5 h-5" strokeWidth={1.75} />
                    ) : (
                      <Clock className="w-5 h-5" strokeWidth={1.75} />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span
                        className={`text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                          isRejected || isSuspended
                            ? 'bg-rose-200/70 text-rose-800'
                            : 'bg-amber-200/70 text-amber-900'
                        }`}
                      >
                        {isRejected
                          ? 'Application Rejected'
                          : isSuspended
                          ? 'Access Suspended'
                          : 'Pending Admin Approval'}
                      </span>
                      <span className="text-[11px] font-mono text-slate-600">
                        {gateDetails.applicationRef}
                      </span>
                    </div>
                    <h1 className="text-base font-bold text-[#0A2A5E] mt-1.5">
                      {isRejected
                        ? 'Your partner application was not approved'
                        : isSuspended
                        ? 'Your partner account is currently suspended'
                        : 'Application Under Verification'}
                    </h1>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      {applicationGate.message}
                    </p>
                  </div>
                </div>
              </div>

              {/* Admin Rejection Remarks */}
              {isRejected && gateDetails.rejectionReason && (
                <div className="rounded-xl border border-rose-200 bg-white p-3.5 text-xs">
                  <p className="font-semibold text-rose-700 flex items-center gap-1.5 mb-1">
                    <AlertCircle className="w-3.5 h-3.5" strokeWidth={1.75} />
                    Main Admin Remarks
                  </p>
                  <p className="text-slate-700 leading-relaxed">{gateDetails.rejectionReason}</p>
                </div>
              )}

              {/* 3-Step Approval Progress */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Onboarding Verification Status
                </p>

                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" strokeWidth={1.75} />
                  <div className="text-xs">
                    <p className="font-semibold text-slate-800">1. Application & KYC Submitted</p>
                    <p className="text-slate-500">
                      {gateDetails.garageName} ({gateDetails.partnerProfile})
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  {isRejected || isSuspended ? (
                    <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" strokeWidth={1.75} />
                  ) : (
                    <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" strokeWidth={1.75} />
                  )}
                  <div className="text-xs">
                    <p className="font-semibold text-slate-800">2. Main Admin KYC & Workshop Review</p>
                    <p className="text-slate-500">
                      {isRejected
                        ? 'Application was declined during admin verification.'
                        : 'Admin is reviewing your workshop profile, KYC documents, bank details & MOU.'}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 opacity-75">
                  <ShieldCheck className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" strokeWidth={1.75} />
                  <div className="text-xs">
                    <p className="font-semibold text-slate-700">3. Portal Access & Email Notification</p>
                    <p className="text-slate-500">
                      Approval notification will be emailed to{' '}
                      <span className="font-medium text-slate-700">{gateDetails.email}</span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Submitted Application Details */}
              <div className="rounded-xl border border-slate-200 p-3.5 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} />
                    Workshop
                  </span>
                  <span className="font-semibold text-slate-800 text-right">{gateDetails.garageName}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} />
                    Zone / Pincode
                  </span>
                  <span className="font-semibold text-slate-800 text-right">
                    {[gateDetails.city, gateDetails.state].filter(Boolean).join(', ')} — {gateDetails.pincode}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} />
                    Registered Email
                  </span>
                  <span className="font-medium text-slate-800 text-right truncate max-w-[200px]">
                    {gateDetails.email}
                  </span>
                </div>
              </div>

              {/* Actions */}
              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => authenticate(email, password)}
                  className="w-full py-2.5 rounded-xl bg-[#0A2A5E] hover:bg-[#08214B] disabled:opacity-60 text-white font-semibold text-sm shadow-md transition-colors flex items-center justify-center gap-2"
                >
                  <RefreshCw className={`w-4 h-4 ${submitting ? 'animate-spin' : ''}`} strokeWidth={1.75} />
                  <span>{submitting ? 'Checking Status...' : 'Refresh Approval Status'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setApplicationGate(null);
                    setLoginError('');
                  }}
                  className="w-full py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs transition-colors flex items-center justify-center gap-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>Sign in with Another Account</span>
                </button>
                {lastCheckedAt && (
                  <p className="text-[11px] text-center text-slate-400">
                    Live status checked at {lastCheckedAt}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <>
              <div className="text-center">
                <h1 className="text-2xl font-bold text-[#0A2A5E]">
                  {resetToken ? 'Reset Your Password' : forgotMode ? 'Forgot Password?' : 'Welcome Back!'}
                </h1>
                <p className="text-xs text-slate-500 mt-1">
                  {resetToken
                    ? 'Enter and confirm your new password below.'
                    : forgotMode
                    ? 'Enter your registered email address to receive a password reset link.'
                    : 'Login to your franchise partner account or check application status'}
                </p>
              </div>

              {resetToken ? (
                <div className="space-y-4">
                  {resetError && (
                    <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-medium">
                      {resetError}
                    </div>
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
                        const raw = localStorage.getItem('cccp_franchise_reset_token_v1');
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
                        localStorage.setItem('cccp_franchise_reset_token_v1', JSON.stringify({ ...saved, used: true }));
                        setResetSuccess(true);
                        setNewPass('');
                        setConfirmPass('');
                        setTimeout(() => {
                          setResetSuccess(false);
                          navigate('/franchise/login', { replace: true });
                        }, 1500);
                      }}
                      className="space-y-4"
                    >
                      <div className="relative">
                        <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          value={newPass}
                          onChange={(e) => setNewPass(e.target.value)}
                          placeholder="New Password"
                          className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#0A2A5E]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((s) => !s)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" strokeWidth={1.75} /> : <Eye className="w-4 h-4" strokeWidth={1.75} />}
                        </button>
                      </div>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          value={confirmPass}
                          onChange={(e) => setConfirmPass(e.target.value)}
                          placeholder="Confirm New Password"
                          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#0A2A5E]"
                        />
                      </div>
                      <button
                        type="submit"
                        className="w-full py-3 rounded-xl bg-[#0A2A5E] hover:bg-[#08214B] text-white font-semibold text-sm shadow-md transition-colors"
                      >
                        Reset Password
                      </button>
                    </form>
                  )}
                  <div className="text-center">
                    <button
                      type="button"
                      onClick={() => navigate('/franchise/login', { replace: true })}
                      className="text-xs font-semibold text-[#2563EB] hover:underline"
                    >
                      Back to Login
                    </button>
                  </div>
                </div>
              ) : forgotMode ? (
                <div className="space-y-4">
                  {forgotError && (
                    <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-medium">
                      {forgotError}
                    </div>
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
                          navigate(`/franchise/login?resetToken=${sentToken}`);
                        }}
                        className="block w-full text-center py-2.5 rounded-xl bg-[#0A2A5E] text-white font-semibold hover:bg-[#08214B]"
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
                        const token = `frn_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
                        localStorage.setItem(
                          'cccp_franchise_reset_token_v1',
                          JSON.stringify({ token, email: forgotEmail.trim(), expiresAt: Date.now() + 15 * 60 * 1000, used: false })
                        );
                        setSentToken(token);
                      }}
                      className="space-y-4"
                    >
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1.5">
                          Registered Email Address
                        </label>
                        <div className="relative">
                          <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
                          <input
                            type="email"
                            required
                            value={forgotEmail}
                            onChange={(e) => setForgotEmail(e.target.value)}
                            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#0A2A5E] focus:ring-2 focus:ring-[#0A2A5E]/10"
                            placeholder="Registered Email Address"
                          />
                        </div>
                      </div>
                      <button
                        type="submit"
                        className="w-full py-3 rounded-xl bg-[#0A2A5E] hover:bg-[#08214B] text-white font-semibold text-sm shadow-md transition-colors"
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
                      className="text-xs font-semibold text-[#2563EB] hover:underline"
                    >
                      Back to Login
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  {loginError && (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.75} />
                      <span>{loginError}</span>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      Email ID / Mobile Number
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
                      <input
                        type="text"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#0A2A5E] focus:ring-2 focus:ring-[#0A2A5E]/10"
                        placeholder="Email ID / Mobile Number"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">Password</label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#0A2A5E] focus:ring-2 focus:ring-[#0A2A5E]/10"
                        placeholder="Password"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((s) => !s)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" strokeWidth={1.75} /> : <Eye className="w-4 h-4" strokeWidth={1.75} />}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-0.5">
                    <label className="flex items-center gap-2 text-slate-600 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="rounded border-slate-300 text-[#0A2A5E] focus:ring-[#0A2A5E]"
                      />
                      Remember Me
                    </label>
                    <button
                      type="button"
                      onClick={() => setForgotMode(true)}
                      className="text-[#2563EB] hover:underline font-medium"
                    >
                      Forgot Password?
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3 rounded-xl bg-[#0A2A5E] hover:bg-[#08214B] disabled:opacity-60 text-white font-semibold text-sm shadow-md transition-colors flex items-center justify-center gap-2"
                  >
                    <span>{submitting ? 'Verifying...' : 'Login'}</span>
                    <ArrowRight className="w-4 h-4" strokeWidth={2} />
                  </button>

                  <div className="pt-2 border-t border-slate-100 text-center space-y-2">
                    <p className="text-[11px] text-slate-500">
                      Applied recently? Sign in with your registered email to view live approval status.
                    </p>
                    <p className="text-xs text-slate-600">
                      New franchise partner?{' '}
                      <Link
                        to="/franchise/register"
                        className="font-semibold text-[#0A2A5E] hover:text-[#2563EB] underline underline-offset-2"
                      >
                        Register Your Workshop
                      </Link>
                    </p>
                    <a
                      href="/login"
                      onClick={() => {
                        localStorage.removeItem('cccp_customer_token');
                        localStorage.removeItem('cccp_customer_user');
                        sessionStorage.removeItem('cccp_customer_token');
                      }}
                      className="inline-flex items-center justify-center w-full py-2.5 px-4 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-[#0A2A5E] transition-colors"
                    >
                      Sign in Customer Login
                    </a>
                  </div>
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function ProtectedFranchiseRoute({ children }) {
  const { isAuth } = useFranchise();
  return isAuth ? children : <Navigate to="/franchise/login" replace />;
}

export default function App() {
  return (
    <FranchiseProvider>
      <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '') || '/'}>
        <Routes>
          <Route path="/franchise/login" element={<FranchiseLoginPage />} />
          <Route path="/franchise/forgot-password" element={<FranchiseForgotPasswordPage />} />
          <Route path="/franchise/reset-password" element={<FranchiseResetPasswordPage />} />
          <Route path="/franchise/register" element={<FranchiseRegisterPageNew />} />
          <Route
            path="/franchise"
            element={
              <ProtectedFranchiseRoute>
                <FranchiseLayout />
              </ProtectedFranchiseRoute>
            }
          >
            <Route index element={<Navigate to="/franchise/dashboard" replace />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="bookings-jobs" element={<BookingsAndJobsHub />} />
            <Route path="emergency-bookings" element={<EmergencyBookingsPage />} />
            <Route path="bookings" element={<ServiceBookingsPage />} />
            <Route path="jobs" element={<JobManagementPage />} />
            <Route path="technicians" element={<TechniciansHub />} />
            <Route path="services" element={<ServiceManagementPage />} />
        <Route path="memberships" element={<MembershipPlansPage />} />
            <Route path="schedule" element={<ScheduleManagementPage />} />
            <Route path="vehicles" element={<VehicleManagementPage />} />
            <Route path="parts-store" element={<PartsStorePage />} />
            <Route path="inventory" element={<InventoryPage />} />
            <Route path="reports/service" element={<ServiceReportsPage />} />
            <Route path="customers" element={<CustomerManagementPage />} />
            <Route path="billing" element={<BillingPage />} />
            <Route path="payments" element={<PaymentsPage />} />
            <Route path="finance" element={<FinanceHub />} />
            <Route path="technician-payments" element={<TechnicianPaymentsPage />} />
            <Route path="centres" element={<ServiceCentresPage />} />
            <Route path="reviews" element={<ReviewsPage />} />
            <Route path="analytics" element={<ReportsAndAnalyticsHub />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="settings" element={<SettingsHub />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="support" element={<SupportPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/franchise/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </FranchiseProvider>
  );
}
