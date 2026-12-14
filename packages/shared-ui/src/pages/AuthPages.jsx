import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const OPS_ROLES = ['admin', 'service_sup', 'insurance_sup'];

const ROLE_PROFILES = {
  admin: {
    role: 'admin',
    label: 'Main Admin',
    shortLabel: 'Main Admin',
    email: 'admin@ficcccp.in',
    prefix: '/admin-portal',
    dashboardPath: '/admin/dashboard',
    icon: Building2,
    backdrop: '/images/franchise-bg.jpg',
    scope: 'Platform Governance & Settlements',
    summary:
      'Approve new franchise garages, govern master service pricing, oversee royalty settlements, and review supervisor escalations.',
    workflow: [
      {
        step: '01',
        title: 'Franchise Onboarding & KYC',
        detail: 'Verify workshop credentials, bay capacity, and approved operating pincodes.',
      },
      {
        step: '02',
        title: 'Service Catalog & Pricing',
        detail: 'Maintain master service tiers, standard rates, and technician referral slabs.',
      },
      {
        step: '03',
        title: 'Master Ledger & Royalties',
        detail: 'Track collected payments, hold-period releases, and net franchise payouts.',
      },
      {
        step: '04',
        title: 'Staff, Store & Audit Logs',
        detail: 'Monitor supervisor reports, procurement inventory, and platform audit trails.',
      },
    ],
  },
  service_sup: {
    role: 'service_sup',
    label: 'Service Supervisor',
    shortLabel: 'Service Sup',
    email: 'servicesup@ficcccp.in',
    prefix: '/service-sup-portal',
    dashboardPath: '/service-sup/dashboard',
    icon: Wrench,
    backdrop: '/images/service-center.jpg',
    scope: 'Workshop SLA & Quality Control',
    summary:
      'Monitor active garage and doorstep bookings, verify before-and-after QC photos, resolve customer estimate queries, and manage procurement.',
    workflow: [
      {
        step: '01',
        title: 'Live Bookings & Delay SLA',
        detail: 'Track active workshop jobs, flag bay or parts delays, and keep turnaround on schedule.',
      },
      {
        step: '02',
        title: 'Extra-Estimate Query Desk',
        detail: 'Review additional repair estimates and coordinate timely customer sign-off.',
      },
      {
        step: '03',
        title: 'QC Photo Verification Queue',
        detail: 'Inspect exterior and interior job proof before approving vehicle delivery.',
      },
      {
        step: '04',
        title: 'Procurement & Daily Reports',
        detail: 'Verify franchise supply orders and file daily operational escalations to Admin.',
      },
    ],
  },
  insurance_sup: {
    role: 'insurance_sup',
    label: 'Insurance Supervisor',
    shortLabel: 'Insurance Sup',
    email: 'insurancesup@ficcccp.in',
    prefix: '/insurance-sup-portal',
    dashboardPath: '/insurance-sup/dashboard',
    icon: ShieldCheck,
    backdrop: '/images/insurance.jpg',
    scope: 'Policy Issuance, Claims & Referrals',
    summary:
      'Process customer OTP verification calls, manage the issued policy vault, coordinate cashless garage claims, and settle technician referrals.',
    workflow: [
      {
        step: '01',
        title: 'OTP Verification & Quote Queue',
        detail: 'Call applicants to verify OTPs, compare partner quotes, and track insurer app filings.',
      },
      {
        step: '02',
        title: 'Policy Vault & Renewal Alerts',
        detail: 'Store issued policies, calculate IDV/NCB estimates, and follow up on expiring cover.',
      },
      {
        step: '03',
        title: 'Cashless & Claim Assistance',
        detail: 'Coordinate surveyors, workshop estimates, and required claim documentation.',
      },
      {
        step: '04',
        title: 'Cross-Leads & Tech Rewards',
        detail: 'Convert garage service leads and trigger locked referral payouts on policy issue.',
      },
    ],
  },
};

function detectInitialRole(allowedRoles) {
  if (typeof window !== 'undefined') {
    const p = window.location.pathname;
    if (p.startsWith('/service-sup-portal') && allowedRoles.includes('service_sup')) {
      return 'service_sup';
    }
    if (p.startsWith('/insurance-sup-portal') && allowedRoles.includes('insurance_sup')) {
      return 'insurance_sup';
    }
  }
  return allowedRoles[0] || 'admin';
}

