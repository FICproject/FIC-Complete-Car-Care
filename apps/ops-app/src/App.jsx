import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth, AuthPages } from '@cccp/shared-ui';

const UserProfile = lazy(() => import('@cccp/shared-ui').then((m) => ({ default: m.UserProfile })));
const AdminPortal = lazy(() => import('@cccp/user-admin').then((m) => ({ default: m.AdminPortal })));
const ServiceSupPortal = lazy(() => import('@cccp/user-service-sup').then((m) => ({ default: m.ServiceSupPortal })));
const InsuranceSupPortal = lazy(() => import('@cccp/user-insurance-sup').then((m) => ({ default: m.InsuranceSupPortal })));

const OPS_ROLES = ['admin', 'service_sup', 'insurance_sup'];

function PageLoader() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center gap-4">
      <img src="/fic-logo.jpg" alt="FIC CCCP" className="w-16 h-16 rounded-full border-2 border-[#D97706] object-cover bg-white" />
      <div className="w-10 h-10 border-4 border-slate-200 border-t-[#0F294A] border-r-[#D97706] rounded-full animate-spin" />
      <p className="text-xs font-semibold text-[#0F294A] tracking-wide">Loading Operations Portal...</p>
    </div>
  );
}

function ProtectedOps({ roles, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route
              path="/login"
              element={
                <AuthPages
                  mode="login"
                  allowedRoles={OPS_ROLES}
                  wrongPortalMessage="Customers, Franchises & Technicians must sign in at http://localhost:5173/login"
                />
              }
            />
            <Route path="/profile" element={<ProtectedOps roles={OPS_ROLES}><UserProfile /></ProtectedOps>} />
            <Route path="/admin/*" element={<ProtectedOps roles={['admin']}><AdminPortal /></ProtectedOps>} />
            <Route path="/service-sup/*" element={<ProtectedOps roles={['service_sup']}><ServiceSupPortal /></ProtectedOps>} />
            <Route path="/insurance-sup/*" element={<ProtectedOps roles={['insurance_sup']}><InsuranceSupPortal /></ProtectedOps>} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}
