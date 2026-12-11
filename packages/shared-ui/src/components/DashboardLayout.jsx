import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Search,
  Bell,
  UserCircle,
  LogOut,
  Menu,
  X,
  HelpCircle,
  ChevronDown,
  PanelLeftClose,
  PanelLeftOpen,
  ArrowLeft,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const ROLE_LABELS = {
  admin: 'MAIN ADMIN',
  franchise_owner: 'FRANCHISE OWNER',
  service_sup: 'SERVICE SUPERVISOR',
  insurance_sup: 'INSURANCE SUPERVISOR',
  technician: 'TECHNICIAN',
  customer: 'CUSTOMER',
};

export function DashboardLayout({ navItems = [], title, actionButton, hideSidebar = false, children }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 h-16 bg-[#0F294A] text-white border-b border-slate-800 px-4 lg:px-6 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="lg:hidden p-2 rounded-lg hover:bg-white/10"
            aria-label="Toggle Menu"
          >
            {sidebarOpen ? <X size={20} strokeWidth={1.75} /> : <Menu size={20} strokeWidth={1.75} />}
          </button>
          <Link to="/" className="flex items-center gap-2.5">
            <img
              src="/fic-logo.jpg"
              alt="FIC Complete Car Care"
              className="h-10 w-10 rounded-full object-cover bg-white p-0.5 border border-amber-400"
            />
            <div className="hidden sm:block">
              <div className="font-bold text-sm tracking-wide leading-tight">FIC CCCP</div>
              <div className="text-[11px] text-amber-400 font-medium">Complete Care. Always.</div>
            </div>
          </Link>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setSearchOpen(true)}
            className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs text-slate-200 border border-white/10 transition"
          >
            <Search size={14} strokeWidth={1.75} />
            <span>Quick Search...</span>
          </button>

          <div className="relative">
            <button
              onClick={() => { setNotifOpen((prev) => !prev); setProfileMenuOpen(false); }}
              className="p-2 rounded-lg hover:bg-white/10 relative"
              title="Notifications"
              aria-label="Notifications"
            >
              <Bell size={19} strokeWidth={1.75} />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-amber-500 rounded-full" />
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-72 bg-white text-slate-800 rounded-xl shadow-xl border border-slate-200 py-2 z-50">
                <div className="px-4 py-2 border-b border-slate-200 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#0F294A]">Notifications</span>
                  <button onClick={() => setNotifOpen(false)} className="text-xs text-slate-400 hover:text-slate-600">Close</button>
                </div>
                <div className="px-4 py-4 text-xs text-slate-500 text-center">
                  You are all caught up. New SLA alerts, escalations, and approvals will appear here.
                </div>
              </div>
            )}
          </div>

          <div className="relative">
            <button
              onClick={() => setProfileMenuOpen((prev) => !prev)}
              className="flex items-center gap-2.5 pl-2 pr-3 py-1 rounded-lg hover:bg-white/10 transition text-left"
            >
              <UserCircle size={22} strokeWidth={1.75} className="text-amber-400 shrink-0" />
              <div className="hidden sm:block leading-tight">
                <div className="text-sm font-medium text-white">{user?.name?.split(' ')[0]}</div>
                <div className="text-[10px] font-semibold tracking-wider text-amber-300">
                  {ROLE_LABELS[user?.role] || 'PORTAL'}
                </div>
              </div>
              <ChevronDown size={14} strokeWidth={1.75} className="text-slate-300" />
            </button>

            {profileMenuOpen && (
              <div className="absolute right-0 mt-2 w-48 bg-white text-slate-800 rounded-xl shadow-xl border border-slate-200 py-1.5 z-50">
                <Link
                  to="/profile"
                  onClick={() => setProfileMenuOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2 text-sm font-medium hover:bg-slate-100"
                >
                  <UserCircle size={16} strokeWidth={1.75} className="text-[#0F294A]" />
                  <span>My Profile</span>
                </Link>
                <Link
                  to="/profile"
                  onClick={() => setProfileMenuOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2 text-sm font-medium hover:bg-slate-100"
                >
                  <HelpCircle size={16} strokeWidth={1.75} className="text-[#0F294A]" />
                  <span>Support & Help</span>
                </Link>
                <div className="my-1 border-t border-slate-200" />
                <button
                  onClick={() => {
                    setProfileMenuOpen(false);
                    handleLogout();
                  }}
                  className="w-full flex items-center gap-2.5 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 text-left"
                >
                  <LogOut size={16} strokeWidth={1.75} />
                  <span>Sign Out</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="flex flex-1">
        {/* Left Sidebar */}
        {!hideSidebar && (
          <aside
            className={`fixed lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] inset-y-0 left-0 z-20 bg-white border-r border-slate-200 pt-20 lg:pt-2 pb-4 px-2.5 flex flex-col justify-between transition-all duration-300 ease-in-out ${sidebarCollapsed ? 'lg:w-16' : 'lg:w-60'
              } w-60 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
          >
            <div className="flex-1 min-h-0 flex flex-col">
              <div className={`hidden lg:flex ${sidebarCollapsed ? 'justify-center' : 'justify-end'} mb-1 shrink-0`}>
                <button
                  onClick={() => setSidebarCollapsed((prev) => !prev)}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition"
                  title={sidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
                  aria-label={sidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
                >
                  {sidebarCollapsed ? <PanelLeftOpen size={18} strokeWidth={1.75} /> : <PanelLeftClose size={18} strokeWidth={1.75} />}
                </button>
              </div>
              <nav className="flex-1 overflow-y-auto space-y-1 pr-0.5">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = location.pathname === item.path;
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      title={item.label}
                      onClick={() => setSidebarOpen(false)}
                      className={`flex items-center ${sidebarCollapsed ? 'lg:justify-center' : ''} gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${active
                        ? 'bg-[#0F294A] text-white shadow-sm'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                        }`}
                    >
                      <Icon size={18} strokeWidth={1.75} className={`shrink-0 ${active ? 'text-amber-400' : 'text-slate-500'}`} />
                      <span className={sidebarCollapsed ? 'lg:hidden' : ''}>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="pt-3 mt-2 border-t border-slate-200 shrink-0">
              <button
                onClick={handleLogout}
                title="Sign Out"
                className={`w-full flex items-center ${sidebarCollapsed ? 'lg:justify-center' : ''} gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 transition`}
              >
                <LogOut size={18} strokeWidth={1.75} className="shrink-0" />
                <span className={sidebarCollapsed ? 'lg:hidden' : ''}>Sign Out</span>
              </button>
            </div>
          </aside>
        )}

        {/* Main Workspace */}
        <main className="flex-1 min-w-0 p-4 lg:p-6 pb-24 lg:pb-8 max-w-7xl mx-auto w-full transition-all duration-300 ease-in-out">
          {hideSidebar && (
            <button
              onClick={() => navigate(-1)}
              className="mb-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold transition shadow-sm"
            >
              <ArrowLeft size={14} strokeWidth={1.75} />
              <span>Back</span>
            </button>
          )}
          {(title || actionButton) && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
              <div>
                <h1 className="text-xl lg:text-2xl font-bold text-slate-900">{title}</h1>
              </div>
              {actionButton && <div>{actionButton}</div>}
            </div>
          )}
          {children}
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 flex items-center justify-around py-2 z-30">
        {navItems.slice(0, 4).map((item) => {
          const Icon = item.icon;
          const active = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex flex-col items-center gap-0.5 px-2 py-1 text-[11px] font-medium ${active ? 'text-[#0F294A]' : 'text-slate-500'
                }`}
            >
              <Icon size={18} strokeWidth={1.75} className={active ? 'text-[#D97706]' : ''} />
              <span className="truncate max-w-[68px]">{item.label}</span>
            </Link>
          );
        })}
        <Link
          to="/profile"
          className={`flex flex-col items-center gap-0.5 px-2 py-1 text-[11px] font-medium ${location.pathname === '/profile' ? 'text-[#0F294A]' : 'text-slate-500'
            }`}
        >
          <UserCircle size={18} strokeWidth={1.75} />
          <span>Profile</span>
        </Link>
      </nav>

      {/* Ctrl+K Quick Search Modal */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-start justify-center pt-24 px-4">
          <div className="bg-white w-full max-w-lg rounded-xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200">
              <Search size={18} strokeWidth={1.75} className="text-slate-400" />
              <input
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Jump to portal section..."
                className="flex-1 text-sm outline-none"
              />
              <button onClick={() => setSearchOpen(false)} className="text-xs text-slate-500 hover:text-slate-800">
                ESC
              </button>
            </div>
            <div className="p-2 max-h-64 overflow-y-auto">
              {navItems
                .filter((i) => i.label.toLowerCase().includes(searchQuery.toLowerCase()))
                .map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.path}
                      onClick={() => {
                        navigate(item.path);
                        setSearchOpen(false);
                        setSearchQuery('');
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-slate-100 text-sm text-left"
                    >
                      <Icon size={16} strokeWidth={1.75} className="text-[#0F294A]" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
