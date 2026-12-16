import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ClipboardList,
  FileCheck2,
  ShieldAlert,
  Wallet,
  Car,
  BarChart3,
  Clock,
  ShieldCheck,
  Calculator,
} from 'lucide-react';
import { DashboardLayout, useAuth, UserProfilePanel } from '@cccp/shared-ui';
import { InsuranceWorkspace } from './portal/InsuranceWorkspace';

const NAV = [
  { label: 'Dashboard', path: '/insurance-sup/dashboard', icon: LayoutDashboard, section: 'Overview' },
  { label: 'Insurance Leads', path: '/insurance-sup/leads', icon: ClipboardList, section: 'Policies' },
  { label: 'Issued Policies', path: '/insurance-sup/policies', icon: FileCheck2, section: 'Policies' },
  { label: 'Renewals', path: '/insurance-sup/renewals', icon: Clock, section: 'Policies' },
  { label: 'Claims', path: '/insurance-sup/claims', icon: ShieldAlert, section: 'Claims & Referrals' },
  { label: 'Staff Referrals', path: '/insurance-sup/referrals', icon: Wallet, section: 'Claims & Referrals' },
  { label: 'Garage Leads', path: '/insurance-sup/service-leads', icon: Car, section: 'Claims & Referrals' },
  { label: 'Insurance Companies', path: '/insurance-sup/partners', icon: ShieldCheck, section: 'Tools & Reports' },
  { label: 'Price Calculator', path: '/insurance-sup/advisor', icon: Calculator, section: 'Tools & Reports' },
  { label: 'Daily Reports', path: '/insurance-sup/reports', icon: BarChart3, section: 'Tools & Reports' },
];

const PAGE_SUBTITLES = {
  '/insurance-sup': 'Daily summary of insurance leads, issued policies, renewals, and active claims.',
  '/insurance-sup/dashboard': 'Daily summary of insurance leads, issued policies, renewals, and active claims.',
  '/insurance-sup/leads': 'Call customers, share car insurance prices, and issue new policies.',
  '/insurance-sup/policies': 'View issued car policies, check PDF delivery, and track renewal dates.',
  '/insurance-sup/renewals': 'See cars whose insurance is expiring soon or already expired.',
  '/insurance-sup/claims': 'Help customers with accident repairs, documents, and garage claims.',
  '/insurance-sup/referrals': 'Track referrals from garages and technicians along with their rewards.',
  '/insurance-sup/service-leads': 'Turn garage service customers with expiring insurance into new leads.',
  '/insurance-sup/partners': 'Simple list of our partner insurance companies, repair garages, and helpline numbers.',
  '/insurance-sup/advisor': 'Simple car insurance estimator to explain car value, discounts, and prices in plain words.',
  '/insurance-sup/reports': 'Submit your end-of-day policy count and earnings report to Main Admin.',
  '/insurance-sup/profile': 'View and edit your personal account details or update your password.',
};

const PATH_TO_TAB = {
  '/insurance-sup': 'overview',
  '/insurance-sup/dashboard': 'overview',
  '/insurance-sup/leads': 'leads',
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
  const navigate = useNavigate();
  const { user } = useAuth();
  const externalTab = PATH_TO_TAB[location.pathname] || 'overview';
  const activeNav = NAV.find((n) => n.path === location.pathname) || NAV[0];
  const pageTitle = location.pathname === '/insurance-sup/profile' ? 'My Profile' : activeNav.label;
  const subtitle = PAGE_SUBTITLES[location.pathname] || PAGE_SUBTITLES['/insurance-sup/dashboard'];

  return (
    <DashboardLayout navItems={NAV} title={pageTitle} subtitle={subtitle}>
      {location.pathname === '/insurance-sup/profile' ? (
        <UserProfilePanel />
      ) : (
        <InsuranceWorkspace
          externalTab={externalTab}
          user={user}
          onNavigatePath={(targetPath) => navigate(targetPath)}
        />
      )}
    </DashboardLayout>
  );
}

export default InsuranceSupPortal;
