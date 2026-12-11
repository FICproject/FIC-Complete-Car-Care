import React, { useState } from 'react';
import {
  LayoutDashboard,
  CalendarCheck,
  AlertTriangle,
  Users,
  Menu,
  Bell,
  ArrowLeft,
} from 'lucide-react';
import { FranchiseProvider, useFranchise } from './store/franchiseStore';
import AuthScreen from './screens/AuthScreen';
import DashboardScreen from './screens/DashboardScreen';
import BookingsJobsScreen from './screens/BookingsJobsScreen';
import OperationsScreen from './screens/OperationsScreen';
import ManageScreen from './screens/ManageScreen';

const TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'bookings', label: 'Bookings', icon: CalendarCheck },
  { id: 'emergency', label: 'Emergency', icon: AlertTriangle },
  { id: 'operations', label: 'Operations', icon: Users },
  { id: 'more', label: 'More', icon: Menu },
];

function MobileShell() {
  const { isAuthenticated, data } = useFranchise();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [subpage, setSubpage] = useState(null);

  if (!isAuthenticated) {
    return <AuthScreen />;
  }

  const unread = (data.notifications || []).filter((n) => !n.read).length;
  const newSos = (data.emergencyBookings || []).filter((e) => e.status === 'New').length;

  const openSubpage = (page) => {
    setActiveTab('more');
    setSubpage(page);
  };

  const handleTab = (id) => {
    setActiveTab(id);
    setSubpage(null);
  };

  const title = subpage
    ? subpage.replace('-', ' ').replace(/\b\w/g, (c) => c.toUpperCase())
    : TABS.find((t) => t.id === activeTab)?.label || 'Franchise';

  return (
    <div className="min-h-screen bg-neutral-50 max-w-md mx-auto flex flex-col border-x border-neutral-200">
      <header className="sticky top-0 z-40 bg-white border-b border-neutral-200 px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          {subpage && (
            <button type="button" onClick={() => setSubpage(null)} className="p-1.5 -ml-1.5 rounded-lg hover:bg-neutral-100">
              <ArrowLeft className="w-5 h-5 text-neutral-800" strokeWidth={1.75} />
            </button>
          )}
          <h1 className="text-base font-bold text-neutral-900">{title}</h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleTab('emergency')}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-red-50 text-red-600 text-xs font-semibold"
          >
            <AlertTriangle className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>SOS</span>
            {newSos > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-red-600 text-white text-[10px] leading-none">
                {newSos}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => openSubpage('notifications')}
            className="relative p-2 rounded-xl bg-neutral-100 text-neutral-700"
          >
            <Bell className="w-4 h-4" strokeWidth={1.75} />
            {unread > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-neutral-900 text-white text-[10px] font-bold flex items-center justify-center">
                {unread}
              </span>
            )}
          </button>
        </div>
      </header>

      <main className="flex-1 pb-20 overflow-y-auto">
        {activeTab === 'dashboard' && (
          <DashboardScreen onNavigate={handleTab} onOpenSubpage={openSubpage} />
        )}
        {activeTab === 'bookings' && <BookingsJobsScreen initialTab="bookings" />}
        {activeTab === 'emergency' && <BookingsJobsScreen initialTab="emergency" />}
        {activeTab === 'operations' && <OperationsScreen />}
        {activeTab === 'more' && (
          <ManageScreen activeSubpage={subpage} onOpenSubpage={openSubpage} />
        )}
      </main>

      <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-white border-t border-neutral-200 px-2 py-1.5 grid grid-cols-5 z-40">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleTab(tab.id)}
              className={`flex flex-col items-center justify-center py-1 rounded-xl ${
                active ? 'text-neutral-900 font-semibold' : 'text-neutral-400'
              }`}
            >
              <Icon className="w-5 h-5" strokeWidth={active ? 2 : 1.75} />
              <span className="text-[10px] mt-0.5">{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

export default function App() {
  return (
    <FranchiseProvider>
      <MobileShell />
    </FranchiseProvider>
  );
}
