import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth, AuthPages, UserProfile } from '@cccp/shared-ui';
import { LandingPage, CustomerPortal } from '@cccp/user-customer';
import { FranchisePortal, FranchiseRegister, FranchiseKycHolding } from '@cccp/user-franchise';
import { TechnicianPortal } from '@cccp/user-technician';

const PUBLIC_ROLES = ['customer', 'franchise_owner', 'technician'];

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
          <Route
            path="/register"
            element={
              <AuthPages
                mode="register"
                allowedRoles={PUBLIC_ROLES}
              />
            }
          />
          <Route path="/franchise/register" element={<FranchiseRegister />} />
          <Route path="/franchise/kyc-status" element={<FranchiseKycHolding />} />

          <Route
            path="/profile"
            element={
              <ProtectedPublic roles={PUBLIC_ROLES}>
                <UserProfile />
              </ProtectedPublic>
            }
          />
          <Route
            path="/customer/*"
            element={
              <ProtectedPublic roles={['customer']}>
                <CustomerPortal />
              </ProtectedPublic>
            }
          />
          <Route
            path="/franchise/*"
            element={
              <ProtectedPublic roles={['franchise_owner']}>
                <FranchisePortal />
              </ProtectedPublic>
            }
          />
          <Route
            path="/technician/*"
            element={
              <ProtectedPublic roles={['technician']}>
                <TechnicianPortal />
              </ProtectedPublic>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
