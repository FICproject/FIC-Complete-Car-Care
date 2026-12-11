import React, { useState } from 'react';
import { Car, Mail, Lock, User, Phone, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { useCustomer } from '../context/CustomerContext';

export default function AuthScreen() {
  const { login, register } = useCustomer();
  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'forgot'
  const [email, setEmail] = useState('aarav.sharma@example.com');
  const [password, setPassword] = useState('password123');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [forgotSuccess, setForgotSuccess] = useState(false);

  const handleLogin = (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password.trim()) {
      setError('Please enter your email and password.');
      return;
    }
    const res = login(email.trim(), password);
    if (res && res.success === false) {
      setError(res.message || 'Invalid credentials.');
    }
  };

  const handleRegister = (e) => {
    e.preventDefault();
    setError('');
    if (!name.trim() || !email.trim() || !phone.trim() || !password.trim()) {
      setError('All fields are required.');
      return;
    }
    register({ name: name.trim(), email: email.trim(), phone: phone.trim(), password });
  };

  const handleForgot = (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) {
      setError('Please enter a valid registered email address.');
      return;
    }
    setForgotSuccess(true);
  };

  return (
    <div className="min-h-screen bg-neutral-50 flex flex-col justify-center px-5 py-8 max-w-md mx-auto">
      <div className="flex flex-col items-center mb-8">
        <div className="w-14 h-14 rounded-2xl bg-neutral-900 text-white flex items-center justify-center mb-3 shadow-sm">
          <Car className="w-7 h-7" strokeWidth={1.75} />
        </div>
        <h1 className="text-2xl font-bold text-neutral-900">CCCP Customer</h1>
        <p className="text-xs text-neutral-500 mt-1">Complete Car Care Platform</p>
      </div>

      <div className="bg-white rounded-2xl border border-neutral-200 p-6 shadow-sm space-y-5">
        {mode === 'forgot' ? (
          <form onSubmit={handleForgot} className="space-y-4">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setForgotSuccess(false);
                setError('');
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-600"
            >
              <ArrowLeft className="w-4 h-4" strokeWidth={1.75} /> Back to Login
            </button>
            <div>
              <h2 className="text-lg font-bold text-neutral-900">Forgot Password</h2>
              <p className="text-xs text-neutral-500 mt-0.5">
                Enter your registered email address to reset your password.
              </p>
            </div>
            {forgotSuccess ? (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                Password reset link sent to {email}.
              </div>
            ) : (
              <>
                <div className="relative">
                  <Mail className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Registered Email Address"
                    className="w-full pl-10 pr-4 py-3 border border-neutral-200 rounded-xl text-sm"
                  />
                </div>
                {error && <p className="text-xs text-red-600">{error}</p>}
                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-neutral-900 text-white text-sm font-semibold"
                >
                  Send Reset Link
                </button>
              </>
            )}
          </form>
        ) : mode === 'register' ? (
          <form onSubmit={handleRegister} className="space-y-3.5">
            <h2 className="text-lg font-bold text-neutral-900">Create Account</h2>
            <div className="relative">
              <User className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full Name"
                className="w-full pl-10 pr-4 py-3 border border-neutral-200 rounded-xl text-sm"
              />
            </div>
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
              <Phone className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Mobile Number"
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
            {error && <p className="text-xs text-red-600">{error}</p>}
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-neutral-900 text-white text-sm font-semibold"
            >
              Register
            </button>
            <p className="text-center text-xs text-neutral-500">
              Already have an account?{' '}
              <button type="button" onClick={() => setMode('login')} className="font-semibold text-neutral-900">
                Login
              </button>
            </p>
          </form>
        ) : (
          <form onSubmit={handleLogin} className="space-y-3.5">
            <h2 className="text-lg font-bold text-neutral-900">Customer Login</h2>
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
              <button
                type="button"
                onClick={() => {
                  setMode('forgot');
                  setError('');
                }}
                className="text-xs font-semibold text-neutral-600"
              >
                Forgot Password?
              </button>
            </div>
            {error && <p className="text-xs text-red-600">{error}</p>}
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-neutral-900 text-white text-sm font-semibold"
            >
              Login
            </button>
            <p className="text-center text-xs text-neutral-500">
              New to CCCP?{' '}
              <button type="button" onClick={() => setMode('register')} className="font-semibold text-neutral-900">
                Register
              </button>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
