import React from 'react';
import { useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  FileCheck2,
  ShieldAlert,
  Wallet,
  Car,
  BarChart3,
  Clock,
  ShieldCheck,
  Calculator,
} from 'lucide-react';
import { DashboardLayout, useAuth } from '@cccp/shared-ui';
import { InsuranceWorkspace } from './portal/InsuranceWorkspace';

const NAV = [
  { label: 'Dashboard', path: '/insurance-sup/dashboard', icon: LayoutDashboard },
  { label: 'Issued Policy Vault', path: '/insurance-sup/policies', icon: FileCheck2 },
  { label: 'Renewal Reminders', path: '/insurance-sup/renewals', icon: Clock },
  { label: 'Claim Assistance', path: '/insurance-sup/claims', icon: ShieldAlert },
  { label: 'Workshop & Tech Referrals', path: '/insurance-sup/referrals', icon: Wallet },
  { label: 'Service-to-Insurance Cross-Leads', path: '/insurance-sup/service-leads', icon: Car },
  { label: 'Partner Insurer Matrix', path: '/insurance-sup/partners', icon: ShieldCheck },
  { label: 'Advisor & IDV Tool', path: '/insurance-sup/advisor', icon: Calculator },
  { label: 'Daily Summary & Admin Report', path: '/insurance-sup/reports', icon: BarChart3 },
];

const PATH_TO_TAB = {
  '/insurance-sup': 'dashboard',
  '/insurance-sup/dashboard': 'dashboard',
  '/insurance-sup/policies': 'policies',
  '/insurance-sup/renewals': 'renewals',
  '/insurance-sup/claims': 'claims',
  '/insurance-sup/referrals': 'referrals',
  '/insurance-sup/service-leads': 'service-leads',
  '/insurance-sup/partners': 'partners',
  '/insurance-sup/advisor': 'advisor',
  '/insurance-sup/reports': 'reports',
  '/insurance-sup/profile': 'profile',
};

export function InsuranceSupPortal() {
  const location = useLocation();
  const { user } = useAuth();
  const externalTab = PATH_TO_TAB[location.pathname] || 'dashboard';
  const activeNav = NAV.find((n) => n.path === location.pathname) || NAV[0];

  return (
    <DashboardLayout navItems={NAV} pageTitle={activeNav.label}>
      <InsuranceWorkspace externalTab={externalTab} user={user} />
    </DashboardLayout>
  );
}

export default InsuranceSupPortal;
