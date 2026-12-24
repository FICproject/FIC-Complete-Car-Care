import React, { useState, useRef, useEffect } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  CreditCard,
  LayoutDashboard,
  CalendarCheck,
  Briefcase,
  Wrench,
  Calendar,
  Car,
  Package,
  FileCheck,
  Users,
  Receipt,
  TrendingUp,
  Wallet,
  Building2,
  Star,
  BarChart3,
  Bell,
  User,
  HelpCircle,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  Search,
  AlertTriangle,
} from 'lucide-react';
import { ThemeToggle } from '@cccp/shared-ui';
import { useFranchise } from '../store/franchiseStore';

const MENU_GROUPS = [
  {
    title: 'Menu',
    items: [
      { to: '/franchise/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/franchise/bookings-jobs', label: 'Bookings', icon: CalendarCheck },
      { to: '/franchise/emergency-bookings', label: 'Roadside Help', icon: AlertTriangle },
      { to: '/franchise/vehicles', label: 'Cars', icon: Car },
      { to: '/franchise/customers', label: 'Customers', icon: Users },
      { to: '/franchise/technicians', label: 'Technicians', icon: Wrench },
      { to: '/franchise/services', label: 'Service Management', icon: Wrench },
      { to: '/franchise/memberships', label: 'Membership Plans', icon: CreditCard },
      { to: '/franchise/parts-store', label: 'Parts Store', icon: Package },
      { to: '/franchise/finance', label: 'Earnings', icon: TrendingUp },
      { to: '/franchise/analytics', label: 'Reports', icon: BarChart3 },
      { to: '/franchise/notifications', label: 'Alerts', icon: Bell },
      { to: '/franchise/settings', label: 'Garage Settings', icon: Building2 },
      { to: '/franchise/profile', label: 'Profile', icon: Building2 },
    ],
  },
];

