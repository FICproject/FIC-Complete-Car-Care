import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, ArrowLeft, CheckCircle2, AlertCircle } from 'lucide-react';

const TOKEN_KEY = 'cccp_franchise_reset_token_v1';

export function FranchiseForgotPasswordPage() {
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
    const token = `frn_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(
      TOKEN_KEY,
      JSON.stringify({ token, email: email.trim(), expiresAt: Date.now() + 15 * 60 * 1000, used: false })
    );
    setSentToken(token);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 shadow-xl p-8 space-y-5">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-[#0A2A5E]">Forgot Password?</h1>
          <p className="text-xs text-slate-500 mt-1">
            Enter your registered email address to receive a password reset link.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-medium flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" /> {error}
          </div>
        )}

        {sentToken ? (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-3 text-xs text-emerald-800">
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              Password reset link has been sent to your registered email address.
            </div>
            <Link
              to={`/franchise/reset-password?token=${sentToken}`}
              className="block w-full text-center py-2.5 rounded-xl bg-[#0A2A5E] text-white font-semibold hover:bg-[#08214B]"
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
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0A2A5E]/20"
              />
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#0A2A5E] hover:bg-[#08214B] text-white font-semibold text-sm"
            >
              Send Reset Link
            </button>
          </form>
        )}

        <div className="text-center">
          <Link to="/franchise/login" className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
}

export function FranchiseResetPasswordPage() {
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
    const raw = localStorage.getItem(TOKEN_KEY);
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
    localStorage.setItem(TOKEN_KEY, JSON.stringify({ ...saved, used: true }));
    setSuccess(true);
    setTimeout(() => navigate('/franchise/login'), 1800);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 shadow-xl p-8 space-y-5">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-[#0A2A5E]">Reset Password</h1>
          <p className="text-xs text-slate-500 mt-1">Create a new password for your franchise account.</p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-medium flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" /> {error}
          </div>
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
            <button type="submit" className="w-full py-3 rounded-xl bg-[#0A2A5E] hover:bg-[#08214B] text-white font-semibold text-sm">
              Reset Password
            </button>
          </form>
        )}

        <div className="text-center">
          <Link to="/franchise/login" className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
}
