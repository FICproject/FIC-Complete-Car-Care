import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  Briefcase,
  Calendar,
  Wrench,
  Clock,
  IndianRupee,
  Megaphone,
  CheckCheck,
  Trash2,
  Search,
  Check,
} from 'lucide-react';
import { useTech } from '../store/techStore';

const CATEGORIES = [
  'All Categories',
  'Job Assignment',
  'Booking Updates',
  'Job Status Updates',
  'Attendance',
  'Payment & Performance',
  'Announcements',
];

function inferCategory(n) {
  if (n.category) return n.category;
  const text = `${n.title} ${n.message}`.toLowerCase();
  if (text.includes('assign') || text.includes('request')) return 'Job Assignment';
  if (text.includes('booking')) return 'Booking Updates';
  if (text.includes('job') || text.includes('approved') || text.includes('completed')) return 'Job Status Updates';
  if (text.includes('attendance') || text.includes('check-in') || text.includes('leave')) return 'Attendance';
  if (text.includes('payment') || text.includes('earning') || text.includes('incentive')) return 'Payment & Performance';
  return 'Announcements';
}

function getCategoryIcon(category) {
  switch (category) {
    case 'Job Assignment':
      return Briefcase;
    case 'Booking Updates':
      return Calendar;
    case 'Job Status Updates':
      return Wrench;
    case 'Attendance':
      return Clock;
    case 'Payment & Performance':
      return IndianRupee;
    default:
      return Megaphone;
  }
}

export default function TechNotificationsPage() {
  const { state, updateState } = useTech();
  const navigate = useNavigate();
  const { notifications } = state;

  const [statusFilter, setStatusFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All Categories');
  const [search, setSearch] = useState('');

  const unreadCount = notifications.filter((n) => !n.read).length;

  const filtered = useMemo(() => {
    return notifications.filter((n) => {
      const cat = inferCategory(n);
      if (statusFilter === 'Unread' && n.read) return false;
      if (statusFilter === 'Read' && !n.read) return false;
      if (categoryFilter !== 'All Categories' && cat !== categoryFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${n.title} ${n.message} ${n.refId || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [notifications, statusFilter, categoryFilter, search]);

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

  const deleteNotification = (id) => {
    updateState((prev) => ({
      ...prev,
      notifications: prev.notifications.filter((n) => n.id !== id),
    }));
  };

  const clearAll = () => {
    updateState((prev) => ({
      ...prev,
      notifications: [],
    }));
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-[#0F172A] flex items-center gap-2">
            <Bell className="w-5 h-5 text-[#109B76]" strokeWidth={1.75} /> Notifications
            {unreadCount > 0 && (
              <span className="px-2.5 py-0.5 rounded-full bg-red-500 text-white text-xs font-bold">
                {unreadCount} Unread
              </span>
            )}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Stay updated on job assignments, bookings, attendance, and announcements.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={markAllRead}
            disabled={unreadCount === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#109B76] disabled:opacity-50 text-white text-xs font-semibold"
          >
            <CheckCheck className="w-3.5 h-3.5" strokeWidth={1.75} /> Mark All as Read
          </button>
          <button
            type="button"
            onClick={clearAll}
            disabled={notifications.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white disabled:opacity-50 text-rose-600 hover:bg-rose-50 text-xs font-semibold"
          >
            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} /> Clear All
          </button>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="flex flex-wrap gap-1.5">
          {['All', 'Unread', 'Read'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                statusFilter === tab
                  ? 'bg-[#109B76] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-2 flex-1 md:max-w-lg">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#109B76]"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title or ID..."
              className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:outline-none focus:ring-2 focus:ring-[#109B76]"
            />
          </div>
        </div>
      </div>

      {/* Notification Cards */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2 shadow-sm">
          <Bell className="w-8 h-8 text-slate-300 mx-auto" strokeWidth={1.5} />
          <p className="text-sm font-bold text-[#0F172A]">No notifications found</p>
          <p className="text-xs text-slate-500">You are all caught up! New updates will appear here.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((n) => {
            const category = inferCategory(n);
            const Icon = getCategoryIcon(category);
            return (
              <div
                key={n.id}
                onClick={() => {
                  markRead(n.id);
                  if (n.link) navigate(n.link);
                }}
                className={`rounded-2xl border p-4 shadow-sm transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  !n.read
                    ? 'bg-blue-50/70 border-blue-200 hover:bg-blue-50'
                    : 'bg-white border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${!n.read ? 'bg-[#109B76] text-white' : 'bg-slate-100 text-slate-600'}`}>
                    <Icon className="w-4 h-4" strokeWidth={1.75} />
                  </div>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-[#0F172A]">{n.title}</p>
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-semibold">
                        {category}
                      </span>
                      {!n.read && (
                        <span className="px-2 py-0.5 rounded-full bg-red-500 text-white text-[10px] font-bold">
                          Unread
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600">{n.message}</p>
                    <p className="text-[11px] text-slate-400">{n.time}</p>
                  </div>
                </div>

                <div
                  className="flex items-center gap-2 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  {!n.read && (
                    <button
                      type="button"
                      onClick={() => markRead(n.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-[#109B76] hover:bg-emerald-50"
                    >
                      <Check className="w-3.5 h-3.5" strokeWidth={1.75} /> Mark Read
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => deleteNotification(n.id)}
                    className="p-2 rounded-xl bg-white border border-slate-200 text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                    aria-label="Delete notification"
                  >
                    <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
