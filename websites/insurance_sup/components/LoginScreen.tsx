import React, { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { ShieldCheck, PhoneCall, FileCheck2, Users, ArrowRight, AlertCircle } from 'lucide-react';
import { auth, googleProvider } from '../firebase';

export const LoginScreen: React.FC = () => {
  const [signingIn, setSigningIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleGoogleLogin = async () => {
    setSigningIn(true);
    setErrorMsg(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to sign in with Google. Please try again.';
      if (!message.includes('popup-closed-by-user')) {
        setErrorMsg(message);
      }
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col lg:flex-row">
      {/* Left Operational Overview Panel */}
      <div className="lg:w-[54%] bg-slate-900 dark:bg-slate-900/95 text-slate-100 p-8 sm:p-12 lg:p-16 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-slate-800">
        <div>
          <div className="flex items-center gap-3 mb-12">
            <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center text-white shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <span className="font-display text-lg font-semibold tracking-tight text-white">
              FIC CCCP Operations Suite
            </span>
          </div>

          <p className="text-sm font-medium text-blue-400 mb-3">
            Forge India Connect Pvt. Ltd. · Insurance Supervisor Desk
          </p>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.6rem] font-semibold leading-[1.15] tracking-tight text-white max-w-xl mb-5">
            Assisted motor insurance operations built for live customer coordination
          </h1>
          <p className="text-base text-slate-300 leading-relaxed max-w-xl mb-12">
            Manage incoming vehicle leads, coordinate live SMS OTP verification calls across partner
            insurer apps, archive issued policy certificates, assist cashless garage claims, and
            submit daily earnings summaries to Main Admin.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 pt-8 border-t border-slate-800 max-w-2xl">
            <div>
              <PhoneCall className="w-5 h-5 text-blue-400 mb-3" />
              <h2 className="text-sm font-semibold text-white mb-1">Live OTP Queue</h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                Structured 4-step call checklist for ACKO, ICICI Lombard, HDFC ERGO, and Bajaj
                Allianz lookups.
              </p>
            </div>
            <div>
              <FileCheck2 className="w-5 h-5 text-blue-400 mb-3" />
              <h2 className="text-sm font-semibold text-white mb-1">Policy Vault & Claims</h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                Track renewal countdowns, commission earnings, and 5-document cashless claim
                checklists.
              </p>
            </div>
            <div>
              <Users className="w-5 h-5 text-blue-400 mb-3" />
              <h2 className="text-sm font-semibold text-white mb-1">Garage Referrals</h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                Auto-credit field technician rewards and pull expiring service-bay cars into the
                queue.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-400">
          <span>© Copyright reserved to Forge India Connect Pvt. Ltd.</span>
          <span>Role: Insurance Supervisor (insurance_sup)</span>
        </div>
      </div>

      {/* Right Sign-In Panel */}
      <div className="lg:w-[46%] flex items-center justify-center p-8 sm:p-12 lg:p-16 bg-white dark:bg-slate-950">
        <div className="w-full max-w-md">
          <div className="mb-8">
            <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-white tracking-tight mb-2">
              Sign in to Supervisor Portal
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Authenticate with your authorized Google account to sync leads, policies, referrals,
              and daily reports in real time.
            </p>
          </div>

          {errorMsg && (
            <div className="mb-6 p-4 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 flex items-start gap-3">
              <AlertCircle className="w-4 h-4 text-red-700 dark:text-red-400 shrink-0 mt-0.5" />
              <p className="text-xs text-red-700 dark:text-red-300 leading-relaxed">{errorMsg}</p>
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={signingIn}
            className="w-full flex items-center justify-center gap-3 px-5 py-3 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M21.35 11.1h-9.18v2.98h5.27c-.23 1.24-.92 2.29-1.97 3l3.18 2.47c1.86-1.71 2.93-4.24 2.93-7.24 0-.41-.04-.82-.11-1.21h-.12z"
              />
              <path
                fill="currentColor"
                d="M12.17 22c2.65 0 4.88-.88 6.51-2.38l-3.18-2.47c-.88.59-2.01.94-3.33.94-2.56 0-4.73-1.73-5.51-4.05H3.38v2.55C5.01 19.83 8.33 22 12.17 22z"
              />
              <path
                fill="currentColor"
                d="M6.66 14.04A5.88 5.88 0 0 1 6.34 12c0-.71.12-1.4.32-2.04V7.41H3.38A9.85 9.85 0 0 0 2.17 12c0 1.6.38 3.12 1.21 4.59l3.28-2.55z"
              />
              <path
                fill="currentColor"
                d="M12.17 5.91c1.44 0 2.74.5 3.76 1.47l2.82-2.82C17.04 2.97 14.81 2 12.17 2 8.33 2 5.01 4.17 3.38 7.41l3.28 2.55c.78-2.32 2.95-4.05 5.51-4.05z"
              />
            </svg>
            <span>{signingIn ? 'Signing in...' : 'Continue with Google'}</span>
            {!signingIn && <ArrowRight className="w-4 h-4 shrink-0" />}
          </button>

          <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800 space-y-2.5 text-xs text-slate-500 dark:text-slate-400">
            <p className="font-medium text-slate-700 dark:text-slate-300">
              Included Operational Modules
            </p>
            <p>
              Leads & OTP Queue · Issued Policy Vault · Claim Assistance · Workshop & Tech Referrals
              · Service-to-Insurance Leads · IDV & NCB Advisor · Daily Summary & Admin Report
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
