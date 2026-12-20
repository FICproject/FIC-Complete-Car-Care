import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth, AuthPages, UserProfile } from '@cccp/shared-ui';
import { AdminPortal } from '@cccp/user-admin';
import { ServiceSupPortal } from '@cccp/user-service-sup';
import { InsuranceSupPortal } from '@cccp/user-insurance-sup';

function ProtectedOps({ roles, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Routes>
          <Route path="/login" element={<AuthPages mode="login" />} />
          <Route path="/profile" element={<ProtectedOps roles={['admin', 'service_sup', 'insurance_sup']}><UserProfile /></ProtectedOps>} />
          <Route path="/admin/*" element={<ProtectedOps roles={['admin']}><AdminPortal /></ProtectedOps>} />
          <Route path="/service-sup/*" element={<ProtectedOps roles={['service_sup']}><ServiceSupPortal /></ProtectedOps>} />
          <Route path="/insurance-sup/*" element={<ProtectedOps roles={['insurance_sup']}><InsuranceSupPortal /></ProtectedOps>} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
