import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  ArrowLeft,
  CheckCheck,
  Trash2,
  CheckCircle2,
} from 'lucide-react';
import {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
  clearAllNotifications,
} from '../utils/localStore';

const CATEGORIES = [
  'All',
  'Booking Updates',
  'Service Updates',
  'Payment Updates',
  'Emergency Assistance',
  'Insurance Reminders',
  'Membership Updates',
];

export default function NotificationsPage() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState(() => getNotifications());
  const [categoryFilter, setCategoryFilter] = useState('All');

  useEffect(() => {
    const sync = () => setNotifications(getNotifications());
    window.addEventListener('cccp:notifications-updated', sync);
    return () => window.removeEventListener('cccp:notifications-updated', sync);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const filtered =
    categoryFilter === 'All'
      ? notifications
      : notifications.filter((n) => n.category === categoryFilter);

  return (
    <div className="bg-[#F5F5F5] min-h-screen py-10">
      <div className="max-w-[1600px] mx-auto px-5 sm:px-8 lg:px-14 space-y-6">
        {/* Back Button & Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <button
              onClick={() => navigate(-1)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#666666] hover:text-[#171717]"
            >
              <ArrowLeft className="w-4 h-4" strokeWidth={1.75} />
              Back
            </button>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#171717] flex items-center gap-2.5">
              <Bell className="w-6 h-6 text-[#E5091B]" strokeWidth={1.75} />
              Notifications
              {unreadCount > 0 && (
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#E5091B] text-white">
                  {unreadCount} unread
                </span>
              )}
            </h1>
          </div>

          <div className="flex flex-wrap gap-2">
            {unreadCount > 0 && (
              <button
                onClick={() => setNotifications(markAllNotificationsRead())}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#171717] text-white text-xs font-bold hover:bg-black"
              >
                <CheckCheck className="w-4 h-4" strokeWidth={1.75} />
                Mark All as Read
              </button>
            )}
            {notifications.length > 0 && (
              <button
                onClick={() => setNotifications(clearAllNotifications())}
                className="px-4 py-2 rounded-xl border border-[#E5E5E5] bg-white text-xs font-semibold text-[#555555] hover:text-[#E5091B]"
              >
                Clear All
              </button>
            )}
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="bg-white rounded-2xl border border-[#EBEBEB] p-3 flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                categoryFilter === cat
                  ? 'bg-[#E5091B] text-white'
                  : 'bg-[#F5F5F5] text-[#555555] hover:bg-[#EBEBEB]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Notifications List */}
        {filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#EBEBEB] p-12 text-center">
            <Bell className="w-12 h-12 text-[#CCCCCC] mx-auto mb-3" strokeWidth={1.75} />
            <h3 className="text-lg font-bold text-[#171717]">No notifications</h3>
            <p className="text-xs text-[#666666] mt-1">
              You are all caught up! New booking, service, and emergency updates will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((n) => (
              <div
                key={n.id}
                className={`bg-white rounded-2xl border p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4 transition-shadow hover:shadow-sm ${
                  n.read ? 'border-[#EBEBEB]' : 'border-[#E5091B]/40 bg-red-50/20'
                }`}
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-neutral-100 text-[11px] font-bold text-[#555555]">
                      {n.category}
                    </span>
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                        n.read
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-red-50 text-[#E5091B]'
                      }`}
                    >
                      {n.read ? 'Read' : 'Unread'}
                    </span>
                    <span className="text-xs text-[#888888]">
                      {n.date} • {n.time}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-[#171717]">{n.title}</h3>
                  <p className="text-sm text-[#555555] leading-relaxed">{n.description}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {!n.read && (
                    <button
                      onClick={() => setNotifications(markNotificationRead(n.id))}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E5E5E5] text-xs font-semibold text-[#171717] hover:bg-[#F5F5F5]"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" strokeWidth={1.75} />
                      Mark as Read
                    </button>
                  )}
                  <button
                    onClick={() => setNotifications(deleteNotification(n.id))}
                    className="p-2 rounded-xl border border-[#E5E5E5] text-[#666666] hover:text-[#E5091B] hover:border-red-200"
                    title="Delete notification"
                  >
                    <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
