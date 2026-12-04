import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth, AuthPages, UserProfile } from '@cccp/shared-ui';
import { TechnicianPortal } from '@cccp/user-technician';

function ProtectedTechnician({ children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'technician') return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<AuthPages mode="login" />} />
          <Route path="/profile" element={<ProtectedTechnician><UserProfile /></ProtectedTechnician>} />
          <Route path="/technician/*" element={<ProtectedTechnician><TechnicianPortal /></ProtectedTechnician>} />
          <Route path="*" element={<Navigate to="/technician/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
