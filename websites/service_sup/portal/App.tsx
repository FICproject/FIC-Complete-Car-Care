/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BookingInspectorDrawer } from './components/common/BookingInspectorDrawer';
import { CommandPalette } from './components/common/CommandPalette';
import {
  DailyReportModal,
  EscalationModal,
  LogDelayModal,
  ProductDetailModal,
  ProductFormModal,
} from './components/common/Modals';
import { ToastContainer } from './components/common/ToastContainer';
import { Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { PortalProvider, usePortal } from './context/PortalContext';
import { BookingsView } from './views/BookingsView';
import { CustomerQueriesView } from './views/CustomerQueriesView';
import { DailyReportsView } from './views/DailyReportsView';
import { DashboardView } from './views/DashboardView';
import { FranchiseSlaView } from './views/FranchiseSlaView';
import { ProcurementStoreView } from './views/ProcurementStoreView';
import { QcPhotoQueueView } from './views/QcPhotoQueueView';
import { ServiceRevenueView } from './views/ServiceRevenueView';
import { ServicesListingView } from './views/ServicesListingView';
import { TechnicianScorecardView } from './views/TechnicianScorecardView';

function PortalShell() {
  const { activeTab } = usePortal();

  const renderActiveView = () => {
    switch (activeTab) {
      case 'dashboard':
        return <DashboardView />;
      case 'bookings':
        return <BookingsView />;
      case 'queries':
        return <CustomerQueriesView />;
      case 'franchises':
        return <FranchiseSlaView />;
      case 'services':
        return <ServicesListingView />;
      case 'revenue':
        return <ServiceRevenueView />;
      case 'qc':
        return <QcPhotoQueueView />;
      case 'scorecard':
        return <TechnicianScorecardView />;
      case 'store':
        return <ProcurementStoreView />;
      case 'reports':
        return <DailyReportsView />;
    }
  };

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] text-slate-900">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar />
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 lg:px-8 lg:py-7">
          {renderActiveView()}
        </main>
      </div>

      {/* Global Overlays, Inspector Drawer & Operational Modals */}
      <CommandPalette />
      <BookingInspectorDrawer />
      <LogDelayModal />
      <EscalationModal />
      <DailyReportModal />
      <ProductFormModal />
      <ProductDetailModal />
      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <PortalProvider>
      <PortalShell />
    </PortalProvider>
  );
}
