import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth, AuthPages } from '@cccp/shared-ui';
import { LandingPage } from '@cccp/user-customer';

const UserProfile = lazy(() => import('@cccp/shared-ui').then((m) => ({ default: m.UserProfile })));
const CustomerPortal = lazy(() => import('@cccp/user-customer').then((m) => ({ default: m.CustomerPortal })));
const FranchisePortal = lazy(() => import('@cccp/user-franchise').then((m) => ({ default: m.FranchisePortal })));
const FranchiseRegister = lazy(() => import('@cccp/user-franchise').then((m) => ({ default: m.FranchiseRegister })));
const FranchiseKycHolding = lazy(() => import('@cccp/user-franchise').then((m) => ({ default: m.FranchiseKycHolding })));
const TechnicianPortal = lazy(() => import('@cccp/user-technician').then((m) => ({ default: m.TechnicianPortal })));

const PUBLIC_ROLES = ['customer', 'franchise_owner', 'technician'];

function PageLoader() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center gap-4">
      <img src="/fic-logo.jpg" alt="FIC CCCP" className="w-16 h-16 rounded-full border-2 border-[#D97706] object-cover bg-white" />
      <div className="w-10 h-10 border-4 border-slate-200 border-t-[#0F294A] border-r-[#D97706] rounded-full animate-spin" />
      <p className="text-xs font-semibold text-[#0F294A] tracking-wide">Loading Portal...</p>
    </div>
  );
}

function ProtectedPublic({ roles, children }) {
  const { user, kycStatus } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/login" replace />;
  if (user.role === 'franchise_owner' && kycStatus !== 'verified') {
    return <Navigate to="/franchise/kyc-status" replace />;
  }
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route
              path="/login"
              element={
                <AuthPages
                  mode="login"
                  allowedRoles={PUBLIC_ROLES}
                  wrongPortalMessage="Internal staff (Admin & Supervisors) must sign in at http://localhost:5176/login"
                />
              }
            />
            <Route path="/register" element={<AuthPages mode="register" allowedRoles={PUBLIC_ROLES} />} />
            <Route path="/franchise/register" element={<FranchiseRegister />} />
            <Route path="/franchise/kyc-status" element={<FranchiseKycHolding />} />

            <Route path="/profile" element={<ProtectedPublic roles={PUBLIC_ROLES}><UserProfile /></ProtectedPublic>} />
            <Route path="/customer/*" element={<ProtectedPublic roles={['customer']}><CustomerPortal /></ProtectedPublic>} />
            <Route path="/franchise/*" element={<ProtectedPublic roles={['franchise_owner']}><FranchisePortal /></ProtectedPublic>} />
            <Route path="/technician/*" element={<ProtectedPublic roles={['technician']}><TechnicianPortal /></ProtectedPublic>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}
