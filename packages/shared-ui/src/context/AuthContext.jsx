import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../lib/api';
import { portalRealtime } from '../lib/realtime';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('fic_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [franchise, setFranchise] = useState(() => {
    const saved = localStorage.getItem('fic_franchise');
    return saved ? JSON.parse(saved) : null;
  });
  const [kycStatus, setKycStatus] = useState(() => localStorage.getItem('fic_kyc') || 'verified');
  const [loading, setLoading] = useState(false);

  const saveSession = (data) => {
    localStorage.setItem('fic_token', data.token);
    localStorage.setItem('fic_user', JSON.stringify(data.user));
    localStorage.setItem('fic_kyc', data.kycStatus || 'verified');
    if (data.franchise) localStorage.setItem('fic_franchise', JSON.stringify(data.franchise));
    else localStorage.removeItem('fic_franchise');
    setUser(data.user);
    setFranchise(data.franchise || null);
    setKycStatus(data.kycStatus || 'verified');
    if (data.token) portalRealtime.updateToken(data.token);
  };

  const login = async (identifier, password) => {
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { identifier, password });
      saveSession(res.data);
      return res.data;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('fic_token');
    localStorage.removeItem('fic_user');
    localStorage.removeItem('fic_franchise');
    localStorage.removeItem('fic_kyc');
    setUser(null);
    setFranchise(null);
    setKycStatus('verified');
    portalRealtime.disconnect();
  };

  const refreshProfile = async () => {
    if (!localStorage.getItem('fic_token')) return;
    try {
      const res = await api.get('/auth/me/profile');
      setUser(res.data.user);
      setFranchise(res.data.franchise || null);
      if (res.data.franchise) {
        setKycStatus(res.data.franchise.kycStatus);
        localStorage.setItem('fic_kyc', res.data.franchise.kycStatus);
      }
      localStorage.setItem('fic_user', JSON.stringify(res.data.user));
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    refreshProfile();
    const token = localStorage.getItem('fic_token');
    if (token) portalRealtime.connect(token);
  }, []);

  return (
    <AuthContext.Provider value={{ user, franchise, kycStatus, loading, login, logout, saveSession, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
