import React, { useState, useRef, useEffect } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ClipboardList,
  Wrench,
  Calendar,
  FileText,
  IndianRupee,
  Star,
  Bell,
  HelpCircle,
  Settings,
  User,
  LogOut,
  Menu,
  X,
  ShieldCheck,
} from 'lucide-react';
import { ThemeToggle } from '@cccp/shared-ui';
import { useTech } from '../store/techStore';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/requests', label: 'New Requests', icon: ClipboardList },
  { to: '/jobs', label: 'My Jobs', icon: Wrench },
  { to: '/schedule', label: 'Schedule', icon: Calendar },
  { to: '/reports', label: 'Job Reports', icon: FileText },
  { to: '/earnings', label: 'Earnings', icon: IndianRupee },
  { to: '/reviews', label: 'Ratings', icon: Star },
  { to: '/notifications', label: 'Alerts', icon: Bell },
  { to: '/support', label: 'Help', icon: HelpCircle },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function TechLayout() {
  const { state, updateState, logout } = useTech();
  const { technician, notifications } = state;
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef(null);
  const navigate = useNavigate();
  const unread = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const markRead = (id) => {
    updateState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  };

  const markAllRead = () => {
    updateState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  };

  return (
    <div className="min-h-screen bg-[#F7FAF8] dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 flex transition-colors">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 h-screen bg-[#E8F5EE] dark:bg-slate-900 text-[#1F2937] dark:text-slate-200 border-r border-[#D1FAE5] dark:border-slate-800 transform transition-transform lg:translate-x-0 lg:sticky lg:top-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } flex flex-col shrink-0`}
      >
        <div className="h-16 px-5 flex items-center justify-between bg-[#064E3B] border-b border-emerald-900 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#0D9488] flex items-center justify-center">
              <Wrench className="w-4 h-4 text-white" strokeWidth={1.75} />
            </div>
            <div>
              <p className="font-bold text-sm text-white">CCCP Technician</p>
              <p className="text-[10px] text-[#A7F3D0]">{technician.id}</p>
            </div>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-emerald-200 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 min-h-0 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#0D9488] text-white'
                      : 'text-[#1F2937] dark:text-slate-200 hover:bg-[#D1FAE5]/70 dark:hover:bg-slate-800'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span className="flex items-center gap-2.5">
                      <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-[#334155] dark:text-slate-400'}`} strokeWidth={1.75} />
                      {item.label}
                    </span>
                    {item.to === '/notifications' && unread > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-white/15 text-white text-[10px] font-bold">
                        {unread}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10 shrink-0">
          <button
            onClick={() => {
              logout();
              navigate('/login');
            }}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-white text-red-600 hover:bg-red-600 hover:text-white active:bg-red-600 active:text-white transition-colors"
          >
            <LogOut className="w-4 h-4" strokeWidth={1.75} /> Logout
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-[#064E3B] border-b border-emerald-900 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30 transition-colors text-white">
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden p-2 rounded-lg text-[#E2E8F0] hover:bg-white/10">
              <Menu className="w-5 h-5" />
            </button>
          </div>

          <div className="flex items-center gap-3">
            {/* Notification Bell Dropdown */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                className="relative p-2 rounded-xl border border-white/15 bg-white/10 hover:bg-white/20 text-[#E2E8F0] transition-colors"
                aria-label="Notifications"
              >
                <Bell className={`w-4 h-4 ${unread > 0 ? 'animate-pulse text-[#109B76]' : ''}`} strokeWidth={1.75} />
                {unread > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                    {unread}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl border border-slate-200 shadow-xl z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                    <span className="text-xs font-bold text-[#0F172A]">Notifications ({unread} unread)</span>
                    {unread > 0 && (
                      <button
                        type="button"
                        onClick={markAllRead}
                        className="text-[11px] font-semibold text-[#109B76] hover:underline"
                      >
                        Mark all as read
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <p className="p-4 text-xs text-slate-500 text-center">No notifications yet.</p>
                    ) : (
                      notifications.slice(0, 5).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            markRead(n.id);
                            setNotifOpen(false);
                            navigate(n.link || '/notifications');
                          }}
                          className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors flex items-start gap-2.5 ${
                            !n.read ? 'bg-blue-50/50' : 'bg-white'
                          }`}
                        >
                          <span className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${!n.read ? 'bg-red-500' : 'bg-slate-300'}`} />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-[#0F172A] truncate">{n.title}</p>
                            <p className="text-[11px] text-slate-600 line-clamp-2 mt-0.5">{n.message}</p>
                            <p className="text-[10px] text-slate-400 mt-1">{n.time}</p>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                  <div className="px-4 py-2.5 border-t border-slate-100 bg-slate-50 text-center">
                    <button
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        navigate('/notifications');
                      }}
                      className="text-xs font-semibold text-[#109B76] hover:underline"
                    >
                      View All Notifications
                    </button>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => navigate('/profile')}
              className="flex items-center gap-2.5 pl-2 pr-2 py-1 rounded-xl hover:bg-white/10 transition-colors text-left cursor-pointer"
              title="Open My Profile"
            >
              <div className="text-right hidden sm:block">
                <p className="text-sm font-bold text-white">{technician.name}</p>
                <p className="text-[11px] text-[#A7F3D0]">{technician.category}</p>
              </div>
              <div className="w-9 h-9 rounded-full bg-[#0D9488] text-white font-bold text-xs flex items-center justify-center">
                {technician.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
              </div>
            </button>
            <ThemeToggle />
          </div>
        </header>

        <main className="flex-1 px-3 sm:px-5 lg:px-6 py-5 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
