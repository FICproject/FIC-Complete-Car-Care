import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation, Link } from 'react-router-dom';
import { CustomerProvider, useCustomer } from './context/CustomerContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import AutoHideScrollbar from './components/AutoHideScrollbar';
import BecomePartnerPage from './pages/BecomePartnerPage';
import FranchiseRegisterPage from './pages/FranchiseRegisterPage';
import {
  HomePage,
  AboutPage,
  ServicesPage,
  ServiceDetailsPage,
  OffersPage,
  ContactPage,
} from './pages/PublicPages';
import ServiceCentersPage from './pages/ServiceCentersPage';
import MyVehiclesPage from './pages/MyVehiclesPage';
import MyBookingsPage from './pages/MyBookingsPage';
import DashboardPage from './pages/DashboardPage';
import EmergencyAssistancePage from './pages/EmergencyAssistancePage';
import NotificationsPage from './pages/NotificationsPage';
import TrackServicePage from './pages/TrackServicePage';
import PartnerWithUsPage from './pages/PartnerWithUsPage';
import { PrivacyPolicyPage, TermsAndConditionsPage } from './pages/LegalPages';
import {
  LoginPage,
  RegisterPage,
  ForgotPasswordPage,
  ProfilePage,
  BookServicePage,
  BookingDetailsPage,
  PaymentPage,
  ServiceHistoryPage,
  InvoicesPage,
  ReviewsPage,
  SupportPage,
  SettingsPage,
  InsuranceDetailsPage,
} from './pages/AccountAndBookingPages';

function ProtectedRoute({ children }) {
  const { isAuthenticated, isAuthChecking } = useCustomer();
  const location = useLocation();
  if (isAuthChecking) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-slate-500">
          <div className="w-8 h-8 border-2 border-[#E5091B] border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-medium">Restoring your session...</p>
        </div>
      </div>
    );
  }
  if (!isAuthenticated) {
    const returnTo = `${location.pathname}${location.search}`;
    sessionStorage.setItem('cccp_return_to', returnTo);
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: returnTo, message: 'Please log in or create an account to continue.' }}
      />
    );
  }
  return children;
}

function AnimatedRoutes() {
  const location = useLocation();
  return (
    <div key={location.pathname} className="animate-page-enter">
      <Routes location={location}>
        <Route path="/" element={<HomePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/services" element={<ServicesPage />} />
        <Route path="/services/:id" element={<ServiceDetailsPage />} />
        <Route path="/centers" element={<ServiceCentersPage />} />
        <Route path="/offers" element={<OffersPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/become-partner" element={<BecomePartnerPage />} />
        <Route path="/franchise-register" element={<FranchiseRegisterPage />} />
        <Route path="/partner-register" element={<FranchiseRegisterPage />} />
        <Route path="/privacy" element={<PrivacyPolicyPage />} />
        <Route path="/privacy-policy" element={<Navigate to="/privacy" replace />} />
        <Route path="/terms" element={<TermsAndConditionsPage />} />
        <Route path="/terms-and-conditions" element={<Navigate to="/terms" replace />} />

        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />

        <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
        <Route path="/vehicles" element={<ProtectedRoute><MyVehiclesPage /></ProtectedRoute>} />
        <Route path="/book" element={<ProtectedRoute><BookServicePage /></ProtectedRoute>} />
        <Route path="/bookings" element={<ProtectedRoute><MyBookingsPage /></ProtectedRoute>} />
        <Route path="/bookings/:id" element={<ProtectedRoute><BookingDetailsPage /></ProtectedRoute>} />
        <Route path="/track" element={<ProtectedRoute><Navigate to="/bookings" replace /></ProtectedRoute>} />
        <Route path="/payment/:bookingId" element={<ProtectedRoute><PaymentPage /></ProtectedRoute>} />
        <Route path="/history" element={<ProtectedRoute><ServiceHistoryPage /></ProtectedRoute>} />
        <Route path="/invoices" element={<ProtectedRoute><InvoicesPage /></ProtectedRoute>} />
        <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
        <Route path="/reviews" element={<ProtectedRoute><ReviewsPage /></ProtectedRoute>} />
        <Route path="/support" element={<ProtectedRoute><SupportPage /></ProtectedRoute>} />
        <Route path="/insurance" element={<InsuranceDetailsPage />} />
        <Route path="/emergency" element={<ProtectedRoute><EmergencyAssistancePage /></ProtectedRoute>} />
        <Route path="/partner-with-us" element={<ProtectedRoute><PartnerWithUsPage /></ProtectedRoute>} />
        <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}

function AppShell() {
  const { isAuthenticated } = useCustomer();
  const location = useLocation();
  React.useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);
  const hideFooter = isAuthenticated || ['/login', '/register', '/forgot-password', '/franchise-register', '/partner-register'].includes(location.pathname);
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />
      <main className="flex-1">
        <AnimatedRoutes />
      </main>
      {!hideFooter ? (
        <Footer />
      ) : (
        <footer className="border-t border-slate-200 bg-white py-3.5 px-4 text-xs text-slate-500">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
            <span>© Copyright reserved to Forge India Connect Pvt. Ltd.</span>
            <div className="flex items-center gap-5">
              <Link to="/privacy" className="hover:text-[#171717] transition-colors">Privacy Policy</Link>
              <Link to="/terms" className="hover:text-[#171717] transition-colors">Terms &amp; Conditions</Link>
            </div>
          </div>
        </footer>
      )}
      <AutoHideScrollbar />
    </div>
  );
}

export default function App() {
  return (
    <CustomerProvider>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </CustomerProvider>
  );
}