export function AuthPages({
  allowedRoles = OPS_ROLES,
  wrongPortalMessage = 'This login portal is restricted to Main Admin, Service Supervisor, and Insurance Supervisor accounts.',
}) {
  const navigate = useNavigate();
  const { login, logout } = useAuth();

  const effectiveRoles = useMemo(
    () => (Array.isArray(allowedRoles) && allowedRoles.length > 0 ? allowedRoles.filter((r) => ROLE_PROFILES[r]) : OPS_ROLES),
    [allowedRoles]
  );

  const [selectedRole, setSelectedRole] = useState(() => detectInitialRole(effectiveRoles));
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [activeDemoRole, setActiveDemoRole] = useState(null);
  const [imgFailed, setImgFailed] = useState({});

  const activeProfile = ROLE_PROFILES[selectedRole] || ROLE_PROFILES.admin;
  const visibleProfiles = effectiveRoles.map((r) => ROLE_PROFILES[r]);

  const redirectAfterAuth = (data) => {
    const role = data?.user?.role;
    if (!effectiveRoles.includes(role)) {
      logout();
      setError(wrongPortalMessage);
      return;
    }
    const target = ROLE_PROFILES[role];
    if (!target) {
      navigate('/');
      return;
    }
    if (window.location.pathname.startsWith(target.prefix)) {
      navigate(target.dashboardPath, { replace: true });
    } else {
      window.location.href = `${target.prefix}${target.dashboardPath}`;
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    setActiveDemoRole(null);
    try {
      const data = await login(identifier.trim(), password);
      redirectAfterAuth(data);
    } catch (err) {
      setError(err.message || 'Unable to sign in. Please verify your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async (roleKey) => {
    const profile = ROLE_PROFILES[roleKey];
    if (!profile) return;
    setSelectedRole(roleKey);
    setIdentifier(profile.email);
    setError('');
    setSubmitting(true);
    setActiveDemoRole(roleKey);
    try {
      const data = await login(profile.email, 'Password@123');
      redirectAfterAuth(data);
    } catch (err) {
      setError(err.message || 'Demo login failed.');
    } finally {
      setSubmitting(false);
      setActiveDemoRole(null);
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 grid lg:grid-cols-12">
      {/* Left Operations Command Canvas (7 cols) */}
      <section className="lg:col-span-7 relative bg-[#081C36] text-white flex flex-col justify-between overflow-hidden">
        {/* Contextual Backdrop Photo with High-Contrast Navy Scrim */}
        {!imgFailed[activeProfile.role] && (
          <img
            src={activeProfile.backdrop}
            alt={activeProfile.scope}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed((prev) => ({ ...prev, [activeProfile.role]: true }))}
            className="absolute inset-0 w-full h-full object-cover opacity-20 transition-opacity duration-300 pointer-events-none select-none"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-[#06162B]/96 via-[#0B2545]/92 to-[#0A213F]/96 pointer-events-none"
        />
        {/* Subtle Architectural Hairline Grid */}
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-[0.06] pointer-events-none"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.6) 1px, transparent 1px)',
            backgroundSize: '56px 56px',
          }}
        />

        <div className="relative z-10 flex flex-col justify-between flex-1 px-6 py-8 sm:px-10 lg:px-14 lg:py-11 max-w-3xl">
          {/* Top Brand Bar */}
          <header className="flex items-center justify-between gap-6">
            <div className="flex items-center gap-3.5 min-w-0">
              <img
                src="/fic-logo.jpg"
                alt="FIC Complete Car Care"
                referrerPolicy="no-referrer"
                className="h-11 w-11 rounded-full bg-white p-0.5 border border-amber-400/80 shrink-0 object-cover"
              />
              <span className="font-display font-bold text-base sm:text-lg tracking-tight text-white whitespace-nowrap truncate">
                FIC Complete Car Care
              </span>
            </div>

            <a
              href="/portals"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft size={15} strokeWidth={1.75} />
              <span>All Portals</span>
            </a>
          </header>

          {/* Editorial Title + Interactive Role Workflow Preview */}
          <div className="my-10 lg:my-12">
            <p className="text-xs sm:text-sm font-medium text-amber-400 tracking-wide mb-3">
              Forge India Connect · Operations & Supervision Suite
            </p>
            <h1
              className="font-display font-bold text-3xl sm:text-4xl lg:text-[2.65rem] leading-[1.15] tracking-tight text-white mb-4"
              style={{ textWrap: 'balance' }}
            >
              One secure gateway for network administration and supervision.
            </h1>
            <p className="text-sm sm:text-[15px] leading-relaxed text-slate-300 max-w-xl">
              Role-routed access for Main Admin, Service Supervisors, and Insurance Supervisors. Select a role below to inspect its workflow scope before signing in.
            </p>

            {/* Interactive Role Segmented Switcher */}
            <div
              role="tablist"
              aria-label="Operations roles"
              className="mt-8 inline-flex flex-wrap sm:flex-nowrap items-center gap-1 p-1 rounded-lg bg-white/[0.06] border border-white/10"
            >
              {visibleProfiles.map((profile) => {
                const Icon = profile.icon;
                const isSelected = selectedRole === profile.role;
                return (
                  <button
                    key={profile.role}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => {
                      setSelectedRole(profile.role);
                      setError('');
                    }}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-400 ${
                      isSelected
                        ? 'bg-white text-[#081C36] shadow-sm'
                        : 'text-slate-300 hover:text-white hover:bg-white/[0.06]'
                    }`}
                  >
                    <Icon size={15} strokeWidth={1.75} />
                    <span>{profile.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Selected Role Operational Workflow */}
            <div className="mt-7 pt-7 border-t border-white/10">
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-5">
                <div>
                  <h2 className="font-display font-semibold text-base sm:text-lg text-white">
                    {activeProfile.label}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
                    {activeProfile.summary}
                  </p>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-x-8 gap-y-5">
                {activeProfile.workflow.map((item) => (
                  <div
                    key={item.step}
                    className="pt-3.5 border-t border-white/10"
                  >
                    <div className="flex items-baseline gap-2.5">
                      <span className="font-mono text-xs text-amber-400 tabular-nums shrink-0">
                        {item.step}
                      </span>
                      <h3 className="font-display font-semibold text-sm text-white">
                        {item.title}
                      </h3>
                    </div>
                    <p className="text-xs leading-relaxed text-slate-300/90 mt-1.5 pl-6">
                      {item.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Quiet Editorial Footer */}
          <footer className="pt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
            <span>FIC Complete Car Care Project</span>
            <span className="font-mono text-[11px] text-slate-400 tabular-nums">
              Authorized Workspace · {activeProfile.prefix}
            </span>
          </footer>
        </div>
      </section>

      {/* Right Authentication Form Canvas (5 cols) */}
      <main className="lg:col-span-5 flex flex-col justify-center bg-[#F8FAFC] lg:bg-white px-6 py-10 sm:px-10 lg:px-14">
        <div className="w-full max-w-md mx-auto">
          <div className="mb-8">
            <p className="text-xs font-medium text-amber-700 mb-2">
              {activeProfile.label} · {activeProfile.scope}
            </p>
            <h2 className="font-display font-bold text-2xl sm:text-[1.75rem] tracking-tight text-slate-900">
              Sign in to Operations
            </h2>
            <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
              Enter your registered work email or mobile number. You will be routed directly to your authorized dashboard.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-6 flex items-start gap-2.5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-800 text-sm"
            >
              <AlertCircle size={18} strokeWidth={1.75} className="shrink-0 mt-0.5 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label htmlFor="ops-identifier" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Work Email or Mobile Number
              </label>
              <div className="relative">
                <Mail
                  size={16}
                  strokeWidth={1.75}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                />
                <input
                  id="ops-identifier"
                  type="text"
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={activeProfile.email}
                  required
                  className="w-full h-11 pl-10 pr-3.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-[#0B2545] focus:ring-2 focus:ring-[#0B2545]/15"
                />
              </div>
            </div>

            <div>
              <label htmlFor="ops-password" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock
                  size={16}
                  strokeWidth={1.75}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                />
                <input
                  id="ops-password"
                  type={showPw ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                  className="w-full h-11 pl-10 pr-11 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-[#0B2545] focus:ring-2 focus:ring-[#0B2545]/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((prev) => !prev)}
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                  className="absolute right-1 top-1/2 -translate-y-1/2 h-9 w-9 inline-flex items-center justify-center rounded-md text-slate-500 hover:text-slate-800 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#0B2545]"
                >
                  {showPw ? <EyeOff size={17} strokeWidth={1.75} /> : <Eye size={17} strokeWidth={1.75} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-11 px-5 rounded-lg bg-[#0B2545] hover:bg-[#133560] disabled:opacity-60 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B2545]"
            >
              {submitting && !activeDemoRole ? (
                <>
                  <Loader2 size={16} strokeWidth={1.75} className="animate-spin" />
                  <span>Verifying credentials...</span>
                </>
              ) : (
                <>
                  <span>Sign In to Workspace</span>
                  <ArrowRight size={16} strokeWidth={1.75} />
                </>
              )}
            </button>
          </form>

          {/* Quick Demo Access — Strictly Main Admin & Two Supervisors */}
          <div className="mt-8 pt-6 border-t border-slate-200">
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-xs font-semibold text-slate-700">Quick Demo Access</span>
              <span className="font-mono text-[11px] text-slate-500">Password@123</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {visibleProfiles.map((profile) => {
                const Icon = profile.icon;
                const isSelected = selectedRole === profile.role;
                const isLoadingThis = submitting && activeDemoRole === profile.role;
                return (
                  <button
                    key={profile.role}
                    type="button"
                    disabled={submitting}
                    onClick={() => handleDemoLogin(profile.role)}
                    className={`h-10 px-3 rounded-lg border text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#0B2545] ${
                      isSelected
                        ? 'border-[#0B2545] bg-[#0B2545]/[0.05] text-[#0B2545] hover:bg-[#0B2545] hover:text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-[#0B2545] hover:text-[#0B2545]'
                    }`}
                  >
                    {isLoadingThis ? (
                      <Loader2 size={14} strokeWidth={1.75} className="animate-spin shrink-0" />
                    ) : (
                      <Icon size={14} strokeWidth={1.75} className="shrink-0" />
                    )}
                    <span>{profile.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <p className="mt-8 text-xs text-slate-500 flex items-center gap-2">
            <ShieldCheck size={15} strokeWidth={1.75} className="text-slate-400 shrink-0" />
            <span>Role-based access enforced for Admin and Supervisor accounts only.</span>
          </p>
        </div>
      </main>
    </div>
  );
}
