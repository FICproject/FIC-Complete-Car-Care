import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { TechProvider, useTech } from './store/techStore';
import TechLayout from './components/TechLayout';
import { TechLoginPage, TechRegisterPage, TechForgotPage, TechResetPage } from './pages/TechAuthPages';
import TechDashboard from './pages/TechDashboard';
import TechProfilePage from './pages/TechProfilePage';
import TechNotificationsPage from './pages/TechNotificationsPage';
import { TechRequestsPage, TechJobsPage, TechJobDetailsPage, TechSchedulePage } from './pages/TechRequestsAndJobs';
import {
  TechReportsPage,
  TechEarningsPage,
  TechReviewsPage,
  TechSupportPage,
  TechSettingsPage,
} from './pages/TechOtherPages';

function ProtectedTech({ children }) {
  const { state } = useTech();
  if (!state.isAuthenticated) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <TechProvider>
      <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '') || '/'}>
        <Routes>
          <Route path="/login" element={<TechLoginPage />} />
          <Route path="/register" element={<TechRegisterPage />} />
          <Route path="/forgot-password" element={<TechForgotPage />} />
          <Route path="/reset-password" element={<TechResetPage />} />

          <Route
            path="/"
            element={
              <ProtectedTech>
                <TechLayout />
              </ProtectedTech>
            }
          >
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<TechDashboard />} />
            <Route path="requests" element={<TechRequestsPage />} />
            <Route path="jobs" element={<TechJobsPage />} />
            <Route path="jobs/:id" element={<TechJobDetailsPage />} />
            <Route path="schedule" element={<TechSchedulePage />} />
            <Route path="reports" element={<TechReportsPage />} />
            <Route path="earnings" element={<TechEarningsPage />} />
            <Route path="reviews" element={<TechReviewsPage />} />
            <Route path="notifications" element={<TechNotificationsPage />} />
            <Route path="support" element={<TechSupportPage />} />
            <Route path="profile" element={<TechProfilePage />} />
            <Route path="settings" element={<TechSettingsPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </TechProvider>
  );
}
