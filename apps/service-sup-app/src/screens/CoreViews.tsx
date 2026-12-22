import React, { useMemo, useRef, useState } from 'react';
import {
  PanResponder,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CalendarCheck2,
  Camera,
  Car,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Columns2,
  Copy,
  Download,
  FileText,
  Headphones,
  Home,
  IndianRupee,
  MessageCircle,
  MoveHorizontal,
  Package,
  Phone,
  RotateCcw,
  Search,
  Send,
  ShieldAlert,
  SlidersHorizontal,
  Truck,
  Wrench,
} from 'lucide-react-native';
import { BrandGradientButton } from '../components/BrandButton';
import {
  QcPhotoPreview,
  RevenueBarChart,
  ServiceHeroBanner,
} from '../components/BrandVisuals';
import { ThemeTokens, formatINR } from '../theme/tokens';
import {
  Booking,
  BookingStatus,
  CustomerQuery,
  DELAY_REASONS,
  EscalationDraft,
  FranchiseSLA,
  NavTabId,
  RevenueDayPoint,
  StoreOrder,
  StoreProduct,
} from '../types/portal';
import {
  copyText,
  dialPhone,
  formatSlaVariance,
  getBookingStatusMeta,
  getQueryStatusMeta,
  getRegBadgeParts,
  getTodayLabel,
  openWhatsAppChat,
  shareCsvExport,
} from '../utils/format';

/* ============================================================================
 * 1. DASHBOARD VIEW
 * ============================================================================ */
