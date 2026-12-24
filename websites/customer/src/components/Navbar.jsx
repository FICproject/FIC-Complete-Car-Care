import React, { useState, useRef, useEffect } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  Car,
  ChevronDown,
  Menu,
  X,
  User,
  LayoutDashboard,
  History,
  FileText,
  Bell,
  Star,
  MessageSquare,
  Settings,
  LogOut,
  ShieldCheck,
  Trash2,
  CheckCheck,
  AlertTriangle,
  Sun,
  Moon,
} from 'lucide-react';
import { useCustomer } from '../context/CustomerContext';

export default function Navbar() {
  const {
    isAuthenticated,
    customer,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    deleteNotification,
    clearNotifications,
    logout,
  } = useCustomer();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [hasActiveMembership, setHasActiveMembership] = useState(false);

  useEffect(() => {
    const checkMembership = () => {
      try {
        let active = false;
        for (let i = 0; i < localStorage.length; i += 1) {
          const k = localStorage.key(i) || '';
          if (k.toLowerCase().includes('membership')) {
            const raw = localStorage.getItem(k);
            if (raw && raw.includes('"Active"')) {
              active = true;
              break;
            }
          }
        }
        setHasActiveMembership(active);
      } catch {
        setHasActiveMembership(false);
      }
    };
    checkMembership();
    window.addEventListener('storage', checkMembership);
    window.addEventListener('focus', checkMembership);
    const timer = setInterval(checkMembership, 1500);
    return () => {
      window.removeEventListener('storage', checkMembership);
      window.removeEventListener('focus', checkMembership);
      clearInterval(timer);
    };
  }, []);
  const [notifOpen, setNotifOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('home');
  const [isDark, setIsDark] = useState(() => {
    try {
      return localStorage.getItem('cccp_theme') === 'dark';
    } catch {
      return false;
    }
  });
  const dropdownRef = useRef(null);
  const notifRef = useRef(null);
  const isClickScrollingRef = useRef(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const syncTheme = (nextDark) => {
      document.documentElement.classList.toggle('dark', nextDark);
      document.documentElement.style.colorScheme = nextDark ? 'dark' : 'light';
    };
    syncTheme(isDark);
    const onStorage = (e) => {
      if (e.key === 'cccp_theme') {
        const next = e.newValue === 'dark';
        setIsDark(next);
        syncTheme(next);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [isDark]);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    try {
      localStorage.setItem('cccp_theme', next ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
    document.documentElement.classList.toggle('dark', next);
    document.documentElement.style.colorScheme = next ? 'dark' : 'light';
    window.dispatchEvent(new CustomEvent('cccp:theme-changed', { detail: next ? 'dark' : 'light' }));
  };

  const notifList = Array.isArray(notifications) ? notifications : [];
  const unreadCount = notifList.filter((n) => !n.read).length;

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (isAuthenticated || location.pathname !== '/') return;
    const sectionIds = ['home', 'services', 'insurance', 'centers', 'emergency', 'about', 'partner'];
    let rafId = null;

    const updateActiveOnScroll = () => {
      rafId = null;
      if (isClickScrollingRef.current) return;

      if (window.scrollY < 100) {
        setActiveSection('home');
        return;
      }

      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40) {
        setActiveSection('partner');
        return;
      }

      const triggerY = 160;
      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= triggerY && rect.bottom > triggerY) {
          setActiveSection(id);
          return;
        }
      }
    };

    const onScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(updateActiveOnScroll);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    updateActiveOnScroll();

    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [isAuthenticated, location.pathname]);

  const navLinkClass = ({ isActive }) =>
    `px-4 py-2 rounded-full text-sm transition-all duration-200 border border-transparent ${isActive
      ? 'bg-[#E11D2E] text-white font-semibold shadow-sm'
      : 'text-gray-800 font-medium hover:bg-black/5 hover:border-gray-300/60 backdrop-blur-sm'
    }`;

  const publicLinks = [
    { id: 'home', label: 'Home' },
    { id: 'services', label: 'Services' },
    { id: 'insurance', label: 'Insurance' },
    { id: 'centers', label: 'Service Centers' },
    { id: 'emergency', label: 'Roadside Assistance' },
    { id: 'about', label: 'About Us' },
    { to: '/franchise-register', label: 'Partner With Us' },
  ];

  const handleScrollTo = (id) => {
    isClickScrollingRef.current = true;
    setActiveSection(id);
    setMobileOpen(false);
    const scrollTarget = () => {
      if (id === 'home') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
      }
      setTimeout(() => {
        isClickScrollingRef.current = false;
      }, 750);
    };
    if (location.pathname !== '/') {
      navigate('/');
      setTimeout(scrollTarget, 120);
    } else {
      scrollTarget();
    }
  };

  const authLinks = [
    { to: '/dashboard', label: 'Dashboard' },
    { to: '/services', label: 'Services' },
    { to: '/centers', label: 'Service Centers' },
    { to: '/book', label: 'Book Service' },
    { to: '/vehicles', label: 'My Vehicles' },
    { to: '/bookings', label: 'My Bookings' },
    { to: '/insurance', label: 'Insurance' },
  ];

  const accountMenu = [
    { to: '/profile', label: 'My Profile', icon: User },
    { to: '/notifications', label: 'Notifications', icon: Bell },
  ];

  const handleLogout = () => {
    logout();
    setDropdownOpen(false);
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-50 bg-white dark:bg-[#0F172A] text-[#171717] dark:text-slate-100 shadow-sm border-b border-neutral-200 dark:border-slate-800 transition-colors">
      <div className="max-w-[1600px] mx-auto px-5 sm:px-8 lg:px-14">
        <div className="flex items-center justify-between h-16">
          <Link to={isAuthenticated ? '/dashboard' : '/'} className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 rounded-full bg-[#E5091B] flex items-center justify-center shadow-sm">
              <Car className="w-5 h-5 text-white" strokeWidth={1.75} />
            </div>
            <div className="leading-tight">
              <span className="font-extrabold text-lg tracking-tight text-[#E5091B]">CCCP</span>
              <span className="hidden sm:block text-[10px] uppercase tracking-wider text-neutral-500">
                Complete Car Care
              </span>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-2">
            {isAuthenticated
              ? authLinks.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  title={item.label}
                  aria-label={item.label}
                  className={navLinkClass}
                >
                  {item.iconOnly ? (
                    <img
                      src="/images/emergency-icon.svg"
                      alt="Emergency Assistance"
                      className="w-6 h-6 object-contain"
                    />
                  ) : (
                    item.label
                  )}
                </NavLink>
              ))
              : publicLinks.map((item) =>
                item.to ? (
                  <NavLink key={item.to} to={item.to} className={navLinkClass}>
                    {item.label}
                  </NavLink>
                ) : (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleScrollTo(item.id)}
                    className={`px-4 py-2 rounded-full text-sm transition-all duration-200 border border-transparent ${activeSection === item.id && location.pathname === '/'
                      ? 'bg-[#E11D2E] text-white font-semibold shadow-sm'
                      : 'text-gray-800 font-medium hover:bg-black/5 hover:border-gray-300/60 backdrop-blur-sm'
                      }`}
                  >
                    {item.label}
                  </button>
                )
              )}
          </nav>

          <div className="hidden lg:flex items-center gap-3">
            {!isAuthenticated ? (
              <>
                <Link to="/login" className="px-4 py-2 text-sm font-semibold text-[#171717] border border-neutral-200 hover:border-[#E5091B] hover:text-[#E5091B] rounded-full">
                  Login / Register
                </Link>
                <Link to="/book" className="px-5 py-2 text-sm font-semibold bg-[#E5091B] hover:bg-[#C80818] text-white rounded-full shadow-sm">
                  Book a Service
                </Link>
              </>
            ) : (
              <div className="flex items-center gap-2.5">
                {/* Emergency Assistance Icon */}
                <Link
                  to="/emergency"
                  title="Emergency Assistance"
                  aria-label="Emergency Assistance"
                  className="p-1.5 rounded-full bg-red-50 hover:bg-red-100 border border-red-200 flex items-center justify-center transition-colors"
                >
                  <img
                    src="/images/emergency-icon.svg"
                    alt="Emergency Assistance"
                    className="w-7 h-7 object-contain"
                  />
                </Link>

                {/* Notification Bell */}
                <div className="relative" ref={notifRef}>
                  <button
                    onClick={() => setNotifOpen((o) => !o)}
                    className="relative p-2 rounded-full bg-neutral-100 hover:bg-neutral-200 border border-neutral-200 text-[#171717]"
                    aria-label="Notifications"
                  >
                    <Bell className="w-4 h-4" strokeWidth={1.75} />
                    {unreadCount > 0 && (
                      <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#E5091B] text-white text-[10px] font-bold flex items-center justify-center">
                        {unreadCount}
                      </span>
                    )}
                  </button>

                  {notifOpen && (
                    <div className="animate-dropdown absolute right-0 mt-2 w-80 sm:w-96 bg-white text-slate-800 rounded-2xl shadow-xl border border-slate-200 z-50 overflow-hidden">
                      <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                        <span className="text-sm font-extrabold text-[#171717]">
                          Notifications ({unreadCount} unread)
                        </span>
                        <div className="flex items-center gap-2">
                          {unreadCount > 0 && (
                            <button
                              onClick={() => markAllNotificationsRead()}
                              className="text-[11px] font-semibold text-[#E5091B] hover:underline flex items-center gap-1"
                            >
                              <CheckCheck className="w-3.5 h-3.5" strokeWidth={1.75} />
                              Mark all read
                            </button>
                          )}
                          {notifList.length > 0 && (
                            <button
                              onClick={() => clearNotifications()}
                              className="text-[11px] font-semibold text-slate-500 hover:text-[#E5091B]"
                            >
                              Clear all
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                        {notifList.length === 0 ? (
                          <p className="p-6 text-center text-xs text-slate-500">No notifications.</p>
                        ) : (
                          notifList.map((n) => (
                            <div
                              key={n.id}
                              className={`p-3.5 text-xs flex items-start justify-between gap-2 ${n.read ? 'bg-white' : 'bg-red-50/40'
                                }`}
                            >
                              <div
                                className="flex-1 cursor-pointer"
                                onClick={() => {
                                  markNotificationRead(n.id);
                                  if (n.actionPath) {
                                    setNotifOpen(false);
                                    navigate(n.actionPath);
                                  }
                                }}
                              >
                                <div className="flex items-center gap-1.5 mb-0.5">
                                  <span className="px-1.5 py-0.5 rounded bg-neutral-100 text-[10px] font-bold text-[#555555]">
                                    {n.category}
                                  </span>
                                  {!n.read && <span className="w-1.5 h-1.5 rounded-full bg-[#E5091B]" />}
                                </div>
                                <p className="font-bold text-[#171717]">{n.title}</p>
                                <p className="text-slate-600 mt-0.5">{n.description}</p>
                                <p className="text-[10px] text-slate-400 mt-1">
                                  {n.date} • {n.time}
                                </p>
                              </div>
                              <button
                                onClick={() => deleteNotification(n.id)}
                                className="p-1 text-slate-400 hover:text-[#E5091B]"
                                title="Delete notification"
                              >
                                <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                              </button>
                            </div>
                          ))
                        )}
                      </div>
                      <div className="px-4 py-2.5 border-t border-slate-100 bg-neutral-50 text-center">
                        <button
                          onClick={() => {
                            setNotifOpen(false);
                            navigate('/notifications');
                          }}
                          className="text-xs font-bold text-[#E5091B] hover:underline"
                        >
                          View Details
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="relative" ref={dropdownRef}>
                  <button
                    onClick={() => setDropdownOpen((o) => !o)}
                    className={`flex items-center gap-2.5 px-3 py-1.5 rounded-full border transition ${
                      hasActiveMembership
                        ? 'bg-gradient-to-r from-amber-100 via-yellow-50 to-amber-100 border-amber-400 shadow-sm hover:from-amber-200 hover:to-amber-200'
                        : 'bg-neutral-100 hover:bg-neutral-200 border-neutral-200'
                    }`}
                  >
                    <div
                      className={`w-7 h-7 rounded-full text-white text-xs font-bold flex items-center justify-center ${
                        hasActiveMembership
                          ? 'bg-gradient-to-br from-amber-500 to-yellow-600 ring-2 ring-amber-300'
                          : 'bg-[#E5091B]'
                      }`}
                    >
                      {customer.avatarInitials}
                    </div>
                    <span className={`text-sm font-semibold ${hasActiveMembership ? 'text-amber-900' : 'text-[#171717]'}`}>
                      Profile
                    </span>
                    {unreadCount > 0 && <span className={`w-2 h-2 rounded-full ${hasActiveMembership ? 'bg-amber-600' : 'bg-[#E5091B]'}`} />}
                    <ChevronDown className={`w-4 h-4 ${hasActiveMembership ? 'text-amber-700' : 'text-neutral-500'}`} strokeWidth={1.75} />
                  </button>

                  {dropdownOpen && (
                    <div className="animate-dropdown absolute right-0 mt-2 w-60 bg-white text-slate-800 rounded-xl shadow-xl border border-slate-200 py-2 z-50">
                      <div className="px-4 py-2.5 border-b border-slate-100">
                        <p className="text-sm font-semibold text-slate-900 truncate">{customer.name}</p>
                        <p className="text-xs text-slate-500 truncate">{customer.email}</p>
                      </div>
                      <div className="py-1">
                        {accountMenu.map((item) => {
                          const Icon = item.icon;
                          return (
                            <Link
                              key={item.to}
                              to={item.to}
                              onClick={() => setDropdownOpen(false)}
                              className="flex items-center justify-between px-4 py-2 text-sm text-slate-700 hover:bg-[#F5F5F5]"
                            >
                              <span className="flex items-center gap-2.5">
                                <Icon className="w-4 h-4 text-slate-500" strokeWidth={1.75} />
                                {item.label}
                              </span>
                              {item.badge > 0 && (
                                <span className="px-2 py-0.5 text-xs font-semibold bg-red-100 text-[#E5091B] rounded-full">
                                  {item.badge}
                                </span>
                              )}
                            </Link>
                          );
                        })}
                      </div>
                      <div className="border-t border-slate-100 pt-1">
                        <button onClick={handleLogout} className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-red-600 hover:bg-red-50">
                          <LogOut className="w-4 h-4" strokeWidth={1.75} /> Logout
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Theme Toggle Icon on Right of Header */}
            <button
              type="button"
              onClick={toggleTheme}
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="h-9 w-9 rounded-full border border-neutral-200 dark:border-slate-700 bg-neutral-100 dark:bg-slate-800 hover:bg-neutral-200 dark:hover:bg-slate-700 text-neutral-700 dark:text-amber-300 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4" strokeWidth={1.75} /> : <Moon className="w-4 h-4" strokeWidth={1.75} />}
            </button>
          </div>

          <div className="lg:hidden flex items-center gap-2">
            {isAuthenticated ? (
              <Link
                to="/notifications"
                aria-label="Notifications"
                className="relative p-2 rounded-lg border border-neutral-200 dark:border-slate-700 bg-neutral-100 dark:bg-slate-800 text-[#171717] dark:text-slate-200 flex items-center justify-center"
              >
                <Bell className="w-4 h-4" strokeWidth={1.75} />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#E5091B] text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </Link>
            ) : (
              <Link
                to="/login"
                className="px-3 py-1.5 rounded-full bg-[#E5091B] hover:bg-[#B80012] text-white text-xs font-semibold whitespace-nowrap transition-colors"
              >
                Sign In
              </Link>
            )}
            <button
              type="button"
              onClick={toggleTheme}
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="p-2 rounded-lg border border-neutral-200 dark:border-slate-700 bg-neutral-100 dark:bg-slate-800 text-neutral-700 dark:text-amber-300 flex items-center justify-center"
            >
              {isDark ? <Sun className="w-4 h-4" strokeWidth={1.75} /> : <Moon className="w-4 h-4" strokeWidth={1.75} />}
            </button>
            <button onClick={() => setMobileOpen((o) => !o)} className="p-2 rounded-lg text-[#171717] dark:text-slate-200 hover:bg-neutral-100 dark:hover:bg-slate-800">
              {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {mobileOpen && (
        <div className="animate-dropdown lg:hidden bg-white border-t border-neutral-200 px-4 py-4 space-y-2">
          {isAuthenticated
            ? authLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `block px-3 py-2.5 rounded-lg text-sm font-medium ${isActive ? 'bg-[#E5091B] text-white' : 'text-[#171717] hover:bg-neutral-100'}`
                }
              >
                {item.label}
              </NavLink>
            ))
            : publicLinks.map((item) =>
              item.to ? (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `block px-3 py-2.5 rounded-lg text-sm font-medium ${isActive ? 'bg-[#E5091B] text-white' : 'text-[#171717] hover:bg-neutral-100'}`
                  }
                >
                  {item.label}
                </NavLink>
              ) : (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleScrollTo(item.id)}
                  className={`w-full text-left block px-3 py-2.5 rounded-lg text-sm font-medium ${activeSection === item.id ? 'bg-[#E5091B] text-white' : 'text-[#171717] hover:bg-neutral-100'
                    }`}
                >
                  {item.label}
                </button>
              )
            )}
        </div>
      )}
    </header>
  );
}
