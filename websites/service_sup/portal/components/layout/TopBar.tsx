import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  CheckCheck,
  ChevronRight,
  Menu,
  RotateCcw,
  Search,
  Send,
  User,
} from 'lucide-react';
import { usePortal } from '../../context/PortalContext';
import { NavTabId } from '../../types/portal';

const TAB_TITLES: Record<NavTabId, string> = {
  dashboard: 'Dashboard',
  bookings: 'Bookings & Delays',
  queries: 'Customer Queries',
  franchises: 'Franchise SLA',
  services: 'Services Listing',
  revenue: 'Service Revenue',
  qc: 'QC Photo Queue',
  scorecard: 'Technician Scorecard',
  store: 'Procurement Store',
  reports: 'Daily Reports & Escalations',
};

export function TopBar() {
  const {
    activeTab,
    setActiveTab,
    setMobileNavOpen,
    setCommandOpen,
    setDailyReportModalOpen,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    openBookingInspector,
    resetDemoData,
    metrics,
  } = usePortal();

  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 lg:px-8">
      {/* Left: Mobile drawer trigger + Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={() => setMobileNavOpen(true)}
          aria-label="Open navigation"
          className="flex lg:hidden h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
        >
          <Menu className="h-4 w-4" strokeWidth={1.75} />
        </button>

        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm min-w-0">
          <button
            onClick={() => setActiveTab('dashboard')}
            className="hidden sm:inline text-slate-500 hover:text-[#0B2545] transition-colors whitespace-nowrap"
          >
            Service Supervisor
          </button>
          <ChevronRight className="hidden sm:inline h-3.5 w-3.5 text-slate-400 shrink-0" strokeWidth={1.75} />
          <span className="font-display font-semibold text-slate-900 truncate">
            {TAB_TITLES[activeTab]}
          </span>
        </nav>
      </div>

      {/* Right: Quick Search + Alerts + Primary Action + Profile */}
      <div className="flex items-center gap-2.5 shrink-0">
        {/* Global Quick Search button */}
        <button
          onClick={() => setCommandOpen(true)}
          className="flex h-9 items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50/80 px-3 text-xs text-slate-500 hover:border-slate-300 hover:bg-slate-100/80 hover:text-slate-800 transition-colors whitespace-nowrap"
        >
          <Search className="h-3.5 w-3.5 text-slate-400" strokeWidth={1.75} />
          <span className="hidden md:inline">Quick search bookings, plates, SKUs…</span>
          <span className="md:hidden">Search</span>
          <kbd className="hidden sm:inline-block rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-500">
            ⌘K
          </kbd>
        </button>

        {/* Functional Notifications Popover */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={() => {
              setNotifOpen((o) => !o);
              setProfileOpen(false);
            }}
            aria-label="Operational alerts"
            className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
          >
            <Bell className="h-4 w-4" strokeWidth={1.75} />
            {metrics.unreadNotificationsCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded bg-[#D97706] px-1 font-mono text-[10px] font-semibold text-white tabular-nums">
                {metrics.unreadNotificationsCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl border border-slate-200 bg-white shadow-lg overflow-hidden z-40">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                <span className="font-display text-sm font-semibold text-slate-900">
                  Operational Alerts
                </span>
                {metrics.unreadNotificationsCount > 0 && (
                  <button
                    onClick={markAllNotificationsRead}
                    className="flex items-center gap-1 text-xs font-medium text-[#0B2545] hover:underline"
                  >
                    <CheckCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
                    Mark all read
                  </button>
                )}
              </div>
              <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
                {notifications.map((n) => (
                  <button
                    key={n.id}
                    onClick={() => {
                      markNotificationRead(n.id);
                      setActiveTab(n.targetTab);
                      if (n.targetEntityId) {
                        openBookingInspector(n.targetEntityId);
                      }
                      setNotifOpen(false);
                    }}
                    className={`w-full px-4 py-3 text-left transition-colors hover:bg-slate-50 ${
                      !n.read ? 'bg-amber-50/35' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`text-xs font-semibold ${
                          n.severity === 'critical'
                            ? 'text-red-700'
                            : n.severity === 'warning'
                            ? 'text-amber-700'
                            : 'text-slate-800'
                        }`}
                      >
                        {n.title}
                      </span>
                      <span className="shrink-0 font-mono text-[11px] text-slate-400">{n.time}</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600 leading-relaxed">{n.detail}</p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Primary Action: Submit Daily Report */}
        <button
          onClick={() => setDailyReportModalOpen(true)}
          className="flex h-9 items-center gap-2 rounded-lg bg-[#0B2545] px-3.5 text-xs font-semibold text-white hover:bg-[#0F294A] transition-colors whitespace-nowrap shrink-0"
        >
          <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span className="hidden sm:inline">Submit Daily Report</span>
          <span className="sm:hidden">Report</span>
        </button>

        {/* Profile Menu */}
        <div className="relative" ref={profileRef}>
          <button
            onClick={() => {
              setProfileOpen((o) => !o);
              setNotifOpen(false);
            }}
            aria-label="Supervisor profile menu"
            className="flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[#0B2545] text-[11px] font-semibold text-white">
              K
            </div>
            <span className="hidden xl:inline font-semibold text-slate-900">Karthik</span>
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-60 rounded-xl border border-slate-200 bg-white py-2 shadow-lg z-40">
              <div className="border-b border-slate-100 px-4 py-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                  <User className="h-3.5 w-3.5 text-slate-500" strokeWidth={1.75} />
                  Karthik · Service Supervisor
                </div>
                <div className="mt-0.5 text-[11px] text-slate-500">
                  Role: service_sup · Bengaluru Cluster
                </div>
              </div>
              <button
                onClick={() => {
                  resetDemoData();
                  setProfileOpen(false);
                }}
                className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <RotateCcw className="h-3.5 w-3.5 text-slate-500" strokeWidth={1.75} />
                Reset Demo Shift Data
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
