import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Search,
  UserCircle,
  LogOut,
  Menu,
  X,
  ChevronDown,
  PanelLeftClose,
  PanelLeftOpen,
  ArrowLeft,
  Bell,
  CheckCheck,
  Send,
  ArrowUpRight,
  Check,
  AlertTriangle,
  Info,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { portalRealtime } from '../lib/realtime';
import { ThemeToggle } from './ThemeToggle.jsx';

const ROLE_META = {
  admin: { label: 'Main Admin', short: 'Admin Desk', profilePath: '/admin/profile' },
  franchise_owner: { label: 'Franchise Owner', short: 'Franchise Hub', profilePath: '/franchise/profile' },
  service_sup: { label: 'Service Supervisor', short: 'Service Desk', profilePath: '/service-sup/profile' },
  insurance_sup: { label: 'Insurance Supervisor', short: 'Insurance Desk', profilePath: '/insurance-sup/profile' },
  technician: { label: 'Technician', short: 'Field Tech', profilePath: '/technician/profile' },
  customer: { label: 'Customer', short: 'Customer', profilePath: '/profile' },
};

function formatTimeAgo(iso) {
  if (!iso) return 'Just now';
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return 'Just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

function resolveActionPath(rawPath, role) {
  const path = String(rawPath || '').trim();
  if (!path) return '';
  if (!path.startsWith('/admin-portal')) return path;
  const sub = path.replace(/^\/admin-portal/, '').replace(/\/+$/, '') || '';
  if (role === 'service_sup') {
    if (sub.startsWith('/franchises')) return '/service-sup/onboarding';
    if (sub.startsWith('/bookings')) return '/service-sup/bookings';
    if (sub.startsWith('/emergencies')) return '/service-sup/emergencies';
    if (sub.startsWith('/services')) return '/service-sup/services';
    if (sub.startsWith('/memberships')) return '/service-sup/memberships';
    if (sub.startsWith('/store')) return '/service-sup/store';
    if (sub.startsWith('/reports')) return '/service-sup/reports';
    return '/service-sup/dashboard';
  }
  if (role === 'insurance_sup') {
    if (sub.startsWith('/insurance')) return '/insurance-sup/leads';
    if (sub.startsWith('/reports')) return '/insurance-sup/reports';
    return '/insurance-sup/dashboard';
  }
  if (sub.startsWith('/franchises')) return '/admin/onboarding';
  if (sub.startsWith('/bookings')) return '/admin/supervisor-work';
  if (sub.startsWith('/insurance')) return '/admin/supervisor-work';
  if (sub.startsWith('/reports')) return '/admin/supervisor-work';
  if (sub.startsWith('/services')) return '/admin/catalog';
  if (sub.startsWith('/memberships')) return '/admin/memberships';
  if (sub.startsWith('/store')) return '/admin/store';
  return '/admin/dashboard';
}

export function DashboardLayout({
  navItems = [],
  title,
  pageTitle,
  subtitle,
  actionButton,
  hideSidebar = false,
  children,
}) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifFilter, setNotifFilter] = useState('all'); // 'all' | 'unread' | 'urgent'
  const [notifications, setNotifications] = useState([]);
  const [notifLoading, setNotifLoading] = useState(false);
  const [composeOpen, setComposeOpen] = useState(false);
  const [composeSending, setComposeSending] = useState(false);
  const [composeFeedback, setComposeFeedback] = useState(null);
  const [composeForm, setComposeForm] = useState({
    targetRole: 'all_supervisors',
    priority: 'high',
    title: '',
    body: '',
  });
  const [liveToast, setLiveToast] = useState(null);
  const liveToastTimerRef = useRef(null);

  const profileRef = useRef(null);
  const notifRef = useRef(null);

  const resolvedTitle = title || pageTitle || '';
  const roleInfo = ROLE_META[user?.role] || { label: 'Operations', short: 'Workspace' };
  const canSendNotices = ['admin', 'service_sup', 'insurance_sup'].includes(user?.role);

  const recipientOptions = useMemo(() => {
    if (user?.role === 'admin') {
      return [
        { value: 'all_supervisors', label: 'All Supervisors (Service & Insurance)' },
        { value: 'service_sup', label: 'Service Supervisor Only' },
        { value: 'insurance_sup', label: 'Insurance Supervisor Only' },
        { value: 'franchise_owner', label: 'All Franchise Owners' },
        { value: 'technician', label: 'All Technicians' },
        { value: 'customer', label: 'All Customers' },
        { value: 'all', label: 'Everyone (All Users)' },
      ];
    }
    if (user?.role === 'service_sup') {
      return [
        { value: 'admin', label: 'Main Admin' },
        { value: 'insurance_sup', label: 'Insurance Supervisor' },
        { value: 'all_supervisors', label: 'All Supervisors' },
        { value: 'franchise_owner', label: 'All Franchise Owners' },
        { value: 'technician', label: 'All Technicians' },
      ];
    }
    return [
      { value: 'admin', label: 'Main Admin' },
      { value: 'service_sup', label: 'Service Supervisor' },
      { value: 'all_supervisors', label: 'All Supervisors' },
    ];
  }, [user?.role]);

  useEffect(() => {
    setComposeForm((prev) => ({
      ...prev,
      targetRole: recipientOptions[0]?.value || 'admin',
    }));
  }, [recipientOptions]);

  const fetchNotifications = useCallback(async () => {
    if (!user?.role) return;
    setNotifLoading(true);
    try {
      const res = await api.get('/notifications');
      const list = Array.isArray(res?.data?.items) ? res.data.items : [];
      setNotifications(list);
    } catch {
      // keep existing notifications quietly
    } finally {
      setNotifLoading(false);
    }
  }, [user?.role]);

  useEffect(() => {
    fetchNotifications();
    const timer = setInterval(fetchNotifications, 30000);
    const unsubNotif = portalRealtime.subscribe('notification:created', (incoming) => {
      if (incoming && incoming._id && incoming.title) {
        setNotifications((prev) => {
          if (prev.some((n) => n._id === incoming._id)) return prev;
          return [{ ...incoming, isRead: Boolean(incoming.isRead) }, ...prev];
        });
        setLiveToast({
          _id: incoming._id,
          title: incoming.title,
          body: incoming.body || '',
          priority: incoming.priority || 'normal',
          actionPath: incoming.actionPath || '',
        });
        if (liveToastTimerRef.current) clearTimeout(liveToastTimerRef.current);
        liveToastTimerRef.current = setTimeout(() => setLiveToast(null), 5500);
        if (
          typeof window !== 'undefined' &&
          'Notification' in window &&
          document.visibilityState === 'hidden' &&
          window.Notification.permission === 'granted'
        ) {
          try {
            new window.Notification(incoming.title, {
              body: incoming.body || '',
              tag: String(incoming._id),
            });
          } catch {
            // ignore unsupported Notification constructor
          }
        }
      } else {
        fetchNotifications();
      }
    });
    const unsubUpdated = portalRealtime.subscribe('notification:updated', (payload) => {
      const targetId = payload?._id || payload?.notificationId;
      if (targetId) {
        if (payload.dismissed || payload.action === 'dismiss') {
          setNotifications((prev) => prev.filter((n) => n._id !== targetId));
        } else if (payload.isRead || payload.action === 'read') {
          setNotifications((prev) =>
            prev.map((n) => (n._id === targetId ? { ...n, isRead: true } : n))
          );
        } else {
          fetchNotifications();
        }
      } else if (payload?.action === 'read_all' || payload?.unreadCount === 0) {
        setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      } else {
        fetchNotifications();
      }
    });
    const unsubResync = portalRealtime.onResync(fetchNotifications);
    return () => {
      clearInterval(timer);
      if (liveToastTimerRef.current) clearTimeout(liveToastTimerRef.current);
      unsubNotif();
      unsubUpdated();
      unsubResync();
    };
  }, [fetchNotifications]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const visibleNotifications = useMemo(() => {
    if (notifFilter === 'unread') return notifications.filter((n) => !n.isRead);
    if (notifFilter === 'urgent') {
      return notifications.filter((n) => n.priority === 'urgent' || n.priority === 'high');
    }
    return notifications;
  }, [notifications, notifFilter]);

  const handleMarkRead = async (id) => {
    setNotifications((prev) =>
      prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
    );
    try {
      await api.patch(`/notifications/${id}/read`, {});
    } catch {
      // optimistic state retained
    }
  };

  const handleMarkAllRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    try {
      await api.patch('/notifications/read-all', {});
    } catch {
      // optimistic state retained
    }
  };

  const handleDismissNotif = async (id) => {
    setNotifications((prev) => prev.filter((n) => n._id !== id));
    try {
      await api.delete(`/notifications/${id}`);
    } catch {
      // optimistic state retained
    }
  };

  const handleOpenNotifAction = (item) => {
    handleMarkRead(item._id);
    setNotifOpen(false);
    const targetPath = resolveActionPath(item.actionPath, user?.role);
    if (targetPath) {
      navigate(targetPath);
    }
  };

  const handleSendNotice = async (e) => {
    e.preventDefault();
    setComposeFeedback(null);
    if (composeForm.title.trim().length < 3 || composeForm.body.trim().length < 3) {
      setComposeFeedback({ type: 'error', text: 'Enter both a title and a short message.' });
      return;
    }
    setComposeSending(true);
    try {
      await api.post('/notifications', {
        targetRole: composeForm.targetRole,
        priority: composeForm.priority,
        category: composeForm.priority === 'urgent' ? 'alert' : 'notice',
        title: composeForm.title.trim(),
        body: composeForm.body.trim(),
      });
      setComposeForm((prev) => ({ ...prev, title: '', body: '' }));
      setComposeFeedback({ type: 'success', text: 'Notification sent to team.' });
      fetchNotifications();
      setTimeout(() => {
        setComposeFeedback(null);
        setComposeOpen(false);
      }, 1500);
    } catch (err) {
      setComposeFeedback({ type: 'error', text: err.message || 'Could not send notification.' });
    } finally {
      setComposeSending(false);
    }
  };

  // Group nav items cleanly by optional `section` while preserving order
  const groupedNav = useMemo(() => {
    const groups = [];
    let current = null;
    for (const item of navItems) {
      const sec = item.section || '';
      if (!current || current.section !== sec) {
        current = { section: sec, items: [] };
        groups.push(current);
      }
      current.items.push(item);
    }
    return groups;
  }, [navItems]);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setProfileMenuOpen(false);
        setNotifOpen(false);
      }
    };
    const onClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileMenuOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const initials = (user?.name || 'OP')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 flex flex-col transition-colors">
      {/* Tall Rich Royal-Indigo Executive Header (No Breadcrumb Path) */}
      <header className={`sticky top-0 z-30 ${['admin', 'service_sup', 'insurance_sup'].includes(user?.role) ? 'h-16' : 'h-20'} bg-gradient-to-r from-[#232A60] via-[#2D367A] to-[#3B3391] dark:from-[#0F172A] dark:via-[#162044] dark:to-[#1E1B4B] text-white border-b border-indigo-400/20 dark:border-slate-800 shadow-md w-full px-2.5 sm:px-6 flex items-center justify-between gap-2 sm:gap-6 transition-colors`}>
        {/* Zone 1: Brand Only (Clean, No Breadcrumb Path) */}
        <div className="flex items-center gap-1.5 sm:gap-3.5 min-w-0">
          {!hideSidebar && (
            <button
              type="button"
              onClick={() => setSidebarOpen((prev) => !prev)}
              className="lg:hidden p-2 sm:p-2.5 -ml-0.5 sm:-ml-1 rounded-xl text-white hover:bg-white/10 transition-colors shrink-0 cursor-pointer"
              aria-label="Toggle Menu"
            >
              {sidebarOpen ? <X size={21} strokeWidth={1.75} /> : <Menu size={21} strokeWidth={1.75} />}
            </button>
          )}

          <Link
            to={navItems[0]?.path || '/'}
            className="flex items-center gap-2 sm:gap-3 min-w-0 whitespace-nowrap focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-300 rounded-xl"
          >
            <img
              src="/fic-logo.jpg"
              alt="FIC CCCP"
              referrerPolicy="no-referrer"
              className={`${['admin', 'service_sup', 'insurance_sup'].includes(user?.role) ? 'h-8 w-8' : 'h-9 w-9 sm:h-10 sm:w-10'} rounded-full object-cover bg-white p-0.5 border-2 border-white/30 shrink-0 shadow-sm`}
            />
            <div className="leading-tight min-w-0">
              <span className={`font-display font-extrabold ${['admin', 'service_sup', 'insurance_sup'].includes(user?.role) ? 'text-base sm:text-lg' : 'text-base sm:text-xl'} tracking-tight text-white block truncate`}>
                FIC CCCP
              </span>
              <span className="text-xs font-medium text-indigo-200/90 hidden sm:block">
                {roleInfo.label}
              </span>
            </div>
          </Link>
        </div>

        {/* Zone 2 & 3: Search + Notifications Workflow + Theme Toggle + Profile Menu (Last) */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className={`hidden sm:inline-flex items-center gap-2.5 ${['admin', 'service_sup', 'insurance_sup'].includes(user?.role) ? 'h-8 px-3' : 'h-11 px-4'} rounded-xl bg-white/10 hover:bg-white/20 text-sm text-indigo-100 border border-white/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer`}
          >
            <Search size={16} strokeWidth={1.75} className="text-indigo-200" />
            <span>Search pages...</span>
          </button>

          {/* Notification Workflow Bell & Dropdown */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => {
                setProfileMenuOpen(false);
                setNotifOpen((prev) => {
                  const next = !prev;
                  if (next) fetchNotifications();
                  return next;
                });
              }}
              aria-label="Notifications"
              title="Notifications"
              className={`relative ${['admin', 'service_sup', 'insurance_sup'].includes(user?.role) ? 'h-8 w-8' : 'h-11 w-11'} rounded-xl border border-white/20 bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer`}
            >
              <Bell size={18} strokeWidth={1.75} />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-rose-500 text-white font-mono text-[11px] font-bold flex items-center justify-center border-2 border-[#2D367A] dark:border-[#162044] tabular-nums">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="fixed inset-x-3 top-[70px] sm:inset-x-auto sm:top-auto sm:absolute sm:right-0 sm:mt-2.5 sm:w-[480px] bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden z-50">
                {/* Panel Header */}
                <div className="px-4 py-3.5 bg-slate-50 dark:bg-slate-950/70 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0 shrink-0">
                    <Bell size={17} strokeWidth={1.75} className="text-[#5B52F0] dark:text-indigo-400 shrink-0" />
                    <span className="text-base font-bold text-slate-900 dark:text-white whitespace-nowrap">
                      Notifications
                    </span>
                    {unreadCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 text-xs font-bold tabular-nums whitespace-nowrap shrink-0">
                        {unreadCount} new
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {canSendNotices && (
                      <button
                        type="button"
                        onClick={() => {
                          setComposeFeedback(null);
                          setComposeOpen((prev) => !prev);
                        }}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#5B52F0] hover:bg-[#4F46E5] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Send size={13} strokeWidth={1.75} className="shrink-0" />
                        <span>{composeOpen ? 'Close' : 'Send Alert'}</span>
                      </button>
                    )}
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllRead}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                        title="Mark all as read"
                      >
                        <CheckCheck size={14} strokeWidth={1.75} className="shrink-0" />
                        <span className="hidden sm:inline">Read All</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Inline Send Notification Workflow Form */}
                {composeOpen && canSendNotices && (
                  <form
                    onSubmit={handleSendNotice}
                    className="p-4 bg-indigo-50/70 dark:bg-indigo-950/30 border-b border-indigo-200/80 dark:border-indigo-900/50 space-y-3"
                  >
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          Send To
                        </label>
                        <select
                          value={composeForm.targetRole}
                          onChange={(e) => setComposeForm({ ...composeForm, targetRole: e.target.value })}
                          className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-900 dark:text-white"
                        >
                          {recipientOptions.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          Priority
                        </label>
                        <select
                          value={composeForm.priority}
                          onChange={(e) => setComposeForm({ ...composeForm, priority: e.target.value })}
                          className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-900 dark:text-white"
                        >
                          <option value="normal">Normal</option>
                          <option value="high">High</option>
                          <option value="urgent">Urgent</option>
                        </select>
                      </div>
                    </div>
                    <input
                      type="text"
                      required
                      value={composeForm.title}
                      onChange={(e) => setComposeForm({ ...composeForm, title: e.target.value })}
                      placeholder="Short subject (e.g., Approve Koramangala KYC today)"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
                    />
                    <textarea
                      rows={2}
                      required
                      value={composeForm.body}
                      onChange={(e) => setComposeForm({ ...composeForm, body: e.target.value })}
                      placeholder="Write your update or action needed..."
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white resize-none"
                    />
                    {composeFeedback && (
                      <p
                        className={`text-xs font-semibold ${
                          composeFeedback.type === 'error'
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {composeFeedback.text}
                      </p>
                    )}
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setComposeOpen(false)}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={composeSending}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#5B52F0] hover:bg-[#4F46E5] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                      >
                        <Send size={13} strokeWidth={1.75} />
                        <span>{composeSending ? 'Sending...' : 'Send Notification'}</span>
                      </button>
                    </div>
                  </form>
                )}

                {/* Filter Tabs */}
                <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-800 flex items-center gap-1.5">
                  {[
                    { id: 'all', label: `All (${notifications.length})` },
                    { id: 'unread', label: `Unread (${unreadCount})` },
                    {
                      id: 'urgent',
                      label: `Priority (${notifications.filter((n) => n.priority === 'urgent' || n.priority === 'high').length})`,
                    },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setNotifFilter(tab.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        notifFilter === tab.id
                          ? 'bg-[#EEF2FF] dark:bg-indigo-500/20 text-[#4338CA] dark:text-indigo-300'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* Notification List */}
                <div className="max-h-[380px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                  {notifLoading && notifications.length === 0 ? (
                    <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                      Loading notifications...
                    </div>
                  ) : visibleNotifications.length === 0 ? (
                    <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                      You are all caught up. No notifications here.
                    </div>
                  ) : (
                    visibleNotifications.map((item, idx) => (
                      <div
                        key={item._id}
                        className={`p-4 transition-colors ${
                          item.isRead
                            ? 'bg-white dark:bg-slate-900'
                            : 'bg-indigo-50/40 dark:bg-indigo-500/10'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-2.5 min-w-0">
                            <span className="font-mono text-sm font-extrabold text-black dark:text-white tabular-nums shrink-0 mt-0.5">
                              {idx + 1}.
                            </span>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                {item.priority === 'urgent' ? (
                                  <AlertTriangle size={14} strokeWidth={2} className="text-rose-600 shrink-0" />
                                ) : (
                                  <Info size={14} strokeWidth={1.75} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
                                )}
                                <p className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                                  {item.title}
                                </p>
                                {!item.isRead && (
                                  <span className="h-2 w-2 rounded-full bg-[#5B52F0] shrink-0" />
                                )}
                              </div>
                              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                                {item.body}
                              </p>
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400 mt-2">
                                <span className="font-semibold text-slate-700 dark:text-slate-300">
                                  {item.senderName || 'FIC Operations'}
                                </span>
                                <span>·</span>
                                <span>{formatTimeAgo(item.createdAt)}</span>
                                {item.priority === 'urgent' && (
                                  <span className="px-1.5 py-0.5 rounded bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 font-bold uppercase">
                                    Urgent
                                  </span>
                                )}
                              </div>
                              <div className="flex flex-wrap items-center gap-2 mt-2.5">
                                {item.actionPath && (
                                  <button
                                    type="button"
                                    onClick={() => handleOpenNotifAction(item)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#5B52F0] hover:bg-[#4F46E5] text-white text-xs font-semibold cursor-pointer transition-colors"
                                  >
                                    <span>Open</span>
                                    <ArrowUpRight size={12} strokeWidth={2} />
                                  </button>
                                )}
                                {!item.isRead && (
                                  <button
                                    type="button"
                                    onClick={() => handleMarkRead(item._id)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer"
                                  >
                                    <Check size={12} strokeWidth={2} />
                                    <span>Mark Read</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDismissNotif(item._id)}
                            title="Dismiss"
                            aria-label="Dismiss notification"
                            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0 cursor-pointer"
                          >
                            <X size={14} strokeWidth={1.75} />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Theme Switcher Icon */}
          <ThemeToggle variant="dark" className="h-11 w-11" />

          {/* Profile Menu (Last in Header) */}
          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => {
                setNotifOpen(false);
                setProfileMenuOpen((prev) => !prev);
              }}
              className="flex items-center gap-3 h-11 pl-1.5 pr-2.5 rounded-xl hover:bg-white/15 transition-colors text-left cursor-pointer"
            >
              {user?.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user?.name || 'User'}
                  referrerPolicy="no-referrer"
                  className="h-9 w-9 rounded-lg object-cover border border-white/30 shrink-0"
                />
              ) : (
                <span className="h-9 w-9 rounded-lg bg-[#6366F1] text-white font-display font-bold text-sm flex items-center justify-center shrink-0">
                  {initials}
                </span>
              )}
              <div className="hidden sm:block leading-tight">
                <div className="text-sm font-bold text-white whitespace-nowrap">
                  {user?.name?.split(' ')[0] || 'Staff'}
                </div>
                <div className="text-xs font-medium text-indigo-200 whitespace-nowrap">
                  {roleInfo.short}
                </div>
              </div>
              <ChevronDown size={15} strokeWidth={1.75} className="text-indigo-200 shrink-0" />
            </button>

            {profileMenuOpen && (
              <div className="absolute right-0 mt-2.5 w-60 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 py-1.5 z-50">
                <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800">
                  <div className="text-sm font-bold text-slate-900 dark:text-white truncate">{user?.name || 'Operations Staff'}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">{user?.email || roleInfo.label}</div>
                </div>
                <div className="py-1">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      navigate(roleInfo.profilePath || '/profile');
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-indigo-50/70 dark:hover:bg-slate-800 text-left cursor-pointer"
                  >
                    <UserCircle size={16} strokeWidth={1.75} className="text-[#5B52F0] dark:text-indigo-400" />
                    <span>My Profile</span>
                  </button>
                </div>
                <div className="border-t border-slate-100 dark:border-slate-800 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      handleLogout();
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 text-left cursor-pointer"
                  >
                    <LogOut size={16} strokeWidth={1.75} />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && !hideSidebar && (
        <div
          aria-hidden="true"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden fixed inset-0 z-10 bg-slate-950/40 backdrop-blur-xs"
        />
      )}

      <div className="flex flex-1 min-w-0">
        {/* Left Structured Workflow Sidebar — Soft Indigo-Slate Tinted Surface + Larger Fonts */}
        {!hideSidebar && (
          <aside
            className={`fixed lg:sticky ${['admin', 'service_sup', 'insurance_sup'].includes(user?.role) ? 'lg:top-16 lg:h-[calc(100vh-4rem)]' : 'lg:top-20 lg:h-[calc(100vh-5rem)]'} inset-y-0 left-0 z-20 bg-[#EEF2FF] dark:bg-[#0F172A] border-r border-indigo-200/80 dark:border-slate-800 pt-24 lg:pt-5 pb-4 px-3.5 flex flex-col justify-between transition-all duration-200 ease-out shrink-0 ${
              sidebarCollapsed ? 'lg:w-[76px]' : 'lg:w-[272px]'
            } w-[272px] ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
          >
            <div className="flex-1 min-h-0 flex flex-col">
              {/* Role Context & Collapse Toggle */}
              <div
                className={`hidden lg:flex items-center ${
                  sidebarCollapsed ? 'justify-center' : 'justify-between px-2.5'
                } pb-4 mb-2 border-b border-indigo-200/60 dark:border-slate-800 shrink-0`}
              >
                {!sidebarCollapsed && (
                  <span className="text-[15px] font-extrabold text-slate-900 dark:text-white truncate">
                    {roleInfo.short}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setSidebarCollapsed((prev) => !prev)}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-white/80 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                  title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                  aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                >
                  {sidebarCollapsed ? (
                    <PanelLeftOpen size={17} strokeWidth={1.75} />
                  ) : (
                    <PanelLeftClose size={17} strokeWidth={1.75} />
                  )}
                </button>
              </div>

              {/* Grouped Navigation */}
              <nav className="flex-1 overflow-y-auto no-scrollbar space-y-5 pt-1">
                {groupedNav.map((group, gIdx) => (
                  <div key={group.section || gIdx} className="space-y-1.5">
                    {group.section && !sidebarCollapsed && (
                      <div className="px-3.5 pt-1 pb-1 text-xs font-bold uppercase tracking-wider text-indigo-900/55 dark:text-slate-400">
                        {group.section}
                      </div>
                    )}
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const active = location.pathname === item.path;
                      const hasBadge = typeof item.badge === 'number' && item.badge > 0;
                      const badgeTone =
                        item.badgeTone === 'danger'
                          ? 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300'
                          : item.badgeTone === 'warning'
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                          : active
                          ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/25 dark:text-indigo-200'
                          : 'bg-white text-slate-700 dark:bg-slate-800 dark:text-slate-300';

                      return (
                        <Link
                          key={item.path}
                          to={item.path}
                          title={item.label}
                          onClick={() => setSidebarOpen(false)}
                          className={`group flex items-center ${
                            sidebarCollapsed ? 'lg:justify-center px-2.5' : 'justify-between px-3.5'
                          } py-3 rounded-xl text-[15px] transition-all ${
                            active
                              ? 'bg-white dark:bg-indigo-500/20 text-[#4338CA] dark:text-indigo-200 font-bold shadow-xs border border-indigo-200/70 dark:border-indigo-500/30'
                              : 'text-slate-800 dark:text-slate-200 font-medium hover:bg-white/75 dark:hover:bg-slate-800/70 hover:text-slate-950 dark:hover:text-white border border-transparent'
                          }`}
                        >
                          <span className="flex items-center gap-3 min-w-0">
                            <Icon
                              size={18}
                              strokeWidth={1.75}
                              className={`shrink-0 transition-colors ${
                                active
                                  ? 'text-[#4F46E5] dark:text-indigo-300'
                                  : 'text-slate-600 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white'
                              }`}
                            />
                            <span className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                              {item.label}
                            </span>
                          </span>
                          {hasBadge && !sidebarCollapsed && (
                            <span
                              className={`ml-2 px-2 py-0.5 rounded-md font-mono text-xs font-bold tabular-nums shrink-0 ${badgeTone}`}
                            >
                              {item.badge}
                            </span>
                          )}
                        </Link>
                      );
                    })}
                  </div>
                ))}
              </nav>
            </div>

            <div className="pt-3 mt-2 border-t border-indigo-200/70 dark:border-slate-800 shrink-0">
              <button
                type="button"
                onClick={handleLogout}
                title="Sign Out"
                className={`w-full flex items-center ${
                  sidebarCollapsed ? 'lg:justify-center px-2.5' : 'px-3.5'
                } gap-3 py-3 rounded-xl text-[15px] font-semibold bg-red-600 hover:bg-red-700 text-white border border-red-600 transition-colors cursor-pointer`}
              >
                <LogOut size={18} strokeWidth={1.75} className="shrink-0" />
                <span className={sidebarCollapsed ? 'lg:hidden' : ''}>Sign Out</span>
              </button>
            </div>
          </aside>
        )}

        {/* Main Workspace Canvas */}
        <main className="flex-1 min-w-0 px-3 sm:px-5 lg:px-6 py-5 pb-8 w-full">
          {hideSidebar && (
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="mb-4 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm font-semibold transition-colors cursor-pointer"
            >
              <ArrowLeft size={16} strokeWidth={1.75} />
              <span>Back</span>
            </button>
          )}

          {(resolvedTitle || actionButton) && (
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
              <div className="min-w-0">
                <h1 className="font-display text-3xl lg:text-[32px] font-extrabold tracking-tight text-slate-900 dark:text-white">
                  {resolvedTitle}
                </h1>
                {subtitle && (
                  <p className="text-[15px] text-slate-500 dark:text-slate-400 mt-1 max-w-3xl leading-relaxed">
                    {subtitle}
                  </p>
                )}
              </div>
              {actionButton && <div className="shrink-0 flex items-center gap-2">{actionButton}</div>}
            </div>
          )}

          {children}

          <footer className="mt-10 pt-4 border-t border-slate-200/80 dark:border-slate-800 text-center text-xs text-slate-500 dark:text-slate-400">
            © Copyright reserved to Forge India Connect Pvt. Ltd.
          </footer>
        </main>
      </div>

      {/* Search Pages Modal */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-start justify-center pt-24 px-4"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-200 dark:border-slate-800">
              <Search size={18} strokeWidth={1.75} className="text-slate-400 shrink-0" />
              <input
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Search ${roleInfo.label} pages...`}
                className="flex-1 text-base bg-transparent text-slate-900 dark:text-white placeholder:text-slate-400 outline-none border-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="font-mono text-xs text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
              >
                ESC
              </button>
            </div>
            <div className="p-2 max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              {navItems
                .filter((i) => i.label.toLowerCase().includes(searchQuery.toLowerCase()))
                .map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      type="button"
                      key={item.path}
                      onClick={() => {
                        navigate(item.path);
                        setSearchOpen(false);
                        setSearchQuery('');
                      }}
                      className="w-full flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl hover:bg-indigo-50/70 dark:hover:bg-slate-800 text-[15px] text-left transition-colors cursor-pointer"
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <Icon size={17} strokeWidth={1.75} className="text-[#5B52F0] dark:text-indigo-400 shrink-0" />
                        <span className="font-medium text-slate-800 dark:text-slate-200 truncate">{item.label}</span>
                      </span>
                      {item.section && (
                        <span className="text-xs text-slate-400 whitespace-nowrap shrink-0">
                          {item.section}
                        </span>
                      )}
                    </button>
                  );
                })}
            </div>
          </div>
        </div>
      )}
      {liveToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-[100] max-w-sm w-[calc(100vw-2.5rem)] rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl p-4 flex items-start gap-3"
        >
          <div
            className={`mt-0.5 w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
              liveToast.priority === 'urgent'
                ? 'bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400'
                : 'bg-indigo-100 text-[#5B52F0] dark:bg-indigo-950/60 dark:text-indigo-400'
            }`}
          >
            <Bell size={16} strokeWidth={1.75} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{liveToast.title}</p>
            {liveToast.body && (
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 line-clamp-2">{liveToast.body}</p>
            )}
            {liveToast.actionPath && (
              <button
                type="button"
                onClick={() => {
                  handleOpenNotifAction(liveToast);
                  setLiveToast(null);
                }}
                className="mt-1.5 text-xs font-semibold text-[#5B52F0] dark:text-indigo-400 hover:underline cursor-pointer"
              >
                View details
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => setLiveToast(null)}
            aria-label="Dismiss alert"
            className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
          >
            <X size={15} strokeWidth={1.75} />
          </button>
        </div>
      )}
    </div>
  );
}
