import React, { useState } from 'react';
import { ServiceBookingsPage, JobManagementPage } from './BookingsAndJobsPages';
import {
  TechnicianManagementPage,
  ScheduleManagementPage,
  VehicleManagementPage,
  ServiceReportsPage,
  CustomerManagementPage,
} from './OperationsPages';
import {
  BillingPage,
  PaymentsPage,
  FinancePage,
  TechnicianPaymentsPage,
  ServiceCentresPage,
  ReviewsPage,
  ProfilePage,
  SupportPage,
} from './FinanceAndBusinessPages';
import BusinessAnalyticsPage from './BusinessAnalyticsPage';

function TabbedHub({ title, tabs }) {
  const [activeKey, setActiveKey] = useState(tabs[0].key);
  const current = tabs.find((t) => t.key === activeKey) || tabs[0];
  const ActiveComponent = current.component;

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-2 shadow-sm flex flex-wrap items-center gap-1.5">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveKey(tab.key)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
              activeKey === tab.key
                ? 'bg-[#2563EB] text-white shadow-sm'
                : 'text-slate-600 hover:bg-blue-50 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <ActiveComponent />
    </div>
  );
}

export function BookingsAndJobsHub() {
  return (
    <TabbedHub
      title="Bookings & Jobs"
      tabs={[
        { key: 'bookings', label: 'Service Bookings', component: ServiceBookingsPage },
        { key: 'jobs', label: 'Job Management', component: JobManagementPage },
        { key: 'schedule', label: 'Schedule', component: ScheduleManagementPage },
      ]}
    />
  );
}

export function TechniciansHub() {
  return (
    <TabbedHub
      title="Technicians"
      tabs={[
        { key: 'team', label: 'Technician Management', component: TechnicianManagementPage },
        { key: 'payments', label: 'Technician Payments', component: TechnicianPaymentsPage },
      ]}
    />
  );
}

export function FinanceHub() {
  return (
    <TabbedHub
      title="Finance"
      tabs={[
        { key: 'billing', label: 'Billing & Invoices', component: BillingPage },
        { key: 'payments', label: 'Payments & Transactions', component: PaymentsPage },
        { key: 'revenue', label: 'Revenue & Expenses', component: FinancePage },
      ]}
    />
  );
}

export function ReportsAndAnalyticsHub() {
  return (
    <TabbedHub
      title="Reports & Analytics"
      tabs={[
        { key: 'analytics', label: 'Business Analytics', component: BusinessAnalyticsPage },
        { key: 'service-reports', label: 'Service Reports', component: ServiceReportsPage },
        { key: 'reviews', label: 'Ratings & Reviews', component: ReviewsPage },
      ]}
    />
  );
}

export function SettingsHub() {
  return (
    <TabbedHub
      title="Settings"
      tabs={[
        { key: 'profile', label: 'My Profile', component: ProfilePage },
        { key: 'centres', label: 'Service Centres', component: ServiceCentresPage },
        { key: 'support', label: 'Help & Support', component: SupportPage },
      ]}
    />
  );
}
