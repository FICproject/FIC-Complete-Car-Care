import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth, AutoHideScrollbar } from '@cccp/shared-ui';
import AdminLoginPage from './pages/AdminLoginPage.jsx';
import { AdminPortal } from '../AdminPortal.jsx';
import { ServiceSupPortal } from '../../service_sup/ServiceSupPortal.jsx';
import { InsuranceSupPortal } from '../../insurance_sup/InsuranceSupPortal.jsx';
import './index.css';

const ROLE_DASHBOARD = {
  admin: '/admin/dashboard',
  service_sup: '/service-sup/dashboard',
  insurance_sup: '/insurance-sup/dashboard',
};

function Protected({ allowedRole, children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="p-8 text-center text-sm text-slate-500">Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRole && user.role !== allowedRole) {
    return <Navigate to={ROLE_DASHBOARD[user.role] || '/login'} replace />;
  }
  return children;
}

function RoleHomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <div className="p-8 text-center text-sm text-slate-500">Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={ROLE_DASHBOARD[user.role] || '/login'} replace />;
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '') || '/'}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<AdminLoginPage />} />
          <Route
            path="/admin/*"
            element={
              <Protected allowedRole="admin">
                <AdminPortal />
              </Protected>
            }
          />
          <Route
            path="/service-sup/*"
            element={
              <Protected allowedRole="service_sup">
                <ServiceSupPortal />
              </Protected>
            }
          />
          <Route
            path="/insurance-sup/*"
            element={
              <Protected allowedRole="insurance_sup">
                <InsuranceSupPortal />
              </Protected>
            }
          />
          <Route path="*" element={<RoleHomeRedirect />} />
        </Routes>
        <AutoHideScrollbar />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
