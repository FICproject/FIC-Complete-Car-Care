import React, { useState } from 'react';
import {
  User,
  MapPin,
  AlertTriangle,
  Shield,
  Bell,
  FileText,
  Star,
  HelpCircle,
  Handshake,
  Settings,
  LogOut,
  ChevronRight,
  Tag,
} from 'lucide-react';
import { useCustomer } from '../context/CustomerContext';
import { SERVICE_CENTERS } from '../data/mockData';

const OFFERS_LIST = [
  { code: 'CCCP15', title: '15% Off Periodic Service', description: 'Valid on your next periodic maintenance booking.' },
  { code: 'ACCOOL', title: 'Flat ₹300 Off AC Service', description: 'Includes AC gas recharge and cooling check.' },
];

export default function AccountScreen({ activeSubpage, onOpenSubpage }) {
  const { customer, notifications, logout, markAllNotificationsRead } = useCustomer();
  const [centerSearch, setCenterSearch] = useState('');
  const [sosSent, setSosSent] = useState(false);

  const unread = notifications.filter((n) => !n.read).length;

  if (activeSubpage === 'centers') {
    const centers = SERVICE_CENTERS.filter((c) => {
      const q = centerSearch.trim().toLowerCase();
      return !q || c.name.toLowerCase().includes(q) || (c.city || '').toLowerCase().includes(q) || (c.pincode || '').includes(q);
    });
    return (
      <div className="p-4 space-y-3">
        <input
          type="text"
          value={centerSearch}
          onChange={(e) => setCenterSearch(e.target.value)}
          placeholder="Search city, area, or PIN code..."
          className="w-full px-3.5 py-2.5 bg-white border border-neutral-200 rounded-xl text-sm"
        />
        {centers.map((c) => (
          <div key={c.id} className="bg-white rounded-2xl border border-neutral-200 p-4 space-y-1">
            <h3 className="text-sm font-bold text-neutral-900">{c.name}</h3>
            <p className="text-xs text-neutral-600">{c.address || `${c.area}, ${c.city}`}</p>
            <p className="text-xs text-neutral-500">{c.phone} • {c.hours || '8:00 AM - 8:00 PM'}</p>
          </div>
        ))}
      </div>
    );
  }

  if (activeSubpage === 'emergency') {
    return (
      <div className="p-4 space-y-4">
        <div className="bg-red-50 border border-red-200 rounded-2xl p-4 space-y-2">
          <h3 className="text-base font-bold text-red-900 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-red-600" strokeWidth={1.75} />
            24/7 Roadside Assistance
          </h3>
          <p className="text-xs text-red-700">Request immediate towing, battery jump-start, flat tyre, or fuel delivery.</p>
          <button
            type="button"
            onClick={() => setSosSent(true)}
            className="w-full py-3 rounded-xl bg-red-600 text-white text-sm font-bold"
          >
            {sosSent ? 'SOS Request Dispatched!' : 'Send Emergency SOS'}
          </button>
        </div>
      </div>
    );
  }

  if (activeSubpage === 'notifications') {
    return (
      <div className="p-4 space-y-3">
        <div className="flex justify-between items-center">
          <span className="text-xs font-semibold text-neutral-500">{unread} unread</span>
          {unread > 0 && (
            <button type="button" onClick={markAllNotificationsRead} className="text-xs font-semibold text-neutral-900">
              Mark all read
            </button>
          )}
        </div>
        {notifications.map((n) => (
          <div key={n.id} className="bg-white rounded-2xl border border-neutral-200 p-4">
            <p className="text-sm font-semibold text-neutral-900">{n.title || 'Notification'}</p>
            <p className="text-xs text-neutral-600 mt-0.5">{n.message}</p>
          </div>
        ))}
      </div>
    );
  }

  if (activeSubpage === 'offers') {
    return (
      <div className="p-4 space-y-3">
        {OFFERS_LIST.map((o) => (
          <div key={o.code} className="bg-white rounded-2xl border border-neutral-200 p-4 space-y-1">
            <span className="text-xs font-bold px-2 py-0.5 rounded bg-neutral-100 text-neutral-900">{o.code}</span>
            <h3 className="text-sm font-bold text-neutral-900 mt-1">{o.title}</h3>
            <p className="text-xs text-neutral-600">{o.description}</p>
          </div>
        ))}
      </div>
    );
  }

  if (activeSubpage) {
    return (
      <div className="p-4">
        <div className="bg-white rounded-2xl border border-neutral-200 p-5 text-sm text-neutral-700">
          <p className="font-bold text-neutral-900 capitalize mb-1">{activeSubpage.replace('-', ' ')}</p>
          <p className="text-xs text-neutral-500">Connected to your CCCP customer account ({customer?.email}).</p>
        </div>
      </div>
    );
  }

  const menuItems = [
    { id: 'profile', label: 'My Profile', icon: User },
    { id: 'centers', label: 'Service Centers', icon: MapPin },
    { id: 'emergency', label: 'Roadside Assistance (SOS)', icon: AlertTriangle },
    { id: 'insurance', label: 'My Insurance', icon: Shield },
    { id: 'notifications', label: `Notifications${unread ? ` (${unread})` : ''}`, icon: Bell },
    { id: 'offers', label: 'Offers & Discounts', icon: Tag },
    { id: 'invoices', label: 'Billing & Invoices', icon: FileText },
    { id: 'reviews', label: 'Ratings & Reviews', icon: Star },
    { id: 'support', label: 'Support & FAQs', icon: HelpCircle },
    { id: 'partner-with-us', label: 'Partner With Us', icon: Handshake },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="p-4 space-y-4">
      <div className="bg-white rounded-2xl border border-neutral-200 p-4 flex items-center gap-3">
        <div className="w-12 h-12 rounded-full bg-neutral-900 text-white flex items-center justify-center font-bold text-base">
          {(customer?.name || 'C').charAt(0).toUpperCase()}
        </div>
        <div>
          <p className="text-base font-bold text-neutral-900">{customer?.name || 'Customer'}</p>
          <p className="text-xs text-neutral-500">{customer?.email}</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-neutral-200 divide-y divide-neutral-100">
        {menuItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onOpenSubpage(item.id)}
              className="w-full px-4 py-3.5 flex items-center justify-between text-left active:bg-neutral-50"
            >
              <span className="flex items-center gap-3 text-sm font-medium text-neutral-800">
                <Icon className="w-4 h-4 text-neutral-500" strokeWidth={1.75} />
                {item.label}
              </span>
              <ChevronRight className="w-4 h-4 text-neutral-400" strokeWidth={1.75} />
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={logout}
        className="w-full py-3 rounded-2xl bg-white border border-neutral-200 text-red-600 text-sm font-semibold flex items-center justify-center gap-2"
      >
        <LogOut className="w-4 h-4" strokeWidth={1.75} />
        Logout
      </button>
    </div>
  );
}
