import { Linking, Share } from 'react-native';
import Clipboard from '@react-native-clipboard/clipboard';
import { BookingStatus, QueryStatus, ServiceDeliveryMode } from '../types/portal';

export function formatSlaVariance(
  mins: number,
  status: BookingStatus,
): { text: string; color: string; bg: string; tone: 'danger' | 'warning' | 'success' | 'neutral' } {
  if (status === 'completed') {
    if (mins >= 0) {
      return {
        text: `Delivered ${mins}m early`,
        color: '#047857',
        bg: '#ECFDF5',
        tone: 'success',
      };
    }
    return {
      text: `Delivered ${Math.abs(mins)}m late`,
      color: '#B45309',
      bg: '#FFFBEB',
      tone: 'warning',
    };
  }
  if (mins < 0) {
    const abs = Math.abs(mins);
    const h = Math.floor(abs / 60);
    const m = abs % 60;
    return {
      text: h > 0 ? `${h}h ${m}m overdue` : `${m}m overdue`,
      color: '#BE123C',
      bg: '#FFF1F2',
      tone: 'danger',
    };
  }
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return {
    text: h > 0 ? `${h}h ${m}m left` : `${m}m left`,
    color: mins <= 45 ? '#B45309' : '#475569',
    bg: mins <= 45 ? '#FFFBEB' : '#F1F5F9',
    tone: mins <= 45 ? 'warning' : 'neutral',
  };
}

export function getBookingStatusMeta(status: BookingStatus): {
  label: string;
  color: string;
  bg: string;
} {
  switch (status) {
    case 'overdue':
      return { label: 'Overdue', color: '#BE123C', bg: '#FFF1F2' };
    case 'qc_pending':
      return { label: 'QC Pending', color: '#B45309', bg: '#FFFBEB' };
    case 'qc_rework':
      return { label: 'QC Rework', color: '#C2410C', bg: '#FFF7ED' };
    case 'in_progress':
      return { label: 'In Progress', color: '#1D4ED8', bg: '#EFF6FF' };
    case 'pending':
      return { label: 'Scheduled', color: '#475569', bg: '#F1F5F9' };
    case 'completed':
      return { label: 'Delivered', color: '#047857', bg: '#ECFDF5' };
  }
}

export function getQueryStatusMeta(status: QueryStatus): {
  label: string;
  color: string;
  bg: string;
} {
  switch (status) {
    case 'pending_customer':
      return { label: 'Awaiting Customer', color: '#BE123C', bg: '#FFF1F2' };
    case 'follow_up_sent':
      return { label: 'Follow-Up Sent', color: '#B45309', bg: '#FFFBEB' };
    case 'approved':
      return { label: 'Approved', color: '#047857', bg: '#ECFDF5' };
    case 'declined':
      return { label: 'Declined', color: '#475569', bg: '#F1F5F9' };
    case 'revised':
      return { label: 'Quote Revised', color: '#1D4ED8', bg: '#EFF6FF' };
  }
}

export function formatDuration(mins: number): string {
  if (mins < 60) return `${mins}m`;
  const hrs = mins / 60;
  return Number.isInteger(hrs) ? `${hrs}h` : `${hrs.toFixed(1)}h`;
}

export function formatDeliveryMode(mode: ServiceDeliveryMode): string {
  if (mode === 'both') return 'Garage & Doorstep';
  if (mode === 'doorstep') return 'Doorstep Only';
  return 'Garage Only';
}

export function nowTimeLabel(): string {
  return new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function getTodayLabel(): string {
  return new Date().toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function getTodayDateShort(): string {
  return new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function isHttpUrl(url?: string): boolean {
  return typeof url === 'string' && /^https?:\/\//i.test(url.trim());
}

export function buildCsv(headers: string[], rows: (string | number)[][]): string {
  const escape = (cell: string | number) => {
    const str = String(cell ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  return [headers.map(escape).join(','), ...rows.map(r => r.map(escape).join(','))].join('\n');
}

export async function shareCsvExport(
  title: string,
  headers: string[],
  rows: (string | number)[][],
): Promise<boolean> {
  try {
    const csv = buildCsv(headers, rows);
    await Share.share({ title, message: csv });
    return true;
  } catch {
    return false;
  }
}

export function copyText(text: string): void {
  try {
    Clipboard.setString(text);
  } catch {
    // ignore clipboard errors in headless environments
  }
}

export function dialPhone(phone: string): void {
  const clean = (phone || '').replace(/[^\d+]/g, '');
  if (!clean) return;
  Linking.openURL(`tel:${clean}`).catch(() => {});
}

export function openWhatsAppChat(phone: string, text?: string): void {
  const digits = (phone || '').replace(/\D/g, '');
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  if (!normalized) return;
  const query = text ? `?text=${encodeURIComponent(text)}` : '';
  Linking.openURL(`https://wa.me/${normalized}${query}`).catch(() => {});
}

export function getRegBadgeParts(reg: string): { state: string; rto: string } {
  const clean = (reg || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  return {
    state: clean.slice(0, 2) || 'IN',
    rto: clean.slice(2, 4) || '--',
  };
}
