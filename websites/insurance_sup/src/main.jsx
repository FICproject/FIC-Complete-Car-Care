import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth, AuthPages } from '@cccp/shared-ui';
import { InsuranceSupPortal } from '../InsuranceSupPortal.jsx';
import './index.css';

function Protected({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="p-8 text-center text-sm text-slate-500">Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter basename="/insurance-sup-portal">
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<AuthPages mode="login" />} />
          <Route path="/insurance-sup/*" element={<Protected><InsuranceSupPortal /></Protected>} />
          <Route path="*" element={<Navigate to="/insurance-sup/dashboard" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
