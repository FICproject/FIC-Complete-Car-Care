import {
  BarChart3,
  Building2,
  Camera,
  Clock,
  FileText,
  IndianRupee,
  LayoutDashboard,
  MessageSquareMore,
  PanelLeftClose,
  PanelLeftOpen,
  ShoppingBag,
  Wrench,
  X,
} from 'lucide-react';
import { usePortal } from '../../context/PortalContext';
import { NavTabId } from '../../types/portal';

interface NavItem {
  id: NavTabId;
  label: string;
  route: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  count?: number;
  urgent?: boolean;
}

export function Sidebar() {
  const {
    activeTab,
    setActiveTab,
    sidebarCollapsed,
    setSidebarCollapsed,
    mobileNavOpen,
    setMobileNavOpen,
    setBookingFranchiseFilter,
    metrics,
  } = usePortal();

  const navItems: NavItem[] = [
    { id: 'dashboard', label: 'Dashboard', route: '/service-sup/dashboard', icon: LayoutDashboard },
    {
      id: 'bookings',
      label: 'Bookings & Delays',
      route: '/service-sup/bookings',
      icon: Clock,
      count: metrics.overdueCount,
      urgent: metrics.overdueCount > 0,
    },
    {
      id: 'queries',
      label: 'Customer Queries',
      route: '/service-sup/queries',
      icon: MessageSquareMore,
      count: metrics.openQueriesCount,
      urgent: metrics.openQueriesCount > 0,
    },
    { id: 'franchises', label: 'Franchise SLA', route: '/service-sup/franchises', icon: Building2 },
    { id: 'services', label: 'Services Listing', route: '/service-sup/services', icon: Wrench },
    { id: 'revenue', label: 'Service Revenue', route: '/service-sup/revenue', icon: IndianRupee },
    {
      id: 'qc',
      label: 'QC Photo Queue',
      route: '/service-sup/qc',
      icon: Camera,
      count: metrics.qcPendingCount,
      urgent: false,
    },
    { id: 'scorecard', label: 'Technician Scorecard', route: '/service-sup/scorecard', icon: BarChart3 },
    {
      id: 'store',
      label: 'Procurement Store',
      route: '/service-sup/store',
      icon: ShoppingBag,
      count: metrics.pendingOrdersCount,
      urgent: false,
    },
    { id: 'reports', label: 'Daily Reports & Escalations', route: '/service-sup/reports', icon: FileText },
  ];

  const handleNavClick = (id: NavTabId) => {
    if (id === 'bookings') {
      setBookingFranchiseFilter('all');
    }
    setActiveTab(id);
    setMobileNavOpen(false);
  };

  const sidebarBody = (
    <div className="flex h-full flex-col bg-[#0B2545] text-slate-200 select-none">
      {/* Brand Lockup */}
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
        <button
          onClick={() => handleNavClick('dashboard')}
          className="flex items-center gap-3 text-left focus:outline-none"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#D97706] text-white font-display font-bold text-sm tracking-tight">
            FIC
          </div>
          {!sidebarCollapsed && (
            <div className="min-w-0">
              <div className="font-display text-sm font-bold tracking-tight text-white whitespace-nowrap">
                FIC CCCP
              </div>
              <div className="text-[11px] text-slate-300/80 whitespace-nowrap">
                Complete Care. Always.
              </div>
            </div>
          )}
        </button>

        {/* Desktop collapse button */}
        <button
          onClick={() => setSidebarCollapsed((c) => !c)}
          aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden lg:flex h-8 w-8 items-center justify-center rounded-md text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
        >
          {sidebarCollapsed ? (
            <PanelLeftOpen className="h-4 w-4" strokeWidth={1.75} />
          ) : (
            <PanelLeftClose className="h-4 w-4" strokeWidth={1.75} />
          )}
        </button>

        {/* Mobile close */}
        <button
          onClick={() => setMobileNavOpen(false)}
          aria-label="Close navigation"
          className="flex lg:hidden h-8 w-8 items-center justify-center rounded-md text-slate-300 hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" strokeWidth={1.75} />
        </button>
      </div>

      {/* Navigation List */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-1" aria-label="Service Supervisor Navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleNavClick(item.id)}
              title={sidebarCollapsed ? item.label : undefined}
              className={`group flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-[13px] font-medium transition-colors duration-150 ${
                isActive
                  ? 'bg-white text-[#0B2545] shadow-xs'
                  : 'text-slate-200/85 hover:bg-white/[0.08] hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`h-[18px] w-[18px] shrink-0 ${
                    isActive ? 'text-[#D97706]' : 'text-slate-300/80 group-hover:text-white'
                  }`}
                  strokeWidth={1.75}
                />
                {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
              </span>

              {!sidebarCollapsed && typeof item.count === 'number' && item.count > 0 && (
                <span
                  className={`ml-2 font-mono text-[11px] font-semibold tabular-nums ${
                    isActive
                      ? item.urgent
                        ? 'text-red-700'
                        : 'text-[#0B2545]'
                      : item.urgent
                      ? 'text-amber-300'
                      : 'text-slate-300'
                  }`}
                >
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Supervisor Shift Context Footer */}
      <div className="border-t border-white/10 p-3">
        {!sidebarCollapsed ? (
          <div className="px-2 py-1.5">
            <div className="text-xs font-semibold text-white">Karthik</div>
            <div className="text-[11px] text-slate-300/80">Service Supervisor · Bengaluru Zone</div>
          </div>
        ) : (
          <div className="flex justify-center py-1">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-white/10 text-xs font-semibold text-white">
              K
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside
        className={`hidden lg:block shrink-0 border-r border-slate-200 transition-[width] duration-200 ${
          sidebarCollapsed ? 'w-[72px]' : 'w-[256px]'
        }`}
      >
        <div className="sticky top-0 h-screen">{sidebarBody}</div>
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
            onClick={() => setMobileNavOpen(false)}
          />
          <div className="relative z-10 w-[272px] max-w-[85vw] h-full shadow-xl">{sidebarBody}</div>
        </div>
      )}
    </>
  );
}
