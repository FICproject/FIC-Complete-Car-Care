import React, { useState } from 'react';
import { Building2, Mail, Lock, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { useFranchise } from '../store/franchiseStore';

export default function AuthScreen() {
  const { login } = useFranchise();
  const [mode, setMode] = useState('login'); // 'login' | 'forgot'
  const [email, setEmail] = useState('owner@cccp.in');
  const [password, setPassword] = useState('franchise123');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const handleLogin = (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password.trim()) {
      setError('Email and password are required.');
      return;
    }
    const res = login(email.trim(), password);
    if (res && res.success === false) {
      setError(res.message || 'Invalid credentials.');
    }
  };

  const handleForgot = (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) {
      setError('Enter a valid registered email.');
      return;
    }
    setSent(true);
  };

  return (
    <div className="min-h-screen bg-neutral-50 flex flex-col justify-center px-5 py-8 max-w-md mx-auto">
      <div className="flex flex-col items-center mb-8">
        <div className="w-14 h-14 rounded-2xl bg-neutral-900 text-white flex items-center justify-center mb-3 shadow-sm">
          <Building2 className="w-7 h-7" strokeWidth={1.75} />
        </div>
        <h1 className="text-2xl font-bold text-neutral-900">CCCP Franchise</h1>
        <p className="text-xs text-neutral-500 mt-1">Franchise Owner Operations</p>
      </div>

      <div className="bg-white rounded-2xl border border-neutral-200 p-6 shadow-sm space-y-5">
        {mode === 'forgot' ? (
          <form onSubmit={handleForgot} className="space-y-4">
            <button
              type="button"
              onClick={() => { setMode('login'); setSent(false); setError(''); }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-600"
            >
              <ArrowLeft className="w-4 h-4" strokeWidth={1.75} /> Back to Login
            </button>
            <h2 className="text-lg font-bold text-neutral-900">Reset Password</h2>
            {sent ? (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                Reset link sent to {email}.
              </div>
            ) : (
              <>
                <div className="relative">
                  <Mail className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Registered Email"
                    className="w-full pl-10 pr-4 py-3 border border-neutral-200 rounded-xl text-sm"
                  />
                </div>
                {error && <p className="text-xs text-red-600">{error}</p>}
                <button type="submit" className="w-full py-3 rounded-xl bg-neutral-900 text-white text-sm font-semibold">
                  Send Reset Link
                </button>
              </>
            )}
          </form>
        ) : (
          <form onSubmit={handleLogin} className="space-y-3.5">
            <h2 className="text-lg font-bold text-neutral-900">Franchise Login</h2>
            <div className="relative">
              <Mail className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email Address"
                className="w-full pl-10 pr-4 py-3 border border-neutral-200 rounded-xl text-sm"
              />
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="w-full pl-10 pr-4 py-3 border border-neutral-200 rounded-xl text-sm"
              />
            </div>
            <div className="flex justify-end">
              <button type="button" onClick={() => setMode('forgot')} className="text-xs font-semibold text-neutral-600">
                Forgot Password?
              </button>
            </div>
            {error && <p className="text-xs text-red-600">{error}</p>}
            <button type="submit" className="w-full py-3 rounded-xl bg-neutral-900 text-white text-sm font-semibold">
              Login
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
