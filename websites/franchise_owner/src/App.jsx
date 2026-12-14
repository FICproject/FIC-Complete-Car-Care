import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useSearchParams, Link } from 'react-router-dom';
import { Building2, Eye, EyeOff, Car, Wrench, Mail, Lock, ArrowRight, Handshake, TrendingUp, Headphones, Award } from 'lucide-react';
import { FranchiseProvider, useFranchise } from './store/franchiseStore';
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
  const [email, setEmail] = useState('owner.indiranagar@cccpcarcare.com');
  const [password, setPassword] = useState('Franchise@123');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [forgotMode, setForgotMode] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotError, setForgotError] = useState('');
  const [sentToken, setSentToken] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [resetError, setResetError] = useState('');
  const [resetSuccess, setResetSuccess] = useState(false);

  if (isAuth) return <Navigate to="/franchise/dashboard" replace />;

  const handleSubmit = (e) => {
    e.preventDefault();
    login();
    navigate('/franchise/dashboard', { replace: true });
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-white relative overflow-hidden">
      {/* Left Brand & Visual Panel */}
      <div
        className="lg:col-span-7 relative bg-[#0A2A5E] text-white p-8 sm:p-12 flex flex-col justify-between overflow-hidden bg-no-repeat min-h-[420px] lg:min-h-screen"
        style={{
          backgroundImage: "url('/images/franchise-bg.jpg')",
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

      {/* Right Login Card */}
      <div className="lg:col-span-5 flex flex-col items-center justify-center p-6 sm:p-10 bg-gradient-to-br from-slate-50 via-white to-blue-50/40 relative">
        <div className="animate-card-enter bg-white rounded-2xl border border-slate-200/80 max-w-md w-full p-8 shadow-xl space-y-6 relative z-10">
          {/* Card Logo */}
          <div className="flex justify-center">
            <img
              src="/images/franchise-logo.jpg"
              alt="Car Care Franchise Partner"
              className="h-24 w-auto object-contain"
            />
          </div>

          <div className="text-center">
            <h1 className="text-2xl font-bold text-[#0A2A5E]">
              {resetToken ? 'Reset Your Password' : forgotMode ? 'Forgot Password?' : 'Welcome Back!'}
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              {resetToken
                ? 'Enter and confirm your new password below.'
                : forgotMode
                ? 'Enter your registered email address to receive a password reset link.'
                : 'Login to your franchise partner account'}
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
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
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
                className="w-full py-3 rounded-xl bg-[#0A2A5E] hover:bg-[#08214B] text-white font-semibold text-sm shadow-md transition-colors flex items-center justify-center gap-2"
              >
                <span>Login</span>
                <ArrowRight className="w-4 h-4" strokeWidth={2} />
              </button>
            </form>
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
      <BrowserRouter basename="/franchise-portal">
        <Routes>
          <Route path="/franchise/login" element={<FranchiseLoginPage />} />
          <Route path="/franchise/forgot-password" element={<FranchiseForgotPasswordPage />} />
          <Route path="/franchise/reset-password" element={<FranchiseResetPasswordPage />} />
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
            <Route path="schedule" element={<ScheduleManagementPage />} />
            <Route path="vehicles" element={<VehicleManagementPage />} />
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
