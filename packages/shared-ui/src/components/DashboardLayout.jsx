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

export function DashboardLayout({ navItems, title, actionButton, children }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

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
          <span className="ml-2 px-2.5 py-1 rounded-md bg-white/10 border border-white/15 text-[11px] font-semibold tracking-wider text-amber-300">
            {ROLE_LABELS[user?.role] || 'PORTAL'}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setSearchOpen(true)}
            className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs text-slate-200 border border-white/10 transition"
          >
            <Search size={14} strokeWidth={1.75} />
            <span>Quick Search...</span>
            <kbd className="ml-2 px-1.5 py-0.5 text-[10px] bg-black/25 rounded">Ctrl+K</kbd>
          </button>

          <Link
            to="/profile"
            className="p-2 rounded-lg hover:bg-white/10 relative"
            title="Notifications"
          >
            <Bell size={19} strokeWidth={1.75} />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-amber-500 rounded-full" />
          </Link>

          <Link
            to="/profile"
            className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-lg hover:bg-white/10 transition"
          >
            <UserCircle size={20} strokeWidth={1.75} className="text-amber-400" />
            <span className="hidden sm:inline text-sm font-medium">{user?.name?.split(' ')[0]}</span>
          </Link>
        </div>
      </header>

      <div className="flex flex-1">
        {/* Left Sidebar */}
        <aside
          className={`fixed lg:static inset-y-0 left-0 z-20 w-60 bg-white border-r border-slate-200 pt-20 lg:pt-4 pb-6 px-3 flex flex-col justify-between transition-transform duration-200 ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          }`}
        >
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                    active
                      ? 'bg-[#0F294A] text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon size={18} strokeWidth={1.75} className={active ? 'text-amber-400' : 'text-slate-500'} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="pt-4 border-t border-slate-200 space-y-1">
            <Link
              to="/profile"
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                location.pathname === '/profile'
                  ? 'bg-[#0F294A] text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <UserCircle size={18} strokeWidth={1.75} />
              <span>My Profile</span>
            </Link>
            <Link
              to="/profile"
              onClick={() => setSidebarOpen(false)}
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100"
            >
              <HelpCircle size={18} strokeWidth={1.75} />
              <span>Support & Help</span>
            </Link>
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 transition"
            >
              <LogOut size={18} strokeWidth={1.75} />
              <span>Sign Out</span>
            </button>
          </div>
        </aside>

        {/* Main Workspace */}
        <main className="flex-1 p-4 lg:p-6 pb-24 lg:pb-8 max-w-7xl mx-auto w-full">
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
              className={`flex flex-col items-center gap-0.5 px-2 py-1 text-[11px] font-medium ${
                active ? 'text-[#0F294A]' : 'text-slate-500'
              }`}
            >
              <Icon size={18} strokeWidth={1.75} className={active ? 'text-[#D97706]' : ''} />
              <span className="truncate max-w-[68px]">{item.label}</span>
            </Link>
          );
        })}
        <Link
          to="/profile"
          className={`flex flex-col items-center gap-0.5 px-2 py-1 text-[11px] font-medium ${
            location.pathname === '/profile' ? 'text-[#0F294A]' : 'text-slate-500'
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
