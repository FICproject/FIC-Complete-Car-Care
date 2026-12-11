import { BookingStatus, QueryStatus } from '../types/portal';

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatSlaVariance(mins: number, status: BookingStatus): { text: string; tone: 'danger' | 'warning' | 'success' | 'neutral' } {
  if (status === 'completed') {
    if (mins >= 0) {
      return { text: `Delivered ${mins}m early`, tone: 'success' };
    }
    return { text: `Delivered ${Math.abs(mins)}m late`, tone: 'warning' };
  }
  if (mins < 0) {
    const abs = Math.abs(mins);
    const h = Math.floor(abs / 60);
    const m = abs % 60;
    return {
      text: h > 0 ? `${h}h ${m}m overdue` : `${m}m overdue`,
      tone: 'danger',
    };
  }
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return {
    text: h > 0 ? `${h}h ${m}m left` : `${m}m left`,
    tone: mins <= 45 ? 'warning' : 'neutral',
  };
}

export function getBookingStatusMeta(status: BookingStatus): {
  label: string;
  textClass: string;
  indicatorClass: string;
} {
  switch (status) {
    case 'overdue':
      return { label: 'Overdue', textClass: 'text-red-700', indicatorClass: 'bg-red-600' };
    case 'qc_pending':
      return { label: 'QC Pending', textClass: 'text-amber-700', indicatorClass: 'bg-amber-600' };
    case 'qc_rework':
      return { label: 'QC Rework', textClass: 'text-orange-700', indicatorClass: 'bg-orange-600' };
    case 'in_progress':
      return { label: 'In Progress', textClass: 'text-[#0B2545]', indicatorClass: 'bg-[#0B2545]' };
    case 'pending':
      return { label: 'Scheduled', textClass: 'text-slate-600', indicatorClass: 'bg-slate-400' };
    case 'completed':
      return { label: 'Delivered', textClass: 'text-emerald-700', indicatorClass: 'bg-emerald-600' };
  }
}

export function getQueryStatusMeta(status: QueryStatus): {
  label: string;
  textClass: string;
} {
  switch (status) {
    case 'pending_customer':
      return { label: 'Awaiting Customer', textClass: 'text-red-700' };
    case 'follow_up_sent':
      return { label: 'Follow-Up Sent', textClass: 'text-amber-700' };
    case 'approved':
      return { label: 'Approved', textClass: 'text-emerald-700' };
    case 'declined':
      return { label: 'Declined', textClass: 'text-slate-500' };
    case 'revised':
      return { label: 'Quote Revised', textClass: 'text-[#0B2545]' };
  }
}

export function exportToCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escape = (cell: string | number) => {
    const str = String(cell ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function nowTimeLabel(): string {
  return new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}
