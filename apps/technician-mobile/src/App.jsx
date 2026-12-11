import React, { useState } from 'react';
import { Home, Wrench, Calendar, User, Bell, ArrowLeft } from 'lucide-react';
import { TechProvider, useTech } from './store/techStore';
import AuthScreen from './screens/AuthScreen';
import DashboardScreen from './screens/DashboardScreen';
import JobsScreen from './screens/JobsScreen';
import ScheduleScreen from './screens/ScheduleScreen';
import AccountScreen from './screens/AccountScreen';

const TABS = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'jobs', label: 'Jobs', icon: Wrench },
  { id: 'schedule', label: 'Schedule', icon: Calendar },
  { id: 'account', label: 'Account', icon: User },
];

function MobileShell() {
  const { isAuthenticated, data } = useTech();
  const [activeTab, setActiveTab] = useState('home');
  const [subpage, setSubpage] = useState(null);

  if (!isAuthenticated) {
    return <AuthScreen />;
  }

  const unread = (data.notifications || []).filter((n) => !n.read).length;

  const openSubpage = (page) => {
    setActiveTab('account');
    setSubpage(page);
  };

  const handleTab = (id) => {
    setActiveTab(id);
    setSubpage(null);
  };

  const title = subpage
    ? subpage.replace('-', ' ').replace(/\b\w/g, (c) => c.toUpperCase())
    : TABS.find((t) => t.id === activeTab)?.label || 'Technician';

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
      </header>

      <main className="flex-1 pb-20 overflow-y-auto">
        {activeTab === 'home' && <DashboardScreen onNavigate={handleTab} onOpenSubpage={openSubpage} />}
        {activeTab === 'jobs' && <JobsScreen />}
        {activeTab === 'schedule' && <ScheduleScreen />}
        {activeTab === 'account' && <AccountScreen activeSubpage={subpage} onOpenSubpage={openSubpage} />}
      </main>

      <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-white border-t border-neutral-200 px-2 py-1.5 grid grid-cols-4 z-40">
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
    <TechProvider>
      <MobileShell />
    </TechProvider>
  );
}
