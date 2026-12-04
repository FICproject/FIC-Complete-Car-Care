import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth, AuthPages, UserProfile } from '@cccp/shared-ui';
import { LandingPage, CustomerPortal } from '@cccp/user-customer';

function ProtectedCustomer({ children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'customer') return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<AuthPages mode="login" />} />
          <Route path="/register" element={<AuthPages mode="register" />} />
          <Route path="/profile" element={<ProtectedCustomer><UserProfile /></ProtectedCustomer>} />
          <Route path="/customer/*" element={<ProtectedCustomer><CustomerPortal /></ProtectedCustomer>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
