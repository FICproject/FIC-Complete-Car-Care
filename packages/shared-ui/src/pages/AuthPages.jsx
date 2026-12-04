import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';

const ROLE_ROUTES = {
  admin: '/admin/dashboard',
  franchise_owner: '/franchise/dashboard',
  service_sup: '/service-sup/dashboard',
  insurance_sup: '/insurance-sup/dashboard',
  technician: '/technician/dashboard',
  customer: '/customer/dashboard',
};

const DEMO_ACCOUNTS = [
  { label: 'Main Admin', email: 'admin@ficcccp.in' },
  { label: 'Franchise (Verified)', email: 'franchise@ficcccp.in' },
  { label: 'Franchise (Pending KYC)', email: 'pending@ficcccp.in' },
  { label: 'Service Supervisor', email: 'servicesup@ficcccp.in' },
  { label: 'Insurance Supervisor', email: 'insurancesup@ficcccp.in' },
  { label: 'Technician', email: 'tech@ficcccp.in' },
  { label: 'Customer', email: 'arjun@example.com' },
];

export function AuthPages({ mode = 'login', allowedRoles = null, wrongPortalMessage = '' }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login, saveSession } = useAuth();

  const [tab, setTab] = useState(mode);
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [referralCode, setReferralCode] = useState(searchParams.get('ref') || '');

  const visibleDemos = allowedRoles
    ? DEMO_ACCOUNTS.filter((acc) => {
        if (acc.email === 'admin@ficcccp.in') return allowedRoles.includes('admin');
        if (acc.email === 'servicesup@ficcccp.in') return allowedRoles.includes('service_sup');
        if (acc.email === 'insurancesup@ficcccp.in') return allowedRoles.includes('insurance_sup');
        if (acc.email === 'franchise@ficcccp.in' || acc.email === 'pending@ficcccp.in') return allowedRoles.includes('franchise_owner');
        if (acc.email === 'tech@ficcccp.in') return allowedRoles.includes('technician');
        if (acc.email === 'arjun@example.com') return allowedRoles.includes('customer');
        return true;
      })
    : DEMO_ACCOUNTS;

  const redirectAfterAuth = (data) => {
    if (allowedRoles && !allowedRoles.includes(data.user.role)) {
      setError(wrongPortalMessage || 'Please sign in through the correct portal for your role.');
      return;
    }
    if (data.user.role === 'franchise_owner' && data.kycStatus !== 'verified') {
      navigate('/franchise/kyc-status');
    } else {
      navigate(ROLE_ROUTES[data.user.role] || '/');
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const data = await login(identifier, password);
      redirectAfterAuth(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.post('/auth/register/customer', {
        name,
        phone,
        email,
        password: regPassword,
        referralCode,
      });
      saveSession(res.data);
      navigate('/customer/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async (demoEmail) => {
    setError('');
    setSubmitting(true);
    try {
      const data = await login(demoEmail, 'Password@123');
      redirectAfterAuth(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center py-8 px-4">
      <div className="max-w-5xl w-full mx-auto">
        <Link to="/" className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-[#0F294A] mb-6">
          <ArrowLeft size={16} strokeWidth={1.75} />
          <span>Back to FIC CCCP Home</span>
        </Link>

        <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden grid md:grid-cols-12">
          {/* Brand Panel */}
          <div className="md:col-span-5 bg-[#0F294A] text-white p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-3 mb-6">
                <img src="/fic-logo.jpg" alt="FIC CCCP" className="h-14 w-14 rounded-full bg-white p-0.5 border-2 border-amber-400" />
                <div>
                  <div className="font-bold text-lg">FIC COMPLETE CAR CARE</div>
                  <div className="text-xs text-amber-400">Complete Care. Always.</div>
                </div>
              </div>
              <p className="text-sm text-slate-300 mb-4">One Unified Ecosystem for:</p>
              <ul className="space-y-2 text-sm text-slate-200">
                <li>• Car Owners & Referrers</li>
                <li>• Authorized Franchise Garages</li>
                <li>• Floor Technicians</li>
                <li>• Service & Insurance Supervisors</li>
              </ul>
            </div>

            <div className="mt-8 pt-6 border-t border-white/15">
              <div className="text-xs font-semibold text-amber-300 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <ShieldCheck size={14} strokeWidth={1.75} />
                <span>Quick Demo Access (Password@123)</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {visibleDemos.map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    onClick={() => handleDemoLogin(acc.email)}
                    className="text-[11px] px-2.5 py-1 rounded bg-white/10 hover:bg-amber-500 hover:text-white transition"
                  >
                    {acc.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Auth Card */}
          <div className="md:col-span-7 p-8">
            <div className="flex border-b border-slate-200 mb-6">
              <button
                onClick={() => { setTab('login'); setError(''); }}
                className={`pb-3 px-4 text-sm font-semibold border-b-2 transition ${
                  tab === 'login' ? 'border-[#0F294A] text-[#0F294A]' : 'border-transparent text-slate-500'
                }`}
              >
                Sign In
              </button>
              <button
                onClick={() => { setTab('register'); setError(''); }}
                className={`pb-3 px-4 text-sm font-semibold border-b-2 transition ${
                  tab === 'register' ? 'border-[#0F294A] text-[#0F294A]' : 'border-transparent text-slate-500'
                }`}
              >
                Customer Sign Up
              </button>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
                {error}
              </div>
            )}

            {tab === 'login' ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile Number or Email</label>
                  <input
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="9876543210 or user@ficcccp.in"
                    required
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm outline-none focus:border-[#0F294A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
                  <div className="relative">
                    <input
                      type={showPw ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter password"
                      required
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm outline-none focus:border-[#0F294A]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw(!showPw)}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                    >
                      {showPw ? <EyeOff size={18} strokeWidth={1.75} /> : <Eye size={18} strokeWidth={1.75} />}
                    </button>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 rounded-lg bg-[#0F294A] hover:bg-[#1E3A5F] text-white font-semibold text-sm flex items-center justify-center gap-2 transition"
                >
                  <span>{submitting ? 'Signing In...' : 'Sign In to Portal'}</span>
                  <ArrowRight size={16} strokeWidth={1.75} />
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="space-y-3.5">
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name (as per RC)</label>
                    <input value={name} onChange={(e) => setName(e.target.value)} required className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">10-Digit Mobile</label>
                    <input value={phone} onChange={(e) => setPhone(e.target.value)} required className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
                    <input type="password" value={regPassword} onChange={(e) => setRegPassword(e.target.value)} required className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Referral Code (Optional)</label>
                    <input value={referralCode} onChange={(e) => setReferralCode(e.target.value)} placeholder="FIC-TECH-05" className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 rounded-lg bg-[#D97706] hover:bg-amber-600 text-white font-semibold text-sm flex items-center justify-center gap-2 transition"
                >
                  <span>{submitting ? 'Creating Account...' : 'Create Customer Account'}</span>
                  <ArrowRight size={16} strokeWidth={1.75} />
                </button>
              </form>
            )}

            <div className="mt-6 pt-4 border-t border-slate-200 text-xs text-slate-600 flex items-center justify-between">
              <span>Own a car garage or detailing studio?</span>
              <Link to="/franchise/register" className="font-semibold text-[#0F294A] hover:text-[#D97706]">
                Apply as Franchise Partner
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