export default function FranchiseLayout() {
  const { data, logout, markNotificationRead, markAllNotificationsRead } = useFranchise();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [search, setSearch] = useState('');
  const notifRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const unreadCount = data.notifications.filter((n) => !n.read).length;

  const [emergencyPendingCount, setEmergencyPendingCount] = useState(0);

  useEffect(() => {
    let active = true;
    const loadEmergencyCount = async () => {
      try {
        const token = sessionStorage.getItem('cccp_franchise_session_v2') || '';
        if (!token) return;
        const res = await fetch('/api/v1/emergency-bookings', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const json = await res.json().catch(() => null);
        if (active && res.ok && Array.isArray(json?.data)) {
          const count = json.data.filter((b) =>
            ['pending', 'new', 'accepted', 'dispatched', 'in_progress'].includes(String(b.status || '').toLowerCase())
          ).length;
          setEmergencyPendingCount(count);
        }
      } catch {
        // ignore network errors
      }
    };
    loadEmergencyCount();
    const timer = setInterval(loadEmergencyCount, 15000);
    window.addEventListener('cccp:emergency-updated', loadEmergencyCount);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener('cccp:emergency-updated', loadEmergencyCount);
    };
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/franchise/login');
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 flex transition-colors">
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 bg-black/50 z-30 lg:hidden"
        />
      )}

      {/* Fixed/Sticky Full-Height Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-20 h-screen bg-[#EFF6FF] text-slate-700 flex flex-col shrink-0 transition-all duration-200 lg:sticky lg:top-0 ${
          collapsed ? 'lg:w-20' : 'lg:w-64'
        } ${mobileOpen ? 'translate-x-0 w-64' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Top Brand */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-blue-900 bg-[#1E3A8A] text-white shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center shrink-0 shadow-sm">
              <Car className="w-5 h-5 text-white" strokeWidth={1.75} />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <p className="font-bold text-sm tracking-tight text-white leading-tight truncate">
                  CCCP Franchise
                </p>
                <p className="text-[11px] text-slate-400 truncate">
                  {data.profile.businessName.replace(/^FIC Franchise\s*[—-]\s*/i, '')}
                </p>
              </div>
            )}
          </div>
          <button onClick={() => setMobileOpen(false)} className="lg:hidden text-slate-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Navigation Menu */}
        <nav className="flex-1 min-h-0 overflow-y-auto no-scrollbar p-3 space-y-4 border-r border-blue-100">
          {MENU_GROUPS.map((group) => (
            <div key={group.title} className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    title={item.label}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center justify-between px-3 py-2.5 rounded-xl text-[14px] transition-colors ${
                        isActive
                          ? 'bg-[#2563EB] text-white font-semibold shadow-sm'
                          : 'text-[#334155] font-medium hover:bg-blue-100/70 hover:text-[#1E293B]'
                      } ${collapsed ? 'lg:justify-center' : ''}`
                    }
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                      <span className={`truncate ${collapsed ? 'lg:hidden' : ''}`}>{item.label}</span>
                    </span>
                    {!collapsed && item.to === '/franchise/notifications' && unreadCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-white text-[#0F172A] text-[10px] font-medium">
                        {unreadCount}
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Fixed Bottom Logout */}
        <div className="p-3 border-t border-r border-blue-100 shrink-0">
          <button
            onClick={handleLogout}
            title="Logout"
            className="w-full flex items-center justify-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold bg-red-600 text-white hover:bg-white hover:text-red-600 active:bg-white active:text-red-600 border border-red-600 shadow-sm transition-colors"
          >
            <LogOut className="w-4 h-4 shrink-0" strokeWidth={1.75} />
            <span className={collapsed ? 'lg:hidden' : ''}>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-[#1E3A8A] border-b border-blue-900 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30 transition-colors text-white">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white"
              aria-label="Open Menu"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center bg-white/10 border border-white/15 rounded-full px-3.5 py-1.5 w-64">
              <Search className="w-4 h-4 text-blue-200 mr-2 shrink-0" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search bookings, vehicles, parts..."
                className="bg-transparent text-xs text-white placeholder-blue-200 focus:outline-none w-full"
              />
            </div>
            <button
              type="button"
              onClick={() => navigate('/franchise/emergency-bookings')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-500/90 hover:bg-red-500 text-white border border-red-400/50 text-xs font-semibold transition-colors"
            >
              <AlertTriangle className="w-3.5 h-3.5" strokeWidth={2} />
              <span>Emergency</span>
              {emergencyPendingCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-white text-red-600 text-[10px] font-bold leading-none">
                  {emergencyPendingCount}
                </span>
              )}
            </button>
            <div className="relative" ref={notifRef}>
              <button
                onClick={() => setNotifOpen((o) => !o)}
                className="relative p-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" strokeWidth={1.75} />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-indigo-600 text-white text-[10px] font-medium flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="fixed inset-x-3 top-[68px] sm:inset-x-auto sm:top-auto sm:absolute sm:right-0 sm:mt-2 sm:w-96 bg-white rounded-2xl shadow-xl border border-slate-200 z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                    <span className="text-sm font-semibold text-[#0F172A]">
                      Notifications ({unreadCount})
                    </span>
                    {unreadCount > 0 && (
                      <button
                        onClick={markAllNotificationsRead}
                        className="text-xs font-medium text-indigo-600 hover:underline"
                      >
                        Mark all as read
                      </button>
                    )}
                  </div>

                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                    {data.notifications.length === 0 ? (
                      <p className="p-6 text-center text-xs text-slate-500">No notifications.</p>
                    ) : (
                      data.notifications.map((n) => (
                        <div
                          key={n.id}
                          onClick={() => {
                            markNotificationRead(n.id);
                            setNotifOpen(false);
                            if (n.to) navigate(n.to);
                          }}
                          className={`p-3.5 text-xs cursor-pointer transition-colors hover:bg-slate-50 ${
                            n.read ? 'bg-white' : 'bg-indigo-50/50'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="font-semibold text-[#0F172A]">{n.title}</p>
                            {!n.read && <span className="w-2 h-2 rounded-full bg-indigo-600 shrink-0" />}
                          </div>
                          <p className="text-slate-600 mt-0.5">{n.message}</p>
                          <p className="text-[10px] text-slate-400 mt-1">{n.date}</p>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="px-4 py-2.5 border-t border-slate-100 bg-slate-50 text-center">
                    <button
                      onClick={() => {
                        setNotifOpen(false);
                        navigate('/franchise/notifications');
                      }}
                      className="text-xs font-semibold text-indigo-600 hover:underline"
                    >
                      View All
                    </button>
                  </div>
                </div>
              )}
            </div>
            <button
              onClick={() => navigate('/franchise/profile')}
              className="flex items-center gap-2.5 pl-2 pr-3 py-1 rounded-xl hover:bg-white/10 transition-colors text-left"
            >
              <div className="hidden sm:block text-right leading-tight">
                <p className="text-xs font-bold text-white">{data.profile.ownerName}</p>
                <p className="text-[10px] text-blue-200">Franchise Owner</p>
              </div>
              <div className="w-8 h-8 rounded-full bg-[#2563EB] text-white text-xs font-bold flex items-center justify-center shrink-0">
                {(data.profile.ownerName || 'FR')
                  .split(' ')
                  .map((n) => n[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase()}
              </div>
            </button>
            <ThemeToggle />
          </div>
        </header>

        <main className="flex-1 px-3 sm:px-5 py-5">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
