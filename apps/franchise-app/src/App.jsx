import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth, AuthPages, UserProfile } from '@cccp/shared-ui';
import { FranchisePortal, FranchiseRegister, FranchiseKycHolding } from '@cccp/user-franchise';

function ProtectedFranchise({ children }) {
  const { user, kycStatus } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'franchise_owner') return <Navigate to="/login" replace />;
  if (kycStatus !== 'verified') return <Navigate to="/franchise/kyc-status" replace />;
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<AuthPages mode="login" />} />
          <Route path="/franchise/register" element={<FranchiseRegister />} />
          <Route path="/franchise/kyc-status" element={<FranchiseKycHolding />} />
          <Route path="/profile" element={<ProtectedFranchise><UserProfile /></ProtectedFranchise>} />
          <Route path="/franchise/*" element={<ProtectedFranchise><FranchisePortal /></ProtectedFranchise>} />
          <Route path="*" element={<Navigate to="/franchise/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