export const DashboardView: React.FC<{
  theme: ThemeTokens;
  compact: boolean;
  supervisorName: string;
  dutyStatus: 'on_duty' | 'on_break';
  onToggleDuty: () => void;
  bookings: Booking[];
  queries: CustomerQuery[];
  franchises: FranchiseSLA[];
  products: StoreProduct[];
  orders: StoreOrder[];
  revenueSeries: RevenueDayPoint[];
  onNavigate: (tab: NavTabId) => void;
  onFilterBookingsByFranchise: (franchiseId: string) => void;
  onInspectBooking: (bookingId: string) => void;
  onOpenDelay: (bookingId: string) => void;
  onEscalate: (draft: EscalationDraft) => void;
  onOpenDailyReport: () => void;
}> = ({
  theme,
  compact,
  supervisorName,
  dutyStatus,
  onToggleDuty,
  bookings,
  queries,
  franchises,
  products,
  orders,
  revenueSeries,
  onNavigate,
  onFilterBookingsByFranchise,
  onInspectBooking,
  onOpenDelay,
  onEscalate,
  onOpenDailyReport,
}) => {
  const [queueTab, setQueueTab] = useState<'overdue' | 'qc' | 'active'>('overdue');

  const stats = useMemo(() => {
    const completed = bookings.filter(b => b.status === 'completed');
    const overdue = bookings.filter(b => b.status === 'overdue');
    const qcPending = bookings.filter(b => b.status === 'qc_pending');
    const qcRework = bookings.filter(b => b.status === 'qc_rework');
    const activeIncomplete = bookings.filter(b => b.status !== 'completed');
    const completedRevenue = completed.reduce(
      (s, b) => s + b.amount + b.extraEstimateAmount,
      0,
    );
    const pendingRevenue = activeIncomplete.reduce(
      (s, b) => s + b.amount + b.extraEstimateAmount,
      0,
    );
    const openQueries = queries.filter(
      q => q.status === 'pending_customer' || q.status === 'follow_up_sent',
    );
    const lowStock = products.filter(p => p.stockQty <= p.reorderLevel);
    const pendingOrders = orders.filter(o => o.paymentStatus === 'pending_verification');
    const totalActiveBays = franchises.reduce((s, f) => s + f.activeBays, 0);
    const totalBays = franchises.reduce((s, f) => s + f.totalBays, 0);
    const totalVans = franchises.reduce((s, f) => s + f.doorstepVansActive, 0);
    const totalVansCapacity = franchises.reduce((s, f) => s + f.doorstepVansTotal, 0);
    return {
      completedCount: completed.length,
      activeCount: activeIncomplete.length,
      overdueCount: overdue.length,
      qcPendingCount: qcPending.length,
      qcReworkCount: qcRework.length,
      completedRevenue,
      pendingRevenue,
      openQueriesCount: openQueries.length,
      lowStockCount: lowStock.length,
      pendingOrdersCount: pendingOrders.length,
      totalActiveBays,
      totalBays,
      totalVans,
      totalVansCapacity,
    };
  }, [bookings, queries, products, orders, franchises]);

  // Strictly excludes completed bookings from priority triage queue; sorted most overdue first
  const priorityList = useMemo(() => {
    const incomplete = bookings.filter(b => b.status !== 'completed');
    if (queueTab === 'overdue') {
      return [...incomplete]
        .filter(b => b.status === 'overdue')
        .sort((a, b) => a.slaVarianceMins - b.slaVarianceMins);
    }
    if (queueTab === 'qc') {
      return incomplete.filter(
        b => b.status === 'qc_pending' || b.status === 'qc_rework',
      );
    }
    return [...incomplete].sort((a, b) => a.slaVarianceMins - b.slaVarianceMins);
  }, [bookings, queueTab]);

  const cardPad = compact ? 10 : 12;

  return (
    <View style={styles.sectionStack}>
      <ServiceHeroBanner
        theme={theme}
        supervisorName={supervisorName}
        dateLabel={getTodayLabel()}
        dutyStatus={dutyStatus}
        onToggleDuty={onToggleDuty}
      />

      {/* Overlapping 2x2 KPI Grid matching mockup */}
      <View style={styles.kpiGridOverlap}>
        <View style={styles.kpiRow}>
          <TouchableOpacity
            onPress={() => onNavigate('bookings')}
            activeOpacity={0.85}
            style={[
              styles.kpiCard,
              {
                backgroundColor: theme.kpi.blue.bg,
                borderColor: theme.kpi.blue.border,
                shadowColor: theme.shadow,
              },
            ]}
          >
            <View style={[styles.kpiIconBox, { backgroundColor: theme.kpi.blue.iconBg }]}>
              <CalendarCheck2 size={18} color={theme.kpi.blue.icon} strokeWidth={1.75} />
            </View>
            <Text style={[styles.kpiValue, { color: theme.kpi.blue.text }]}>
              {stats.activeCount}
            </Text>
            <Text style={[styles.kpiLabel, { color: theme.textMuted }]}>Active Bookings</Text>
            <Text style={[styles.kpiSub, { color: '#059669' }]}>
              {stats.completedCount} delivered today
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => onNavigate('revenue')}
            activeOpacity={0.85}
            style={[
              styles.kpiCard,
              {
                backgroundColor: theme.kpi.emerald.bg,
                borderColor: theme.kpi.emerald.border,
                shadowColor: theme.shadow,
              },
            ]}
          >
            <View style={[styles.kpiIconBox, { backgroundColor: theme.kpi.emerald.iconBg }]}>
              <IndianRupee size={18} color={theme.kpi.emerald.icon} strokeWidth={1.75} />
            </View>
            <Text
              style={[styles.kpiValue, { color: theme.kpi.emerald.text, fontSize: 19 }]}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {formatINR(stats.completedRevenue)}
            </Text>
            <Text style={[styles.kpiLabel, { color: theme.textMuted }]}>Completed Rev</Text>
            <Text style={[styles.kpiSub, { color: '#D97706' }]} numberOfLines={1}>
              {formatINR(stats.pendingRevenue)} pending
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.kpiRow}>
          <TouchableOpacity
            onPress={() => onNavigate('queries')}
            activeOpacity={0.85}
            style={[
              styles.kpiCard,
              {
                backgroundColor: theme.kpi.rose.bg,
                borderColor: theme.kpi.rose.border,
                shadowColor: theme.shadow,
              },
            ]}
          >
            <View style={[styles.kpiIconBox, { backgroundColor: theme.kpi.rose.iconBg }]}>
              <AlertTriangle size={18} color={theme.kpi.rose.icon} strokeWidth={1.75} />
            </View>
            <Text style={[styles.kpiValue, { color: theme.kpi.rose.text }]}>
              {stats.overdueCount}
            </Text>
            <Text style={[styles.kpiLabel, { color: theme.textMuted }]}>Overdue Jobs</Text>
            <Text style={[styles.kpiSub, { color: theme.kpi.rose.icon }]}>
              {stats.openQueriesCount} open SOS queries
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => onNavigate('qc')}
            activeOpacity={0.85}
            style={[
              styles.kpiCard,
              {
                backgroundColor: theme.kpi.amber.bg,
                borderColor: theme.kpi.amber.border,
                shadowColor: theme.shadow,
              },
            ]}
          >
            <View style={[styles.kpiIconBox, { backgroundColor: theme.kpi.amber.iconBg }]}>
              <Camera size={18} color={theme.kpi.amber.icon} strokeWidth={1.75} />
            </View>
            <Text style={[styles.kpiValue, { color: theme.kpi.amber.text }]}>
              {stats.qcPendingCount}
            </Text>
            <Text style={[styles.kpiLabel, { color: theme.textMuted }]}>Pending QC</Text>
            <Text style={[styles.kpiSub, { color: '#C2410C' }]}>
              {stats.qcReworkCount} rework flagged
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Quick Actions 4-tile strip */}
      <View style={styles.blockHeader}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Quick Actions</Text>
        <TouchableOpacity onPress={() => onNavigate('services')} style={styles.linkRow}>
          <Text style={[styles.linkText, { color: theme.brandEnd }]}>Catalog</Text>
          <ArrowRight size={13} color={theme.brandEnd} strokeWidth={2} />
        </TouchableOpacity>
      </View>
      <View style={styles.quickGrid}>
        {[
          {
            label: 'Bookings',
            icon: CalendarCheck2,
            bg: theme.isDark ? 'rgba(29,78,216,0.22)' : '#EFF6FF',
            fg: '#1D4ED8',
            tab: 'bookings' as NavTabId,
          },
          {
            label: 'Photo QC',
            icon: Camera,
            bg: theme.isDark ? 'rgba(217,119,6,0.22)' : '#FFFBEB',
            fg: '#D97706',
            tab: 'qc' as NavTabId,
          },
          {
            label: 'SOS Desk',
            icon: Headphones,
            bg: theme.isDark ? 'rgba(5,150,105,0.22)' : '#ECFDF5',
            fg: '#059669',
            tab: 'queries' as NavTabId,
          },
          {
            label: 'Daily Report',
            icon: FileText,
            bg: theme.isDark ? 'rgba(14,165,233,0.22)' : '#E0F2FE',
            fg: '#0284C7',
            tab: 'reports' as NavTabId,
          },
        ].map(action => {
          const Icon = action.icon;
          return (
            <TouchableOpacity
              key={action.label}
              onPress={() =>
                action.label === 'Daily Report'
                  ? onOpenDailyReport()
                  : onNavigate(action.tab)
              }
              activeOpacity={0.82}
              style={[
                styles.quickTile,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                  shadowColor: theme.shadow,
                },
              ]}
            >
              <View style={[styles.quickIconCircle, { backgroundColor: action.bg }]}>
                <Icon size={20} color={action.fg} strokeWidth={1.75} />
              </View>
              <Text style={[styles.quickLabel, { color: theme.text }]} numberOfLines={1}>
                {action.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Cluster Operations Strip */}
      <View
        style={[
          styles.clusterStrip,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        <View style={styles.clusterCell}>
          <Wrench size={14} color={theme.brandEnd} strokeWidth={1.75} />
          <Text style={[styles.clusterVal, { color: theme.text }]}>
            {stats.totalActiveBays}/{stats.totalBays}
          </Text>
          <Text style={[styles.clusterLbl, { color: theme.textSubtle }]}>Active Bays</Text>
        </View>
        <View style={[styles.clusterCell, styles.clusterDivider, { borderLeftColor: theme.border }]}>
          <Truck size={14} color="#0284C7" strokeWidth={1.75} />
          <Text style={[styles.clusterVal, { color: theme.text }]}>
            {stats.totalVans}/{stats.totalVansCapacity}
          </Text>
          <Text style={[styles.clusterLbl, { color: theme.textSubtle }]}>Doorstep Vans</Text>
        </View>
        <TouchableOpacity
          onPress={() => onNavigate('store')}
          style={[styles.clusterCell, styles.clusterDivider, { borderLeftColor: theme.border }]}
        >
          <Package
            size={14}
            color={stats.lowStockCount > 0 ? '#DC2626' : '#059669'}
            strokeWidth={1.75}
          />
          <Text
            style={[
              styles.clusterVal,
              { color: stats.lowStockCount > 0 ? '#DC2626' : theme.text },
            ]}
          >
            {stats.lowStockCount} Low
          </Text>
          <Text style={[styles.clusterLbl, { color: theme.textSubtle }]}>
            {stats.pendingOrdersCount} Orders
          </Text>
        </TouchableOpacity>
      </View>

      {/* Priority Incomplete Services & Triage Queue */}
      <View
        style={[
          styles.panel,
          { backgroundColor: theme.surface, borderColor: theme.border, shadowColor: theme.shadow },
        ]}
      >
        <View style={[styles.panelHeader, { borderBottomColor: theme.border }]}>
          <View style={styles.flex1}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              Priority Incomplete Services
            </Text>
            <Text style={[styles.panelSub, { color: theme.textSubtle }]}>
              Delivered bookings are excluded from triage
            </Text>
          </View>
          <TouchableOpacity onPress={() => onNavigate('bookings')} style={styles.linkRow}>
            <Text style={[styles.linkText, { color: theme.brandEnd }]}>View All</Text>
            <ArrowRight size={13} color={theme.brandEnd} strokeWidth={2} />
          </TouchableOpacity>
        </View>

        <View style={styles.segmentRow}>
          {[
            { id: 'overdue' as const, label: `Overdue (${stats.overdueCount})` },
            {
              id: 'qc' as const,
              label: `QC Queue (${stats.qcPendingCount + stats.qcReworkCount})`,
            },
            { id: 'active' as const, label: `All Active (${stats.activeCount})` },
          ].map(seg => {
            const active = queueTab === seg.id;
            return (
              <TouchableOpacity
                key={seg.id}
                onPress={() => setQueueTab(seg.id)}
                style={[
                  styles.segmentBtn,
                  {
                    backgroundColor: active ? theme.brandEnd : theme.surfaceAlt,
                    borderColor: active ? theme.brandEnd : theme.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.segmentText,
                    { color: active ? '#FFFFFF' : theme.textMuted },
                  ]}
                  numberOfLines={1}
                >
                  {seg.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {priorityList.length === 0 ? (
          <View style={styles.emptyBox}>
            <CheckCircle2 size={24} color="#059669" strokeWidth={1.75} />
            <Text style={[styles.emptyText, { color: theme.textSubtle }]}>
              No bookings in this triage bucket right now.
            </Text>
          </View>
        ) : (
          <View style={styles.listGap}>
            {priorityList.map(booking => {
              const sla = formatSlaVariance(booking.slaVarianceMins, booking.status);
              const meta = getBookingStatusMeta(booking.status);
              const reg = getRegBadgeParts(booking.vehicleReg);
              const latestDelay = booking.delayLogs[0];
              return (
                <TouchableOpacity
                  key={booking.id}
                  onPress={() => onInspectBooking(booking.id)}
                  activeOpacity={0.85}
                  style={[
                    styles.priorityCard,
                    {
                      padding: cardPad,
                      backgroundColor: theme.surfaceAlt,
                      borderColor: theme.border,
                    },
                  ]}
                >
                  <View style={styles.rowStart}>
                    <View
                      style={[
                        styles.regBadge,
                        { backgroundColor: theme.brandSoft, borderColor: theme.brandBorder },
                      ]}
                    >
                      <Text style={[styles.regState, { color: theme.brandEnd }]}>{reg.state}</Text>
                      <Text style={[styles.regRto, { color: theme.text }]}>{reg.rto}</Text>
                    </View>
                    <View style={styles.flex1}>
                      <View style={styles.rowBetween}>
                        <Text style={[styles.itemCode, { color: theme.brandEnd }]}>
                          {booking.code}
                        </Text>
                        <View style={[styles.statusTag, { backgroundColor: sla.bg }]}>
                          <Clock size={10} color={sla.color} strokeWidth={2} />
                          <Text style={[styles.statusTagText, { color: sla.color }]}>
                            {sla.text}
                          </Text>
                        </View>
                      </View>
                      <Text style={[styles.itemTitle, { color: theme.text }]} numberOfLines={1}>
                        {booking.customerName} · {booking.vehicleModel}
                      </Text>
                      <Text style={[styles.itemMeta, { color: theme.textSubtle }]} numberOfLines={1}>
                        {booking.franchiseName} · {meta.label} · {booking.technicianName}
                      </Text>
                    </View>
                  </View>

                  {latestDelay ? (
                    <Text style={[styles.delayPreviewText, { color: '#B45309' }]} numberOfLines={2}>
                      {DELAY_REASONS[latestDelay.reasonCode].shortLabel}: {latestDelay.note}
                    </Text>
                  ) : booking.status === 'overdue' ? (
                    <Text style={[styles.delayPreviewText, { color: '#BE123C' }]}>
                      Action needed: No delay reason recorded yet.
                    </Text>
                  ) : null}

                  <View style={styles.cardActionsRow}>
                    <TouchableOpacity
                      onPress={() => onInspectBooking(booking.id)}
                      style={[
                        styles.miniAction,
                        { backgroundColor: theme.surface, borderColor: theme.borderStrong },
                      ]}
                    >
                      <Text style={[styles.miniActionText, { color: theme.text }]}>Inspect</Text>
                    </TouchableOpacity>
                    {booking.status === 'qc_pending' || booking.status === 'qc_rework' ? (
                      <TouchableOpacity
                        onPress={() => onNavigate('qc')}
                        style={[
                          styles.miniAction,
                          { backgroundColor: theme.brandSoft, borderColor: theme.brandBorder },
                        ]}
                      >
                        <Camera size={12} color={theme.brandEnd} strokeWidth={1.75} />
                        <Text style={[styles.miniActionText, { color: theme.brandEnd }]}>
                          Review QC
                        </Text>
                      </TouchableOpacity>
                    ) : (
                      <TouchableOpacity
                        onPress={() => onOpenDelay(booking.id)}
                        style={[
                          styles.miniAction,
                          { backgroundColor: '#FFFBEB', borderColor: '#FDE68A' },
                        ]}
                      >
                        <AlertTriangle size={12} color="#B45309" strokeWidth={1.75} />
                        <Text style={[styles.miniActionText, { color: '#B45309' }]}>
                          Log Delay
                        </Text>
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity
                      onPress={() =>
                        onEscalate({
                          targetType: 'booking',
                          targetName: `${booking.code} · ${booking.franchiseName}`,
                          franchiseName: booking.franchiseName,
                          relatedBookingCode: booking.code,
                        })
                      }
                      style={[
                        styles.miniAction,
                        { backgroundColor: '#FFF1F2', borderColor: '#FECDD3' },
                      ]}
                    >
                      <ShieldAlert size={12} color="#BE123C" strokeWidth={1.75} />
                      <Text style={[styles.miniActionText, { color: '#BE123C' }]}>Escalate</Text>
                    </TouchableOpacity>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </View>

      {/* Franchise SLA Health Snapshot */}
      <View
        style={[
          styles.panel,
          { backgroundColor: theme.surface, borderColor: theme.border, shadowColor: theme.shadow },
        ]}
      >
        <View style={[styles.panelHeader, { borderBottomColor: theme.border }]}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Franchise SLA Health</Text>
          <TouchableOpacity onPress={() => onNavigate('franchises')} style={styles.linkRow}>
            <Text style={[styles.linkText, { color: theme.brandEnd }]}>Full Matrix</Text>
            <ArrowRight size={13} color={theme.brandEnd} strokeWidth={2} />
          </TouchableOpacity>
        </View>
        <View style={styles.listGap}>
          {franchises.map(f => {
            const barColor =
              f.slaCompliancePct >= 90
                ? '#059669'
                : f.slaCompliancePct >= 80
                ? '#D97706'
                : '#E11D48';
            return (
              <TouchableOpacity
                key={f.id}
                onPress={() => onFilterBookingsByFranchise(f.id)}
                activeOpacity={0.8}
                style={styles.slaBarItem}
              >
                <View style={styles.rowBetween}>
                  <Text style={[styles.itemTitle, { color: theme.text, flex: 1 }]} numberOfLines={1}>
                    {f.name}
                  </Text>
                  <Text style={[styles.slaPctText, { color: barColor }]}>
                    {f.slaCompliancePct}%
                  </Text>
                </View>
                <View style={[styles.progressTrack, { backgroundColor: theme.surfaceAlt }]}>
                  <View
                    style={[
                      styles.progressFill,
                      { width: `${Math.min(100, f.slaCompliancePct)}%`, backgroundColor: barColor },
                    ]}
                  />
                </View>
                <Text style={[styles.itemMeta, { color: theme.textSubtle }]}>
                  Avg {f.avgTurnaroundHrs}h vs {f.targetTurnaroundHrs}h · {f.activeBays}/{f.totalBays} bays
                  {f.monthlyOverdue > 0 ? ` · ${f.monthlyOverdue} late` : ''}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* 7-Day Revenue Chart */}
      <View
        style={[
          styles.panel,
          { backgroundColor: theme.surface, borderColor: theme.border, shadowColor: theme.shadow },
        ]}
      >
        <View style={[styles.panelHeader, { borderBottomColor: theme.border }]}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            7-Day Service Revenue
          </Text>
          <TouchableOpacity onPress={() => onNavigate('revenue')} style={styles.linkRow}>
            <Text style={[styles.linkText, { color: theme.brandEnd }]}>Ledger</Text>
            <ArrowRight size={13} color={theme.brandEnd} strokeWidth={2} />
          </TouchableOpacity>
        </View>
        <RevenueBarChart theme={theme} data={revenueSeries} />
      </View>

      {/* Shift Handover Summary Strip */}
      <View
        style={[
          styles.handoverCard,
          {
            backgroundColor: theme.heroBg,
            borderColor: theme.brandBorder,
          },
        ]}
      >
        <View style={styles.flex1}>
          <Text style={[styles.handoverTitle, { color: theme.text }]}>
            Shift Handover Summary
          </Text>
          <Text style={[styles.handoverSub, { color: theme.textMuted }]}>
            {stats.completedCount} completed · {stats.activeCount} active · {formatINR(stats.completedRevenue)} collected · {stats.pendingOrdersCount} procurement UTRs pending
          </Text>
        </View>
        <BrandGradientButton
          small
          pill
          height={38}
          label="Review & Send"
          onPress={onOpenDailyReport}
          icon={<Send size={13} color="#FFFFFF" strokeWidth={1.75} />}
        />
      </View>
    </View>
  );
};

/* ============================================================================
 * 2. BOOKINGS VIEW
 * ============================================================================ */
export const BookingsView: React.FC<{
  theme: ThemeTokens;
  compact: boolean;
  bookings: Booking[];
  franchises: FranchiseSLA[];
  franchiseFilter: string;
  onFranchiseFilterChange: (id: string) => void;
  onInspectBooking: (bookingId: string) => void;
  onOpenDelay: (bookingId: string) => void;
  onEscalate: (draft: EscalationDraft) => void;
  onToast: (msg: string) => void;
}> = ({
  theme,
  compact,
  bookings,
  franchises,
  franchiseFilter,
  onFranchiseFilterChange,
  onInspectBooking,
  onOpenDelay,
  onEscalate,
  onToast,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | BookingStatus>('all');
  const [modeFilter, setModeFilter] = useState<'all' | 'garage' | 'doorstep'>('all');
  const [search, setSearch] = useState('');

  const statusCounts = useMemo(() => {
    const map: Record<string, number> = { all: bookings.length };
    bookings.forEach(b => {
      map[b.status] = (map[b.status] || 0) + 1;
    });
    return map;
  }, [bookings]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter(b => {
      if (statusFilter !== 'all' && b.status !== statusFilter) return false;
      if (modeFilter !== 'all' && b.serviceMode !== modeFilter) return false;
      if (franchiseFilter !== 'all' && b.franchiseId !== franchiseFilter) return false;
      if (!q) return true;
      return (
        b.code.toLowerCase().includes(q) ||
        b.customerName.toLowerCase().includes(q) ||
        b.vehicleReg.toLowerCase().includes(q) ||
        b.vehicleModel.toLowerCase().includes(q) ||
        b.franchiseName.toLowerCase().includes(q) ||
        b.technicianName.toLowerCase().includes(q)
      );
    });
  }, [bookings, statusFilter, modeFilter, franchiseFilter, search]);

  const handleExport = async () => {
    const ok = await shareCsvExport(
      'FIC Service Bookings Export',
      ['Code', 'Customer', 'Phone', 'Vehicle', 'Reg', 'Franchise', 'Mode', 'Tech', 'Status', 'Base', 'Extra', 'SLA Mins', 'Delay Reason'],
      filtered.map(b => [
        b.code,
        b.customerName,
        b.customerPhone,
        b.vehicleModel,
        b.vehicleReg,
        b.franchiseName,
        b.serviceMode,
        b.technicianName,
        b.status,
        b.amount,
        b.extraEstimateAmount,
        b.slaVarianceMins,
        b.delayLogs[0]
          ? `${DELAY_REASONS[b.delayLogs[0].reasonCode].shortLabel}: ${b.delayLogs[0].note}`
          : '',
      ]),
    );
    onToast(ok ? `Exported ${filtered.length} bookings CSV.` : 'Export cancelled.');
  };

  const statusTabs: { key: 'all' | BookingStatus; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'overdue', label: 'Overdue' },
    { key: 'in_progress', label: 'In Progress' },
    { key: 'qc_pending', label: 'QC Pending' },
    { key: 'qc_rework', label: 'QC Rework' },
    { key: 'pending', label: 'Scheduled' },
    { key: 'completed', label: 'Delivered' },
  ];

  return (
    <View style={styles.sectionStack}>
      <View style={styles.rowBetween}>
        <View style={styles.flex1}>
          <Text style={[styles.viewHeading, { color: theme.text }]}>Service Bookings</Text>
          <Text style={[styles.panelSub, { color: theme.textSubtle }]}>
            {filtered.length} of {bookings.length} jobs visible
          </Text>
        </View>
        <TouchableOpacity
          onPress={handleExport}
          style={[
            styles.outlinePill,
            { backgroundColor: theme.surface, borderColor: theme.borderStrong },
          ]}
        >
          <Download size={14} color={theme.brandEnd} strokeWidth={1.75} />
          <Text style={[styles.outlinePillText, { color: theme.brandEnd }]}>CSV</Text>
        </TouchableOpacity>
      </View>

      {/* Search */}
      <View
        style={[
          styles.searchBar,
          { backgroundColor: theme.surface, borderColor: theme.borderStrong },
        ]}
      >
        <Search size={16} color={theme.textSubtle} strokeWidth={1.75} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search code, customer, reg, vehicle, tech..."
          placeholderTextColor={theme.textSubtle}
          style={[styles.searchInput, { color: theme.text }]}
        />
      </View>

      {/* Status Filter Chips */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hChips}>
        {statusTabs.map(tab => {
          const active = statusFilter === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              onPress={() => setStatusFilter(tab.key)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? theme.brandEnd : theme.surface,
                  borderColor: active ? theme.brandEnd : theme.borderStrong,
                },
              ]}
            >
              <Text style={[styles.chipText, { color: active ? '#FFFFFF' : theme.text }]}>
                {tab.label} ({statusCounts[tab.key] || 0})
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Mode Switch */}
      <View style={styles.segmentRow}>
        {(
          [
            ['all', 'All Modes'],
            ['garage', 'Garage Bay'],
            ['doorstep', 'Doorstep Van'],
          ] as const
        ).map(([m, label]) => {
          const active = modeFilter === m;
          return (
            <TouchableOpacity
              key={m}
              onPress={() => setModeFilter(m)}
              style={[
                styles.segmentBtn,
                {
                  backgroundColor: active ? theme.brandSoft : theme.surface,
                  borderColor: active ? theme.brand : theme.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.segmentText,
                  { color: active ? theme.brandEnd : theme.textMuted },
                ]}
              >
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Franchise Filter Chips */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hChips}>
        <TouchableOpacity
          onPress={() => onFranchiseFilterChange('all')}
          style={[
            styles.chip,
            {
              backgroundColor: franchiseFilter === 'all' ? theme.brandEnd : theme.surface,
              borderColor: franchiseFilter === 'all' ? theme.brandEnd : theme.border,
            },
          ]}
        >
          <Text
            style={[
              styles.chipText,
              { color: franchiseFilter === 'all' ? '#FFFFFF' : theme.textMuted },
            ]}
          >
            All Hubs
          </Text>
        </TouchableOpacity>
        {franchises.map(f => {
          const active = franchiseFilter === f.id;
          return (
            <TouchableOpacity
              key={f.id}
              onPress={() => onFranchiseFilterChange(f.id)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? theme.brandEnd : theme.surface,
                  borderColor: active ? theme.brandEnd : theme.border,
                },
              ]}
            >
              <Text style={[styles.chipText, { color: active ? '#FFFFFF' : theme.textMuted }]}>
                {f.name}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Booking Cards */}
      {filtered.length === 0 ? (
        <View style={[styles.panel, styles.emptyBox, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Car size={24} color={theme.textSubtle} strokeWidth={1.75} />
          <Text style={[styles.emptyText, { color: theme.textSubtle }]}>
            No bookings match your current filters.
          </Text>
        </View>
      ) : (
        <View style={styles.listGap}>
          {filtered.map(b => {
            const meta = getBookingStatusMeta(b.status);
            const sla = formatSlaVariance(b.slaVarianceMins, b.status);
            return (
              <View
                key={b.id}
                style={[
                  styles.card,
                  {
                    padding: compact ? 11 : 14,
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                    shadowColor: theme.shadow,
                  },
                ]}
              >
                <View style={styles.rowBetween}>
                  <View style={styles.rowCenter}>
                    <Text style={[styles.itemCode, { color: theme.brandEnd }]}>{b.code}</Text>
                    <View style={[styles.statusTag, { backgroundColor: meta.bg }]}>
                      <Text style={[styles.statusTagText, { color: meta.color }]}>
                        {meta.label}
                      </Text>
                    </View>
                  </View>
                  <View style={[styles.statusTag, { backgroundColor: sla.bg }]}>
                    <Clock size={10} color={sla.color} strokeWidth={2} />
                    <Text style={[styles.statusTagText, { color: sla.color }]}>{sla.text}</Text>
                  </View>
                </View>

                <Text style={[styles.itemTitle, { color: theme.text, marginTop: 4 }]}>
                  {b.customerName} · {b.vehicleModel} ({b.vehicleReg})
                </Text>
                <Text style={[styles.itemMeta, { color: theme.textMuted }]}>
                  {b.servicePackage}
                </Text>

                <View style={[styles.metaBar, { borderTopColor: theme.border }]}>
                  <View style={[styles.rowCenter, { flex: 1 }]}>
                    {b.serviceMode === 'doorstep' ? (
                      <Home size={12} color={theme.brand} strokeWidth={1.75} />
                    ) : (
                      <Building2 size={12} color={theme.brandEnd} strokeWidth={1.75} />
                    )}
                    <Text style={[styles.itemMeta, { color: theme.textSubtle, flex: 1 }]} numberOfLines={1}>
                      {b.franchiseName} · {b.bayOrVan} · {b.technicianName}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={[styles.amountText, { color: theme.text }]}>
                      {formatINR(b.amount + b.extraEstimateAmount)}
                    </Text>
                    {b.extraEstimateAmount > 0 ? (
                      <Text style={{ fontSize: 10, fontWeight: '700', color: '#D97706' }}>
                        +{formatINR(b.extraEstimateAmount)} extra
                      </Text>
                    ) : null}
                  </View>
                </View>

                {b.delayLogs[0] ? (
                  <View
                    style={[
                      styles.delayAuditStrip,
                      {
                        backgroundColor: theme.isDark ? 'rgba(217,119,6,0.14)' : '#FFFBEB',
                        borderColor: theme.isDark ? 'rgba(217,119,6,0.35)' : '#FDE68A',
                      },
                    ]}
                  >
                    <Text style={[styles.delayPreviewText, { color: '#B45309' }]} numberOfLines={2}>
                      {DELAY_REASONS[b.delayLogs[0].reasonCode].shortLabel}: {b.delayLogs[0].note}
                    </Text>
                  </View>
                ) : b.status === 'overdue' ? (
                  <View
                    style={[
                      styles.delayAuditStrip,
                      {
                        backgroundColor: theme.isDark ? 'rgba(225,29,72,0.14)' : '#FFF1F2',
                        borderColor: theme.isDark ? 'rgba(225,29,72,0.35)' : '#FECDD3',
                      },
                    ]}
                  >
                    <Text style={[styles.delayPreviewText, { color: '#BE123C' }]}>
                      Unlogged breach — tap Delay to record reason
                    </Text>
                  </View>
                ) : null}

                <View style={styles.cardActionsRow}>
                  <TouchableOpacity
                    onPress={() => dialPhone(b.customerPhone)}
                    style={[
                      styles.miniAction,
                      { backgroundColor: theme.brandSoft, borderColor: theme.brandBorder },
                    ]}
                  >
                    <Phone size={12} color={theme.brandEnd} strokeWidth={1.75} />
                    <Text style={[styles.miniActionText, { color: theme.brandEnd }]}>Call</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() =>
                      openWhatsAppChat(
                        b.customerPhone,
                        `Hi ${b.customerName}, update on booking ${b.code} (${b.vehicleReg}) at ${b.franchiseName}.`,
                      )
                    }
                    style={[
                      styles.miniAction,
                      { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0' },
                    ]}
                  >
                    <MessageCircle size={12} color="#047857" strokeWidth={1.75} />
                    <Text style={[styles.miniActionText, { color: '#047857' }]}>WhatsApp</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => onInspectBooking(b.id)}
                    style={[
                      styles.miniAction,
                      { backgroundColor: theme.surfaceAlt, borderColor: theme.borderStrong },
                    ]}
                  >
                    <Text style={[styles.miniActionText, { color: theme.text }]}>Inspect</Text>
                  </TouchableOpacity>
                  {b.status !== 'completed' ? (
                    <TouchableOpacity
                      onPress={() => onOpenDelay(b.id)}
                      style={[
                        styles.miniAction,
                        { backgroundColor: '#FFFBEB', borderColor: '#FDE68A' },
                      ]}
                    >
                      <AlertTriangle size={12} color="#B45309" strokeWidth={1.75} />
                      <Text style={[styles.miniActionText, { color: '#B45309' }]}>Delay</Text>
                    </TouchableOpacity>
                  ) : null}
                  <TouchableOpacity
                    onPress={() =>
                      onEscalate({
                        targetType: 'booking',
                        targetName: `${b.code} · ${b.franchiseName}`,
                        franchiseName: b.franchiseName,
                        relatedBookingCode: b.code,
                      })
                    }
                    style={[
                      styles.miniAction,
                      { backgroundColor: '#FFF1F2', borderColor: '#FECDD3' },
                    ]}
                  >
                    <ShieldAlert size={12} color="#BE123C" strokeWidth={1.75} />
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
};

/* ============================================================================
 * 3. QC PHOTO QUEUE VIEW
 * ============================================================================ */
export const QcPhotoQueueView: React.FC<{
  theme: ThemeTokens;
  bookings: Booking[];
  onToggleChecklist: (bookingId: string, itemId: string) => void;
  onQcDecision: (
    bookingId: string,
    decision: 'approved' | 'rework',
    remarks: string,
    checklist: Booking['qcChecklist'],
  ) => void;
}> = ({ theme, bookings, onToggleChecklist, onQcDecision }) => {
  const [filter, setFilter] = useState<'pending' | 'rework' | 'approved'>('pending');
  const [viewMode, setViewMode] = useState<'split' | 'side'>('split');
  const [splitPct, setSplitPct] = useState<number>(50);
  const [compareWidth, setCompareWidth] = useState<number>(300);
  const [photoSetIdx, setPhotoSetIdx] = useState<number>(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [remarks, setRemarks] = useState('');
  const compareWidthRef = useRef<number>(300);
  compareWidthRef.current = compareWidth;

  const sliderPanResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: evt => {
          const w = Math.max(1, compareWidthRef.current);
          const pct = Math.round(Math.max(5, Math.min(95, (evt.nativeEvent.locationX / w) * 100)));
          setSplitPct(pct);
        },
        onPanResponderMove: evt => {
          const w = Math.max(1, compareWidthRef.current);
          const pct = Math.round(Math.max(5, Math.min(95, (evt.nativeEvent.locationX / w) * 100)));
          setSplitPct(pct);
        },
      }),
    [],
  );

  const queueBuckets = useMemo(() => {
    const withQc = bookings.filter(
      b =>
        b.status === 'qc_pending' ||
        b.status === 'qc_rework' ||
        b.qcStatus === 'approved' ||
        b.qcStatus === 'rework' ||
        Boolean(b.qcPhotos?.length),
    );
    return {
      pending: withQc.filter(b => b.status === 'qc_pending'),
      rework: withQc.filter(b => b.status === 'qc_rework' || b.qcStatus === 'rework'),
      approved: withQc.filter(
        b => b.qcStatus === 'approved' || b.status === 'completed',
      ),
    };
  }, [bookings]);

  const activeList = queueBuckets[filter];
  const selected =
    activeList.find(b => b.id === selectedId) || activeList[0] || null;
  const isApproved = selected?.status === 'completed';

  const photoSets = selected?.qcPhotos?.length
    ? selected.qcPhotos
    : selected
    ? [
        {
          label: 'Exterior & Cabin Finish',
          beforeUrl: '',
          afterUrl: '',
          uploadedAt: selected.scheduledAt,
        },
      ]
    : [];
  const currentSet = photoSets[Math.min(photoSetIdx, Math.max(0, photoSets.length - 1))];

  const resolvedChecklist = selected?.qcChecklist?.length
    ? selected.qcChecklist
    : [
        { id: 'c1', label: 'Exterior finish free of swirls, dust & streaks', checked: false },
        { id: 'c2', label: 'Interior cabin vacuumed, sanitized & odour-free', checked: false },
        { id: 'c3', label: 'Wheels, tyres & wheel arches dressed cleanly', checked: false },
        { id: 'c4', label: 'Glass, mirrors & windscreen spotless', checked: false },
        { id: 'c5', label: 'Tools cleared & customer handover sheet ready', checked: false },
      ];
  const checkedCount = resolvedChecklist.filter(i => i.checked).length;

  return (
    <View style={styles.sectionStack}>
      <View>
        <Text style={[styles.viewHeading, { color: theme.text }]}>QC Photo Verification</Text>
        <Text style={[styles.panelSub, { color: theme.textSubtle }]}>
          Compare before/after finish & verify 5-point checklist
        </Text>
      </View>

      {/* Filter Tabs */}
      <View style={styles.segmentRow}>
        {[
          { key: 'pending' as const, label: `Awaiting QC (${queueBuckets.pending.length})` },
          { key: 'rework' as const, label: `Rework (${queueBuckets.rework.length})` },
          { key: 'approved' as const, label: `Approved (${queueBuckets.approved.length})` },
        ].map(t => {
          const active = filter === t.key;
          return (
            <TouchableOpacity
              key={t.key}
              onPress={() => {
                setFilter(t.key);
                setSelectedId(null);
                setPhotoSetIdx(0);
              }}
              style={[
                styles.segmentBtn,
                {
                  backgroundColor: active ? theme.brandEnd : theme.surface,
                  borderColor: active ? theme.brandEnd : theme.border,
                },
              ]}
            >
              <Text
                style={[styles.segmentText, { color: active ? '#FFFFFF' : theme.textMuted }]}
                numberOfLines={1}
              >
                {t.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Queue Selector */}
      {activeList.length === 0 ? (
        <View style={[styles.panel, styles.emptyBox, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <CheckCircle2 size={24} color="#059669" strokeWidth={1.75} />
          <Text style={[styles.emptyText, { color: theme.textSubtle }]}>
            No jobs currently in this QC queue.
          </Text>
        </View>
      ) : (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hChips}>
            {activeList.map(b => {
              const active = selected?.id === b.id;
              return (
                <TouchableOpacity
                  key={b.id}
                  onPress={() => {
                    setSelectedId(b.id);
                    setPhotoSetIdx(0);
                    setRemarks(b.qcRemarks || '');
                  }}
                  style={[
                    styles.queueCardChip,
                    {
                      backgroundColor: active ? theme.brandSoft : theme.surface,
                      borderColor: active ? theme.brand : theme.border,
                    },
                  ]}
                >
                  <Text style={[styles.itemCode, { color: active ? theme.brandEnd : theme.text }]}>
                    {b.code}
                  </Text>
                  <Text style={[styles.itemMeta, { color: theme.textSubtle }]} numberOfLines={1}>
                    {b.vehicleModel}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {selected && currentSet ? (
            <View
              style={[
                styles.panel,
                { backgroundColor: theme.surface, borderColor: theme.border, shadowColor: theme.shadow },
              ]}
            >
              <View style={styles.rowBetween}>
                <View style={styles.flex1}>
                  <Text style={[styles.itemCode, { color: theme.brandEnd }]}>
                    {selected.code} · {selected.franchiseName}
                  </Text>
                  <Text style={[styles.sectionTitle, { color: theme.text }]}>
                    {selected.vehicleModel} ({selected.vehicleReg})
                  </Text>
                  <Text style={[styles.itemMeta, { color: theme.textSubtle }]}>
                    Tech: {selected.technicianName} · {selected.servicePackage}
                  </Text>
                </View>
                <View style={styles.rowCenter}>
                  <TouchableOpacity
                    onPress={() => setViewMode('split')}
                    style={[
                      styles.iconToggle,
                      {
                        backgroundColor: viewMode === 'split' ? theme.brandEnd : theme.surfaceAlt,
                        borderColor: viewMode === 'split' ? theme.brandEnd : theme.border,
                      },
                    ]}
                  >
                    <SlidersHorizontal
                      size={14}
                      color={viewMode === 'split' ? '#FFFFFF' : theme.textMuted}
                      strokeWidth={1.75}
                    />
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setViewMode('side')}
                    style={[
                      styles.iconToggle,
                      {
                        backgroundColor: viewMode === 'side' ? theme.brandEnd : theme.surfaceAlt,
                        borderColor: viewMode === 'side' ? theme.brandEnd : theme.border,
                      },
                    ]}
                  >
                    <Columns2
                      size={14}
                      color={viewMode === 'side' ? '#FFFFFF' : theme.textMuted}
                      strokeWidth={1.75}
                    />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Photo Set Selector */}
              {photoSets.length > 1 ? (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hChips}>
                  {photoSets.map((ps, i) => {
                    const active = i === photoSetIdx;
                    return (
                      <TouchableOpacity
                        key={ps.label}
                        onPress={() => setPhotoSetIdx(i)}
                        style={[
                          styles.chip,
                          {
                            backgroundColor: active ? theme.brandSoft : theme.surfaceAlt,
                            borderColor: active ? theme.brand : theme.border,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            { color: active ? theme.brandEnd : theme.textMuted },
                          ]}
                        >
                          {ps.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              ) : null}

              {/* Photo Compare Viewer */}
              {viewMode === 'side' ? (
                <View style={styles.twoCol}>
                  <View style={styles.flex1}>
                    <QcPhotoPreview
                      label={currentSet.label}
                      phase="before"
                      url={currentSet.beforeUrl}
                      uploadedAt={currentSet.uploadedAt}
                      theme={theme}
                      height={150}
                    />
                  </View>
                  <View style={styles.flex1}>
                    <QcPhotoPreview
                      label={currentSet.label}
                      phase="after"
                      url={currentSet.afterUrl}
                      uploadedAt={currentSet.uploadedAt}
                      theme={theme}
                      height={150}
                    />
                  </View>
                </View>
              ) : (
                <View style={{ gap: 8 }}>
                  <View
                    onLayout={e => {
                      const w = e.nativeEvent.layout.width;
                      if (w > 0) setCompareWidth(w);
                    }}
                    {...sliderPanResponder.panHandlers}
                    style={styles.splitOverlayFrame}
                  >
                    <QcPhotoPreview
                      label={currentSet.label}
                      phase="after"
                      url={currentSet.afterUrl}
                      uploadedAt={currentSet.uploadedAt}
                      theme={theme}
                      height={176}
                    />
                    <View
                      pointerEvents="none"
                      style={[
                        styles.beforeOverlayClip,
                        { width: `${splitPct}%` },
                      ]}
                    >
                      <View style={{ width: compareWidth }}>
                        <QcPhotoPreview
                          label={currentSet.label}
                          phase="before"
                          url={currentSet.beforeUrl}
                          uploadedAt={currentSet.uploadedAt}
                          theme={theme}
                          height={176}
                        />
                      </View>
                    </View>
                    <View
                      pointerEvents="none"
                      style={[
                        styles.dragDividerLine,
                        { left: `${splitPct}%`, backgroundColor: theme.brandGold },
                      ]}
                    >
                      <View style={[styles.dragHandleCircle, { backgroundColor: '#FFFFFF', borderColor: theme.brandGold }]}>
                        <MoveHorizontal size={14} color={theme.brandEnd} strokeWidth={2.2} />
                      </View>
                    </View>
                  </View>
                  <View style={styles.splitControls}>
                    <Text style={[styles.itemMeta, { color: theme.textSubtle }]}>
                      Drag slider to compare · Before {splitPct}% / After {100 - splitPct}%
                    </Text>
                    <View style={styles.rowCenter}>
                      {[20, 35, 50, 65, 80].map(pct => (
                        <TouchableOpacity
                          key={pct}
                          onPress={() => setSplitPct(pct)}
                          style={[
                            styles.pctBtn,
                            {
                              backgroundColor: splitPct === pct ? theme.brandEnd : theme.surfaceAlt,
                              borderColor: splitPct === pct ? theme.brandEnd : theme.border,
                            },
                          ]}
                        >
                          <Text
                            style={{
                              fontSize: 10.5,
                              fontWeight: '700',
                              color: splitPct === pct ? '#FFFFFF' : theme.textMuted,
                            }}
                          >
                            {pct}%
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                </View>
              )}

              {/* Technician Remarks */}
              {selected.qcTechnicianNote ? (
                <View
                  style={[
                    styles.noteBox,
                    { backgroundColor: theme.brandSoft, borderColor: theme.brandBorder },
                  ]}
                >
                  <Text style={[styles.noteLabel, { color: theme.brandEnd }]}>
                    Technician Remarks
                  </Text>
                  <Text style={[styles.noteText, { color: theme.text }]}>
                    {selected.qcTechnicianNote}
                  </Text>
                </View>
              ) : null}

              {/* 5-Point Checklist */}
              <View style={{ gap: 6 }}>
                <View style={styles.rowBetween}>
                  <Text style={[styles.subHeading, { color: theme.text }]}>
                    5-Point Inspection Checklist
                  </Text>
                  <Text
                    style={[
                      styles.itemCode,
                      { color: checkedCount === resolvedChecklist.length ? '#059669' : '#D97706' },
                    ]}
                  >
                    {checkedCount}/{resolvedChecklist.length} verified
                  </Text>
                </View>
                {resolvedChecklist.map(item => (
                  <TouchableOpacity
                    key={item.id}
                    disabled={isApproved}
                    onPress={() => onToggleChecklist(selected.id, item.id)}
                    style={[
                      styles.checkRow,
                      {
                        opacity: isApproved ? 0.78 : 1,
                        backgroundColor: item.checked
                          ? theme.isDark
                            ? 'rgba(16,185,129,0.14)'
                            : '#ECFDF5'
                          : theme.surfaceAlt,
                        borderColor: item.checked ? '#6EE7B7' : theme.border,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.checkBox,
                        {
                          backgroundColor: item.checked ? '#059669' : 'transparent',
                          borderColor: item.checked ? '#059669' : theme.borderStrong,
                        },
                      ]}
                    >
                      {item.checked ? <Check size={12} color="#FFFFFF" strokeWidth={2.5} /> : null}
                    </View>
                    <Text style={[styles.checkLabel, { color: theme.text }]}>{item.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {isApproved ? (
                <View
                  style={[
                    styles.approvedBanner,
                    {
                      backgroundColor: theme.isDark ? 'rgba(16,185,129,0.16)' : '#ECFDF5',
                      borderColor: theme.isDark ? 'rgba(16,185,129,0.38)' : '#A7F3D0',
                    },
                  ]}
                >
                  <CheckCircle2 size={16} color="#047857" strokeWidth={1.75} />
                  <Text style={[styles.noteText, { color: '#047857', flex: 1, fontWeight: '600' }]}>
                    QC Approved{selected.qcReviewedAt ? ` · ${selected.qcReviewedAt}` : ''} —{' '}
                    {selected.qcRemarks || 'Verified and cleared for customer delivery.'}
                  </Text>
                </View>
              ) : (
                <>
                  {/* Supervisor Remarks */}
                  <TextInput
                    value={remarks}
                    onChangeText={setRemarks}
                    multiline
                    placeholder="Add supervisor QC remark or rework instruction..."
                    placeholderTextColor={theme.textSubtle}
                    style={[
                      styles.multilineInput,
                      {
                        backgroundColor: theme.inputBg,
                        borderColor: theme.borderStrong,
                        color: theme.text,
                      },
                    ]}
                  />

                  {/* Decision Buttons */}
                  <View style={styles.twoCol}>
                    <TouchableOpacity
                      onPress={() => {
                        onQcDecision(
                          selected.id,
                          'rework',
                          remarks.trim() || 'Rework requested after photo inspection.',
                          resolvedChecklist,
                        );
                        setRemarks('');
                      }}
                      style={styles.reworkBtn}
                    >
                      <RotateCcw size={14} color="#C2410C" strokeWidth={1.75} />
                      <Text style={styles.reworkBtnText}>Request Rework</Text>
                    </TouchableOpacity>
                    <BrandGradientButton
                      small
                      height={42}
                      label="Approve QC"
                      onPress={() => {
                        onQcDecision(
                          selected.id,
                          'approved',
                          remarks.trim() || 'QC verified and cleared for customer delivery.',
                          resolvedChecklist.map(i => ({ ...i, checked: true })),
                        );
                        setRemarks('');
                      }}
                      icon={<CheckCircle2 size={14} color="#FFFFFF" strokeWidth={1.75} />}
                      style={{ flex: 1.2 }}
                    />
                  </View>
                </>
              )}
            </View>
          ) : null}
        </>
      )}
    </View>
  );
};

/* ============================================================================
 * 4. CUSTOMER QUERIES (SOS DESK) VIEW
 * ============================================================================ */
export const CustomerQueriesView: React.FC<{
  theme: ThemeTokens;
  queries: CustomerQuery[];
  onInspectBooking: (bookingId: string) => void;
  onUpdateStatus: (queryId: string, status: CustomerQuery['status'], note?: string) => void;
  onAddFollowUp: (queryId: string, channel: 'Call' | 'WhatsApp', note: string) => void;
  onToast: (msg: string) => void;
}> = ({
  theme,
  queries,
  onInspectBooking,
  onUpdateStatus,
  onAddFollowUp,
  onToast,
}) => {
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved'>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [channel, setChannel] = useState<'Call' | 'WhatsApp'>('Call');
  const [noteInput, setNoteInput] = useState('');

  const filtered = useMemo(() => {
    if (filter === 'pending') {
      return queries.filter(
        q =>
          q.status === 'pending_customer' ||
          q.status === 'follow_up_sent' ||
          q.status === 'revised',
      );
    }
    if (filter === 'approved') {
      return queries.filter(q => q.status === 'approved');
    }
    return queries;
  }, [queries, filter]);

  const selected = filtered.find(q => q.id === selectedId) || filtered[0] || null;
  const extraTotal = selected
    ? selected.extraItems.reduce((s, it) => s + it.amount, 0)
    : 0;

  const handleCopyQuote = (q: CustomerQuery) => {
    const extra = q.extraItems.reduce((s, it) => s + it.amount, 0);
    const lines = [
      `FIC CCCP Extra Estimate — ${q.bookingCode}`,
      `${q.customerName} | ${q.vehicleModel} (${q.vehicleReg})`,
      ...q.extraItems.map(i => `• ${i.partOrService}: ${formatINR(i.amount)} (${i.reason})`),
      `Original: ${formatINR(q.originalAmount)} | Extra: ${formatINR(extra)}`,
      `Revised Total: ${formatINR(q.originalAmount + extra)}`,
    ];
    copyText(lines.join('\n'));
    onToast('Estimate quote copied to clipboard.');
  };

  return (
    <View style={styles.sectionStack}>
      <View>
        <Text style={[styles.viewHeading, { color: theme.text }]}>SOS & Extra Estimates</Text>
        <Text style={[styles.panelSub, { color: theme.textSubtle }]}>
          Follow up with customers & record approval audit trail
        </Text>
      </View>

      <View style={styles.segmentRow}>
        {[
          { key: 'all' as const, label: `All (${queries.length})` },
          {
            key: 'pending' as const,
            label: `Pending (${queries.filter(q => q.status === 'pending_customer' || q.status === 'follow_up_sent').length})`,
          },
          {
            key: 'approved' as const,
            label: `Approved (${queries.filter(q => q.status === 'approved').length})`,
          },
        ].map(t => {
          const active = filter === t.key;
          return (
            <TouchableOpacity
              key={t.key}
              onPress={() => setFilter(t.key)}
              style={[
                styles.segmentBtn,
                {
                  backgroundColor: active ? theme.brandEnd : theme.surface,
                  borderColor: active ? theme.brandEnd : theme.border,
                },
              ]}
            >
              <Text style={[styles.segmentText, { color: active ? '#FFFFFF' : theme.textMuted }]}>
                {t.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Queue List */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hChips}>
        {filtered.map(q => {
          const active = selected?.id === q.id;
          const qMeta = getQueryStatusMeta(q.status);
          const qExtra = q.extraItems.reduce((s, it) => s + it.amount, 0);
          return (
            <TouchableOpacity
              key={q.id}
              onPress={() => setSelectedId(q.id)}
              style={[
                styles.queryQueueCard,
                {
                  backgroundColor: active ? theme.brandSoft : theme.surface,
                  borderColor: active ? theme.brand : theme.border,
                },
              ]}
            >
              <View style={styles.rowBetween}>
                <Text style={[styles.itemCode, { color: theme.brandEnd }]}>{q.bookingCode}</Text>
                <Text style={[styles.amountText, { color: '#D97706', fontSize: 11.5 }]}>
                  +{formatINR(qExtra)}
                </Text>
              </View>
              <Text style={[styles.itemTitle, { color: theme.text }]} numberOfLines={1}>
                {q.customerName}
              </Text>
              <Text style={[styles.statusTagText, { color: qMeta.color }]} numberOfLines={1}>
                {qMeta.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Active Query Detail Panel */}
      {!selected ? (
        <View style={[styles.panel, styles.emptyBox, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Headphones size={24} color={theme.textSubtle} strokeWidth={1.75} />
          <Text style={[styles.emptyText, { color: theme.textSubtle }]}>
            No customer queries in this view.
          </Text>
        </View>
      ) : (
        <View
          style={[
            styles.panel,
            { backgroundColor: theme.surface, borderColor: theme.border, shadowColor: theme.shadow },
          ]}
        >
          <View style={styles.rowBetween}>
            <TouchableOpacity onPress={() => onInspectBooking(selected.bookingId)}>
              <Text style={[styles.itemCode, { color: theme.brandEnd, textDecorationLine: 'underline' }]}>
                {selected.bookingCode} (Open Booking)
              </Text>
            </TouchableOpacity>
            <View
              style={[
                styles.statusTag,
                { backgroundColor: getQueryStatusMeta(selected.status).bg },
              ]}
            >
              <Text
                style={[
                  styles.statusTagText,
                  { color: getQueryStatusMeta(selected.status).color },
                ]}
              >
                {getQueryStatusMeta(selected.status).label}
              </Text>
            </View>
          </View>

          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            {selected.customerName} · {selected.vehicleModel} ({selected.vehicleReg})
          </Text>
          <Text style={[styles.itemMeta, { color: theme.textSubtle }]}>
            {selected.franchiseName} · Tech: {selected.technicianName} · Raised {selected.raisedAt}
          </Text>

          <View
            style={[
              styles.noteBox,
              { backgroundColor: theme.surfaceAlt, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.noteLabel, { color: theme.textSubtle }]}>Technician Finding</Text>
            <Text style={[styles.noteText, { color: theme.text }]}>
              {selected.technicianFinding}
            </Text>
          </View>

          {/* Itemized Estimate Breakdown */}
          <View style={[styles.breakdownBox, { borderColor: theme.border }]}>
            <Text style={[styles.subHeading, { color: theme.text }]}>Itemized Extra Estimate</Text>
            {selected.extraItems.map(item => (
              <View key={item.id} style={[styles.breakdownRow, { borderTopColor: theme.border }]}>
                <View style={styles.flex1}>
                  <Text style={[styles.itemTitle, { color: theme.text, fontSize: 12.5 }]}>
                    {item.partOrService}
                  </Text>
                  <Text style={[styles.itemMeta, { color: theme.textSubtle }]}>{item.reason}</Text>
                </View>
                <Text style={[styles.amountText, { color: theme.text }]}>
                  {formatINR(item.amount)}
                </Text>
              </View>
            ))}
            <View style={[styles.totalBox, { backgroundColor: theme.brandSoft }]}>
              <View style={styles.rowBetween}>
                <Text style={[styles.itemMeta, { color: theme.textMuted }]}>Original Base</Text>
                <Text style={[styles.itemMeta, { color: theme.text }]}>
                  {formatINR(selected.originalAmount)}
                </Text>
              </View>
              <View style={styles.rowBetween}>
                <Text style={[styles.itemMeta, { color: '#B45309' }]}>Extra Estimate</Text>
                <Text style={[styles.amountText, { color: '#B45309' }]}>
                  +{formatINR(extraTotal)}
                </Text>
              </View>
              <View style={styles.rowBetween}>
                <Text style={[styles.itemTitle, { color: theme.text }]}>Revised Total</Text>
                <Text style={[styles.amountText, { color: theme.brandEnd, fontSize: 14.5 }]}>
                  {formatINR(selected.originalAmount + extraTotal)}
                </Text>
              </View>
            </View>
          </View>

          {/* Contact & Quote Actions */}
          <View style={styles.cardActionsRow}>
            <TouchableOpacity
              onPress={() => dialPhone(selected.customerPhone)}
              style={[
                styles.miniAction,
                { backgroundColor: theme.brandEnd, borderColor: theme.brandEnd },
              ]}
            >
              <Phone size={12} color="#FFFFFF" strokeWidth={1.75} />
              <Text style={[styles.miniActionText, { color: '#FFFFFF' }]}>Call</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() =>
                openWhatsAppChat(
                  selected.customerPhone,
                  `Hi ${selected.customerName}, extra estimate for ${selected.vehicleModel} (${selected.bookingCode}) is ${formatINR(extraTotal)}. Revised total: ${formatINR(selected.originalAmount + extraTotal)}.`,
                )
              }
              style={[
                styles.miniAction,
                { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0' },
              ]}
            >
              <MessageCircle size={12} color="#047857" strokeWidth={1.75} />
              <Text style={[styles.miniActionText, { color: '#047857' }]}>WhatsApp</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => handleCopyQuote(selected)}
              style={[
                styles.miniAction,
                { backgroundColor: theme.surfaceAlt, borderColor: theme.borderStrong },
              ]}
            >
              <Copy size={12} color={theme.text} strokeWidth={1.75} />
              <Text style={[styles.miniActionText, { color: theme.text }]}>Copy Quote</Text>
            </TouchableOpacity>
          </View>

          {/* Decision Buttons */}
          {selected.status !== 'approved' ? (
            <View style={styles.twoCol}>
              {selected.status !== 'declined' ? (
                <TouchableOpacity
                  onPress={() =>
                    onUpdateStatus(
                      selected.id,
                      'declined',
                      'Customer declined extra estimate. Proceed with base package only.',
                    )
                  }
                  style={[
                    styles.outlineActionBtn,
                    { borderColor: theme.borderStrong, backgroundColor: theme.surfaceAlt },
                  ]}
                >
                  <Text style={[styles.miniActionText, { color: theme.text }]}>Mark Declined</Text>
                </TouchableOpacity>
              ) : null}
              <BrandGradientButton
                small
                height={38}
                label="Mark Approved"
                onPress={() =>
                  onUpdateStatus(
                    selected.id,
                    'approved',
                    `Customer approved extra estimate (${formatINR(extraTotal)}). Cleared technician to proceed.`,
                  )
                }
                icon={<CheckCircle2 size={14} color="#FFFFFF" strokeWidth={1.75} />}
                style={{ flex: 1.2 }}
              />
            </View>
          ) : (
            <View
              style={[
                styles.approvedBanner,
                {
                  backgroundColor: theme.isDark ? 'rgba(16,185,129,0.16)' : '#ECFDF5',
                  borderColor: theme.isDark ? 'rgba(16,185,129,0.38)' : '#A7F3D0',
                },
              ]}
            >
              <CheckCircle2 size={15} color="#047857" strokeWidth={1.75} />
              <Text style={[styles.noteText, { color: '#047857', flex: 1, fontWeight: '600' }]}>
                Extra estimate approved ({formatINR(extraTotal)}). Technician cleared to proceed.
              </Text>
            </View>
          )}

          {/* Follow-Up Composer */}
          <View style={[styles.composerBox, { borderTopColor: theme.border }]}>
            <Text style={[styles.subHeading, { color: theme.text }]}>
              Log Customer Follow-Up
            </Text>
            <View style={styles.rowCenter}>
              {(['Call', 'WhatsApp'] as const).map(ch => {
                const active = channel === ch;
                return (
                  <TouchableOpacity
                    key={ch}
                    onPress={() => setChannel(ch)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? theme.brandEnd : theme.surfaceAlt,
                        borderColor: active ? theme.brandEnd : theme.border,
                      },
                    ]}
                  >
                    <Text style={[styles.chipText, { color: active ? '#FFFFFF' : theme.text }]}>
                      {ch}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <TextInput
              value={noteInput}
              onChangeText={setNoteInput}
              placeholder="Summarize call outcome or customer question..."
              placeholderTextColor={theme.textSubtle}
              style={[
                styles.textInput,
                {
                  backgroundColor: theme.inputBg,
                  borderColor: theme.borderStrong,
                  color: theme.text,
                },
              ]}
            />
            <BrandGradientButton
              small
              height={38}
              label="Log Note"
              disabled={!noteInput.trim()}
              onPress={() => {
                onAddFollowUp(selected.id, channel, noteInput.trim());
                setNoteInput('');
              }}
              icon={<Send size={13} color="#FFFFFF" strokeWidth={1.75} />}
            />
          </View>

          {/* Audit Timeline */}
          <View style={[styles.composerBox, { borderTopColor: theme.border }]}>
            <Text style={[styles.subHeading, { color: theme.text }]}>
              Follow-Up Timeline ({selected.followUpNotes.length})
            </Text>
            {selected.followUpNotes.map(entry => (
              <View
                key={entry.id}
                style={[
                  styles.timelineEntry,
                  { backgroundColor: theme.surfaceAlt, borderColor: theme.border },
                ]}
              >
                <View style={styles.rowBetween}>
                  <Text style={[styles.itemCode, { color: theme.brandEnd }]}>{entry.channel}</Text>
                  <Text style={[styles.itemMeta, { color: theme.textSubtle }]}>
                    {entry.timestamp}
                  </Text>
                </View>
                <Text style={[styles.noteText, { color: theme.textMuted }]}>{entry.note}</Text>
              </View>
            ))}
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  sectionStack: { gap: 12 },
  flex1: { flex: 1 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  rowStart: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  rowCenter: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  twoCol: { flexDirection: 'row', gap: 8 },
  kpiGridOverlap: { gap: 10, marginTop: -22, paddingHorizontal: 2 },
  kpiRow: { flexDirection: 'row', gap: 10 },
  kpiCard: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    gap: 3,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  kpiIconBox: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  kpiValue: { fontSize: 22, fontWeight: '900', letterSpacing: -0.4 },
  kpiLabel: { fontSize: 12, fontWeight: '700' },
  kpiSub: { fontSize: 10.5, fontWeight: '600' },
  blockHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 2 },
  sectionTitle: { fontSize: 15, fontWeight: '800' },
  viewHeading: { fontSize: 18, fontWeight: '900' },
  subHeading: { fontSize: 12.5, fontWeight: '800' },
  panelSub: { fontSize: 11.5 },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  linkText: { fontSize: 12, fontWeight: '700' },
  quickGrid: { flexDirection: 'row', gap: 8 },
  quickTile: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 6,
    alignItems: 'center',
    gap: 6,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 1,
  },
  quickIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLabel: { fontSize: 11, fontWeight: '700' },
  clusterStrip: {
    flexDirection: 'row',
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
  },
  clusterCell: { flex: 1, paddingVertical: 10, paddingHorizontal: 8, alignItems: 'center', gap: 2 },
  clusterDivider: { borderLeftWidth: 1 },
  clusterVal: { fontSize: 13, fontWeight: '800' },
  clusterLbl: { fontSize: 10, fontWeight: '600' },
  panel: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 10,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  panelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    borderBottomWidth: 1,
    paddingBottom: 9,
  },
  segmentRow: { flexDirection: 'row', gap: 6 },
  segmentBtn: {
    flex: 1,
    height: 34,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  segmentText: { fontSize: 11, fontWeight: '700' },
  listGap: { gap: 9 },
  emptyBox: { alignItems: 'center', justifyContent: 'center', paddingVertical: 24, gap: 6 },
  emptyText: { fontSize: 12.5, textAlign: 'center' },
  priorityCard: { borderRadius: 12, borderWidth: 1, gap: 8 },
  regBadge: {
    width: 42,
    height: 42,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  regState: { fontSize: 11, fontWeight: '900', letterSpacing: 0.4 },
  regRto: { fontSize: 10, fontWeight: '700' },
  itemCode: { fontSize: 11.5, fontWeight: '800' },
  itemTitle: { fontSize: 13.5, fontWeight: '700' },
  itemMeta: { fontSize: 11.5 },
  amountText: { fontSize: 13, fontWeight: '800' },
  statusTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  statusTagText: { fontSize: 10, fontWeight: '700' },
  cardActionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  miniAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    height: 30,
  },
  miniActionText: { fontSize: 11.5, fontWeight: '700' },
  slaBarItem: { gap: 4 },
  slaPctText: { fontSize: 12.5, fontWeight: '800' },
  progressTrack: { height: 7, borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 4 },
  handoverCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  handoverTitle: { fontSize: 13.5, fontWeight: '800' },
  handoverSub: { fontSize: 11.5, marginTop: 2 },
  outlinePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    height: 34,
  },
  outlinePillText: { fontSize: 12, fontWeight: '700' },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 42,
  },
  searchInput: { flex: 1, fontSize: 13, paddingVertical: 0 },
  hChips: { gap: 7, paddingVertical: 2 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 11, paddingVertical: 6 },
  chipText: { fontSize: 11.5, fontWeight: '700' },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    gap: 6,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 1,
  },
  metaBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    borderTopWidth: 1,
    paddingTop: 7,
    marginTop: 2,
  },
  queueCardChip: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minWidth: 115,
    gap: 2,
  },
  iconToggle: {
    width: 32,
    height: 32,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  splitFrame: { flexDirection: 'row', borderRadius: 12, overflow: 'hidden', gap: 2 },
  splitDivider: { width: 3 },
  splitOverlayFrame: { position: 'relative', borderRadius: 12, overflow: 'hidden', height: 176 },
  beforeOverlayClip: { position: 'absolute', top: 0, left: 0, bottom: 0, overflow: 'hidden' },
  dragDividerLine: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 3,
    marginLeft: -1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dragHandleCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  approvedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
  },
  delayAuditStrip: {
    borderWidth: 1,
    borderRadius: 9,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  delayPreviewText: { fontSize: 11.5, fontWeight: '600', lineHeight: 16 },
  splitControls: { gap: 6 },
  pctBtn: { borderWidth: 1, borderRadius: 7, paddingHorizontal: 8, paddingVertical: 4 },
  noteBox: { borderWidth: 1, borderRadius: 10, padding: 10, gap: 3 },
  noteLabel: { fontSize: 10.5, fontWeight: '800', textTransform: 'uppercase' },
  noteText: { fontSize: 12.5, lineHeight: 17 },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
  },
  checkBox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkLabel: { flex: 1, fontSize: 12, fontWeight: '600' },
  multilineInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingTop: 10,
    height: 70,
    fontSize: 12.5,
    textAlignVertical: 'top',
  },
  reworkBtn: {
    flex: 1,
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#FDBA74',
    backgroundColor: '#FFF7ED',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  reworkBtnText: { color: '#C2410C', fontSize: 12.5, fontWeight: '700' },
  queryQueueCard: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    width: 158,
    gap: 3,
  },
  breakdownBox: { borderWidth: 1, borderRadius: 12, overflow: 'hidden' },
  breakdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    padding: 10,
    borderTopWidth: 1,
  },
  totalBox: { padding: 10, gap: 4 },
  outlineActionBtn: {
    flex: 1,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  composerBox: { borderTopWidth: 1, paddingTop: 10, gap: 8 },
  textInput: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, height: 40, fontSize: 12.5 },
  timelineEntry: { borderWidth: 1, borderRadius: 10, padding: 9, gap: 3 },
});
