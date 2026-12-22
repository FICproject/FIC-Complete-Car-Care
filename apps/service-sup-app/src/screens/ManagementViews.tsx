import React, { useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  Award,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  Eye,
  FileText,
  Grid3X3,
  IndianRupee,
  List,
  Lock,
  LogOut,
  Minus,
  Moon,
  Package,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  Star,
  Sun,
  TrendingDown,
  TrendingUp,
  Truck,
  User,
  Wrench,
} from 'lucide-react-native';
import { BrandGradientButton } from '../components/BrandButton';
import { EquipmentVisual } from '../components/BrandVisuals';
import { ThemeTokens, formatINR } from '../theme/tokens';
import {
  AppPreferences,
  Booking,
  DailyReport,
  EscalationDraft,
  EscalationReport,
  FranchiseSLA,
  GarageService,
  NavTabId,
  SERVICE_CATEGORIES,
  STORE_CATEGORIES,
  ServiceCategory,
  ServiceDeliveryMode,
  StoreCategory,
  StoreOrder,
  StoreProduct,
  SupervisorProfile,
  Technician,
} from '../types/portal';
import {
  copyText,
  dialPhone,
  formatDeliveryMode,
  formatDuration,
  getTodayDateShort,
  shareCsvExport,
} from '../utils/format';

/* ============================================================================
 * 5. FRANCHISE SLA VIEW
 * ============================================================================ */
export const FranchiseSlaView: React.FC<{
  theme: ThemeTokens;
  franchises: FranchiseSLA[];
  bookings: Booking[];
  onViewServices: (franchiseId: string) => void;
  onViewBookings: (franchiseId: string) => void;
  onEscalate: (draft: EscalationDraft) => void;
}> = ({ theme, franchises, bookings, onViewServices, onViewBookings, onEscalate }) => {
  const clusterStats = useMemo(() => {
    const avgSla =
      franchises.reduce((s, f) => s + f.slaCompliancePct, 0) / Math.max(franchises.length, 1);
    const activeOverdue = bookings.filter(b => b.status === 'overdue').length;
    const openEscalations = franchises.reduce((s, f) => s + f.openEscalations, 0);
    return { avgSla: avgSla.toFixed(1), activeOverdue, openEscalations };
  }, [franchises, bookings]);

  return (
    <View style={styles.sectionStack}>
      <View>
        <Text style={[styles.viewHeading, { color: theme.text }]}>Franchise SLA Matrix</Text>
        <Text style={[styles.panelSub, { color: theme.textSubtle }]}>
          Monitor hub compliance, bay utilization & turnaround variance
        </Text>
      </View>

      <View style={styles.threeCol}>
        <View style={[styles.miniKpi, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={[styles.miniKpiLbl, { color: theme.textSubtle }]}>Cluster Avg SLA</Text>
          <Text style={[styles.miniKpiVal, { color: theme.brandEnd }]}>{clusterStats.avgSla}%</Text>
        </View>
        <View style={[styles.miniKpi, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={[styles.miniKpiLbl, { color: theme.textSubtle }]}>Overdue Today</Text>
          <Text style={[styles.miniKpiVal, { color: '#E11D48' }]}>{clusterStats.activeOverdue}</Text>
        </View>
        <View style={[styles.miniKpi, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={[styles.miniKpiLbl, { color: theme.textSubtle }]}>Open Escalations</Text>
          <Text style={[styles.miniKpiVal, { color: '#D97706' }]}>{clusterStats.openEscalations}</Text>
        </View>
      </View>

      <View style={styles.listGap}>
        {franchises.map(f => {
          const liveJobs = bookings.filter(b => b.franchiseId === f.id && b.status !== 'completed');
          const overdueToday = liveJobs.filter(b => b.status === 'overdue').length;
          const color =
            f.slaCompliancePct >= 90 ? '#059669' : f.slaCompliancePct >= 80 ? '#D97706' : '#E11D48';
          const meetsStandard = f.slaCompliancePct >= 85;
          return (
            <View
              key={f.id}
              style={[
                styles.card,
                { backgroundColor: theme.surface, borderColor: theme.border, shadowColor: theme.shadow },
              ]}
            >
              <View style={styles.rowBetween}>
                <View style={styles.flex1}>
                  <Text style={[styles.itemTitle, { color: theme.text }]}>{f.name}</Text>
                  <Text style={[styles.itemMeta, { color: theme.textSubtle }]}>
                    {f.cityZone} · Mgr: {f.managerName}
                    {f.openEscalations > 0 ? ` · ${f.openEscalations} open esc.` : ''}
                  </Text>
                </View>
                <View style={styles.rowCenter}>
                  {f.trendDeltaPct >= 0 ? (
                    <TrendingUp size={13} color="#059669" strokeWidth={2} />
                  ) : (
                    <TrendingDown size={13} color="#E11D48" strokeWidth={2} />
                  )}
                  <Text style={{ fontSize: 11, fontWeight: '700', color: f.trendDeltaPct >= 0 ? '#059669' : '#E11D48' }}>
                    {f.trendDeltaPct >= 0 ? `+${f.trendDeltaPct}%` : `${f.trendDeltaPct}%`}
                  </Text>
                </View>
              </View>

              <View style={{ gap: 4, marginTop: 4 }}>
                <View style={styles.rowBetween}>
                  <Text style={[styles.itemMeta, { color: theme.textMuted }]}>SLA Compliance</Text>
                  <Text style={{ fontSize: 13, fontWeight: '800', color }}>{f.slaCompliancePct}%</Text>
                </View>
                <View style={[styles.progressTrack, { backgroundColor: theme.surfaceAlt }]}>
                  <View
                    style={[
                      styles.progressFill,
                      { width: `${Math.min(100, f.slaCompliancePct)}%`, backgroundColor: color },
                    ]}
                  />
                </View>
                <Text style={{ fontSize: 10.5, fontWeight: '600', color: meetsStandard ? '#059669' : '#BE123C' }}>
                  {meetsStandard ? 'Meeting cluster standard (85%+ SLA)' : 'Below 85% SLA threshold'}
                </Text>
              </View>

              <View style={[styles.statsGrid, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}>
                <View style={styles.statCell}>
                  <Text style={[styles.statVal, { color: theme.text }]}>
                    {f.avgTurnaroundHrs}h / {f.targetTurnaroundHrs}h
                  </Text>
                  <Text style={[styles.statLbl, { color: theme.textSubtle }]}>Avg / Target TAT</Text>
                </View>
                <View style={styles.statCell}>
                  <Text style={[styles.statVal, { color: theme.text }]}>
                    {f.activeBays}/{f.totalBays} · {f.doorstepVansActive}/{f.doorstepVansTotal}V
                  </Text>
                  <Text style={[styles.statLbl, { color: theme.textSubtle }]}>Bays · Vans</Text>
                </View>
                <View style={styles.statCell}>
                  <Text style={[styles.statVal, { color: overdueToday > 0 ? '#E11D48' : '#059669' }]}>
                    {liveJobs.length} / {overdueToday}
                  </Text>
                  <Text style={[styles.statLbl, { color: theme.textSubtle }]}>Live / Late</Text>
                </View>
                <View style={styles.statCell}>
                  <Text style={[styles.statVal, { color: theme.text }]}>
                    {f.monthlyCompleted} / {f.monthlyOverdue}
                  </Text>
                  <Text style={[styles.statLbl, { color: theme.textSubtle }]}>Mo Done / Late</Text>
                </View>
              </View>

              <View style={styles.cardActionsRow}>
                <TouchableOpacity
                  onPress={() => dialPhone(f.managerPhone)}
                  style={[styles.miniAction, { backgroundColor: theme.brandSoft, borderColor: theme.brandBorder }]}
                >
                  <Phone size={12} color={theme.brandEnd} strokeWidth={1.75} />
                  <Text style={[styles.miniActionText, { color: theme.brandEnd }]}>Call Mgr</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => onViewServices(f.id)}
                  style={[styles.miniAction, { backgroundColor: theme.surfaceAlt, borderColor: theme.borderStrong }]}
                >
                  <Wrench size={12} color={theme.text} strokeWidth={1.75} />
                  <Text style={[styles.miniActionText, { color: theme.text }]}>Services</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => onViewBookings(f.id)}
                  style={[styles.miniAction, { backgroundColor: theme.surfaceAlt, borderColor: theme.borderStrong }]}
                >
                  <Text style={[styles.miniActionText, { color: theme.text }]}>Bookings</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() =>
                    onEscalate({
                      targetType: 'franchise',
                      targetName: f.name,
                      franchiseName: f.name,
                    })
                  }
                  style={[styles.miniAction, { backgroundColor: '#FFF1F2', borderColor: '#FECDD3' }]}
                >
                  <ShieldAlert size={12} color="#BE123C" strokeWidth={1.75} />
                  <Text style={[styles.miniActionText, { color: '#BE123C' }]}>Escalate</Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
};

/* ============================================================================
 * 6. SERVICES LISTING VIEW
 * ============================================================================ */
export const ServicesListingView: React.FC<{
  theme: ThemeTokens;
  services: GarageService[];
  franchises: FranchiseSLA[];
  selectedFranchiseId: string;
  onSelectFranchise: (id: string) => void;
  onToggleService: (serviceId: string, franchiseId: string) => void;
  onEnableAllBasic: (franchiseId: string) => void;
  onOpenAddService: () => void;
  onToast: (msg: string) => void;
}> = ({
  theme,
  services,
  franchises,
  selectedFranchiseId,
  onSelectFranchise,
  onToggleService,
  onEnableAllBasic,
  onOpenAddService,
  onToast,
}) => {
  const [tier, setTier] = useState<'all' | 'basic' | 'specialized'>('all');
  const [mode, setMode] = useState<'all' | ServiceDeliveryMode>('all');
  const [category, setCategory] = useState<'all' | ServiceCategory>('all');
  const [activeOnly, setActiveOnly] = useState(false);
  const [search, setSearch] = useState('');

  const isMatrix = selectedFranchiseId === 'all';
  const currentHub = franchises.find(f => f.id === selectedFranchiseId);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return services.filter(s => {
      if (tier === 'basic' && !s.isBasicGarageService) return false;
      if (tier === 'specialized' && s.isBasicGarageService) return false;
      if (mode !== 'all' && s.deliveryMode !== mode && s.deliveryMode !== 'both') return false;
      if (category !== 'all' && s.category !== category) return false;
      if (activeOnly && !isMatrix && !s.franchiseIds.includes(selectedFranchiseId)) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q)
      );
    });
  }, [services, tier, mode, category, activeOnly, isMatrix, selectedFranchiseId, search]);

  const basicTotal = services.filter(s => s.isBasicGarageService).length;
  const specTotal = services.length - basicTotal;
  const offeredCount = isMatrix
    ? services.length
    : services.filter(s => s.franchiseIds.includes(selectedFranchiseId)).length;
  const clusterAvgCoveragePct = useMemo(() => {
    if (franchises.length === 0 || services.length === 0) return 0;
    const sum = franchises.reduce(
      (acc, f) =>
        acc + (services.filter(s => s.franchiseIds.includes(f.id)).length / services.length) * 100,
      0,
    );
    return Math.round(sum / franchises.length);
  }, [franchises, services]);
  const coverageDisplay = isMatrix
    ? `${clusterAvgCoveragePct}%`
    : `${Math.round((offeredCount / Math.max(services.length, 1)) * 100)}%`;
  const missingBasic =
    !isMatrix && currentHub
      ? services.filter(s => s.isBasicGarageService && !s.franchiseIds.includes(currentHub.id)).length
      : 0;

  const handleExport = async () => {
    const headers = isMatrix
      ? ['Code', 'Name', 'Category', 'Tier', 'Mode', 'Price', 'Duration Mins', 'Warranty Days', ...franchises.map(f => f.name)]
      : ['Code', 'Name', 'Category', 'Tier', 'Mode', 'Price', 'Duration Mins', 'Warranty Days', 'Active Hubs'];
    const ok = await shareCsvExport(
      'FIC Services Catalog',
      headers,
      filtered.map(s => {
        const base = [
          s.code,
          s.name,
          s.category,
          s.isBasicGarageService ? 'Basic' : 'Specialized',
          s.deliveryMode,
          s.standardPrice,
          s.estimatedDurationMins,
          s.warrantyDays,
        ];
        if (isMatrix) {
          return [...base, ...franchises.map(f => (s.franchiseIds.includes(f.id) ? 'Active' : 'Not Offered'))];
        }
        return [...base, s.franchiseIds.length];
      }),
    );
    onToast(ok ? `Exported ${filtered.length} services.` : 'Export cancelled.');
  };

  return (
    <View style={styles.sectionStack}>
      <View style={styles.rowBetween}>
        <View style={styles.flex1}>
          <Text style={[styles.viewHeading, { color: theme.text }]}>Services Directory</Text>
          <Text style={[styles.panelSub, { color: theme.textSubtle }]}>
            Toggle basic & specialized catalog across hubs
          </Text>
        </View>
        <View style={styles.rowCenter}>
          <TouchableOpacity
            onPress={handleExport}
            style={[styles.outlinePill, { backgroundColor: theme.surface, borderColor: theme.borderStrong }]}
          >
            <Download size={14} color={theme.brandEnd} strokeWidth={1.75} />
          </TouchableOpacity>
          <BrandGradientButton
            small
            pill
            height={34}
            label="Add"
            onPress={onOpenAddService}
            icon={<Plus size={14} color="#FFFFFF" strokeWidth={2} />}
          />
        </View>
      </View>

      <View style={styles.fourGrid}>
        <View style={[styles.miniKpi, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={[styles.miniKpiVal, { color: theme.text }]}>{services.length}</Text>
          <Text style={[styles.miniKpiLbl, { color: theme.textSubtle }]}>Catalog</Text>
        </View>
        <View style={[styles.miniKpi, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={[styles.miniKpiVal, { color: theme.brandEnd }]}>{basicTotal}</Text>
          <Text style={[styles.miniKpiLbl, { color: theme.textSubtle }]}>Basic</Text>
        </View>
        <View style={[styles.miniKpi, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={[styles.miniKpiVal, { color: '#D97706' }]}>{specTotal}</Text>
          <Text style={[styles.miniKpiLbl, { color: theme.textSubtle }]}>Specialized</Text>
        </View>
        <View style={[styles.miniKpi, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={[styles.miniKpiVal, { color: '#059669' }]}>{coverageDisplay}</Text>
          <Text style={[styles.miniKpiLbl, { color: theme.textSubtle }]}>
            {isMatrix ? 'Avg Cover' : 'Hub Cover'}
          </Text>
        </View>
      </View>

      {/* Franchise selector */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hChips}>
        <TouchableOpacity
          onPress={() => onSelectFranchise('all')}
          style={[
            styles.chip,
            {
              backgroundColor: isMatrix ? theme.brandEnd : theme.surface,
              borderColor: isMatrix ? theme.brandEnd : theme.borderStrong,
            },
          ]}
        >
          <Text style={[styles.chipText, { color: isMatrix ? '#FFFFFF' : theme.text }]}>
            All Matrix ({franchises.length})
          </Text>
        </TouchableOpacity>
        {franchises.map(f => {
          const active = selectedFranchiseId === f.id;
          const hubOffered = services.filter(s => s.franchiseIds.includes(f.id)).length;
          const hubBasic = services.filter(s => s.isBasicGarageService && s.franchiseIds.includes(f.id)).length;
          return (
            <TouchableOpacity
              key={f.id}
              onPress={() => onSelectFranchise(f.id)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? theme.brandEnd : theme.surface,
                  borderColor: active ? theme.brandEnd : theme.borderStrong,
                },
              ]}
            >
              <Text style={[styles.chipText, { color: active ? '#FFFFFF' : theme.text }]}>
                {f.name} · {hubOffered}/{services.length} (B:{hubBasic}/{basicTotal} · {f.totalBays}B/{f.doorstepVansTotal}V)
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Single hub banner */}
      {!isMatrix && currentHub ? (
        missingBasic > 0 ? (
          <View
            style={[
              styles.alertBanner,
              { backgroundColor: theme.brandSoft, borderColor: theme.brandBorder },
            ]}
          >
            <View style={styles.flex1}>
              <Text style={[styles.itemTitle, { color: theme.text, fontSize: 12.5 }]}>
                {currentHub.name} misses {missingBasic} core basic service(s)
              </Text>
              <Text style={[styles.itemMeta, { color: theme.textMuted }]}>
                Mgr: {currentHub.managerName} · {offeredCount}/{services.length} active · Target {currentHub.targetTurnaroundHrs}h TAT
              </Text>
            </View>
            <BrandGradientButton
              small
              pill
              height={32}
              label="Enable All"
              onPress={() => onEnableAllBasic(currentHub.id)}
            />
          </View>
        ) : (
          <View
            style={[
              styles.alertBanner,
              {
                backgroundColor: theme.isDark ? 'rgba(16,185,129,0.16)' : '#ECFDF5',
                borderColor: theme.isDark ? 'rgba(16,185,129,0.38)' : '#A7F3D0',
              },
            ]}
          >
            <CheckCircle2 size={16} color="#047857" strokeWidth={1.75} />
            <View style={styles.flex1}>
              <Text style={[styles.itemTitle, { color: '#047857', fontSize: 12.5 }]}>
                100% Basic Garage Coverage Active
              </Text>
              <Text style={[styles.itemMeta, { color: '#047857' }]}>
                {currentHub.name} · Mgr: {currentHub.managerName} · {offeredCount}/{services.length} active · Target {currentHub.targetTurnaroundHrs}h TAT
              </Text>
            </View>
          </View>
        )
      ) : null}

      {/* Search + Filters */}
      <View style={[styles.searchBar, { backgroundColor: theme.surface, borderColor: theme.borderStrong }]}>
        <Search size={16} color={theme.textSubtle} strokeWidth={1.75} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search service code, name or category..."
          placeholderTextColor={theme.textSubtle}
          style={[styles.searchInput, { color: theme.text }]}
        />
      </View>

      <View style={styles.segmentRow}>
        {(
          [
            ['all', 'All Tiers'],
            ['basic', 'Basic Garage'],
            ['specialized', 'Specialized'],
          ] as const
        ).map(([k, lbl]) => {
          const active = tier === k;
          return (
            <TouchableOpacity
              key={k}
              onPress={() => setTier(k)}
              style={[
                styles.segmentBtn,
                {
                  backgroundColor: active ? theme.brandEnd : theme.surface,
                  borderColor: active ? theme.brandEnd : theme.border,
                },
              ]}
            >
              <Text style={[styles.segmentText, { color: active ? '#FFFFFF' : theme.textMuted }]}>
                {lbl}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hChips}>
        <TouchableOpacity
          onPress={() => setCategory('all')}
          style={[
            styles.chip,
            {
              backgroundColor: category === 'all' ? theme.brandSoft : theme.surface,
              borderColor: category === 'all' ? theme.brand : theme.border,
            },
          ]}
        >
          <Text style={[styles.chipText, { color: category === 'all' ? theme.brandEnd : theme.textMuted }]}>
            All Categories
          </Text>
        </TouchableOpacity>
        {SERVICE_CATEGORIES.map(c => {
          const active = category === c;
          return (
            <TouchableOpacity
              key={c}
              onPress={() => setCategory(c)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? theme.brandSoft : theme.surface,
                  borderColor: active ? theme.brand : theme.border,
                },
              ]}
            >
              <Text style={[styles.chipText, { color: active ? theme.brandEnd : theme.textMuted }]}>
                {c}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <View style={styles.rowBetween}>
        <View style={styles.rowCenter}>
          {(['all', 'garage', 'doorstep'] as const).map(m => {
            const active = mode === m;
            return (
              <TouchableOpacity
                key={m}
                onPress={() => setMode(m)}
                style={[
                  styles.smallFilterBtn,
                  {
                    backgroundColor: active ? theme.brandEnd : theme.surface,
                    borderColor: active ? theme.brandEnd : theme.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 11, fontWeight: '700', color: active ? '#FFFFFF' : theme.textMuted, textTransform: 'capitalize' }}>
                  {m}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
        {!isMatrix ? (
          <View style={styles.rowCenter}>
            <Text style={[styles.itemMeta, { color: theme.textMuted }]}>Active only</Text>
            <Switch
              value={activeOnly}
              onValueChange={setActiveOnly}
              trackColor={{ true: theme.brand, false: theme.borderStrong }}
            />
          </View>
        ) : null}
      </View>

      {/* Matrix Hub Quick Drill-In */}
      {isMatrix ? (
        <View style={[styles.panel, { backgroundColor: theme.surfaceAlt, borderColor: theme.border, padding: 10, gap: 6 }]}>
          <Text style={[styles.miniKpiLbl, { color: theme.textMuted }]}>
            Tap a hub below to inspect &amp; manage individually:
          </Text>
          <View style={styles.chipsWrap}>
            {franchises.map(f => (
              <TouchableOpacity
                key={f.id}
                onPress={() => onSelectFranchise(f.id)}
                style={[styles.togglePill, { backgroundColor: theme.surface, borderColor: theme.brandBorder }]}
              >
                <Building2 size={11} color={theme.brandEnd} strokeWidth={1.75} />
                <Text style={{ fontSize: 10.5, fontWeight: '700', color: theme.brandEnd }}>
                  {f.name.replace('FIC ', '')}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      ) : null}

      {/* Services Cards */}
      {filtered.length === 0 ? (
        <View style={[styles.panel, { backgroundColor: theme.surface, borderColor: theme.border, alignItems: 'center', paddingVertical: 26 }]}>
          <Wrench size={24} color={theme.textSubtle} strokeWidth={1.75} />
          <Text style={[styles.itemMeta, { color: theme.textSubtle, textAlign: 'center' }]}>
            No garage services match the active filters.
          </Text>
        </View>
      ) : (
        <View style={styles.listGap}>
          {filtered.map(s => {
            const enabledHere = !isMatrix && s.franchiseIds.includes(selectedFranchiseId);
            return (
              <View
                key={s.id}
                style={[
                  styles.card,
                  { backgroundColor: theme.surface, borderColor: theme.border, shadowColor: theme.shadow },
                ]}
              >
                <View style={styles.rowBetween}>
                  <Text style={[styles.itemCode, { color: theme.brandEnd }]}>
                    {s.code} · {s.isBasicGarageService ? 'Basic' : 'Specialized'}
                  </Text>
                  <Text style={[styles.amountText, { color: theme.text }]}>
                    {formatINR(s.standardPrice)}
                  </Text>
                </View>
                <Text style={[styles.itemTitle, { color: theme.text }]}>{s.name}</Text>
                {s.description ? (
                  <Text style={[styles.itemMeta, { color: theme.textMuted, lineHeight: 16 }]}>
                    {s.description}
                  </Text>
                ) : null}
                <Text style={[styles.itemMeta, { color: theme.textSubtle }]}>
                  {s.category} · {formatDeliveryMode(s.deliveryMode)} · {formatDuration(s.estimatedDurationMins)} · {s.warrantyDays}d warranty
                </Text>

                {isMatrix ? (
                  <View style={styles.chipsWrap}>
                    {franchises.map(f => {
                      const has = s.franchiseIds.includes(f.id);
                      return (
                        <TouchableOpacity
                          key={f.id}
                          onPress={() => onToggleService(s.id, f.id)}
                          style={[
                            styles.togglePill,
                            {
                              backgroundColor: has
                                ? theme.isDark
                                  ? 'rgba(16,185,129,0.2)'
                                  : '#ECFDF5'
                                : theme.surfaceAlt,
                              borderColor: has ? '#6EE7B7' : theme.borderStrong,
                            },
                          ]}
                        >
                          {has ? <Check size={11} color="#059669" strokeWidth={2.5} /> : null}
                          <Text
                            style={{
                              fontSize: 10.5,
                              fontWeight: '700',
                              color: has ? '#047857' : theme.textSubtle,
                            }}
                            numberOfLines={1}
                          >
                            {f.name.replace('FIC ', '').split(' ')[0]}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                ) : (
                  <TouchableOpacity
                    onPress={() => onToggleService(s.id, selectedFranchiseId)}
                    style={[
                      styles.fullToggleBtn,
                      {
                        backgroundColor: enabledHere
                          ? theme.isDark
                            ? 'rgba(16,185,129,0.2)'
                            : '#ECFDF5'
                          : theme.surfaceAlt,
                        borderColor: enabledHere ? '#6EE7B7' : theme.borderStrong,
                      },
                    ]}
                  >
                    {enabledHere ? (
                      <CheckCircle2 size={14} color="#059669" strokeWidth={2} />
                    ) : (
                      <Plus size={14} color={theme.textMuted} strokeWidth={2} />
                    )}
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '700',
                        color: enabledHere ? '#047857' : theme.textMuted,
                      }}
                    >
                      {enabledHere ? 'Provided at Hub (Tap to Disable)' : 'Enable for This Hub'}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
};

/* ============================================================================
 * 7. SERVICE REVENUE & ROYALTY LEDGER VIEW
 * ============================================================================ */
export const ServiceRevenueView: React.FC<{
  theme: ThemeTokens;
  bookings: Booking[];
  franchises: FranchiseSLA[];
  onInspectBooking: (bookingId: string) => void;
  onToast: (msg: string) => void;
}> = ({ theme, bookings, franchises, onInspectBooking, onToast }) => {
  const [franchiseFilter, setFranchiseFilter] = useState('all');

  const scoped = useMemo(
    () =>
      franchiseFilter === 'all'
        ? bookings
        : bookings.filter(b => b.franchiseId === franchiseFilter),
    [bookings, franchiseFilter],
  );

  const royaltyRateFor = (franchiseId: string) => {
    const f = franchises.find(hub => hub.id === franchiseId);
    return (f?.royaltyRatePct ?? 15) / 100;
  };

  const settlementRows = useMemo(
    () =>
      franchises
        .filter(f => franchiseFilter === 'all' || f.id === franchiseFilter)
        .map(f => {
          const hubBookings = bookings.filter(b => b.franchiseId === f.id);
          const completedRev = hubBookings
            .filter(b => b.status === 'completed')
            .reduce((s, b) => s + b.amount + b.extraEstimateAmount, 0);
          const pendingRev = hubBookings
            .filter(b => b.status !== 'completed')
            .reduce((s, b) => s + b.amount + b.extraEstimateAmount, 0);
          const royalty = Math.round(completedRev * (f.royaltyRatePct / 100));
          const netPayable = completedRev - royalty;
          return {
            franchise: f,
            completedRev,
            pendingRev,
            royalty,
            netPayable,
          };
        }),
    [franchises, bookings, franchiseFilter],
  );

  const financials = useMemo(() => {
    const completedRev = settlementRows.reduce((s, r) => s + r.completedRev, 0);
    const pendingRev = settlementRows.reduce((s, r) => s + r.pendingRev, 0);
    const royalty = settlementRows.reduce((s, r) => s + r.royalty, 0);
    const netPayable = settlementRows.reduce((s, r) => s + r.netPayable, 0);
    return { completedRev, pendingRev, royalty, netPayable };
  }, [settlementRows]);

  const handleExport = async () => {
    const ok = await shareCsvExport(
      'FIC Franchise Settlement Summary',
      ['Franchise', 'City Zone', 'Completed Gross', 'Pending Pipeline', 'Royalty Rate %', 'Company Royalty', 'Net Payable'],
      settlementRows.map(r => [
        r.franchise.name,
        r.franchise.cityZone,
        r.completedRev,
        r.pendingRev,
        r.franchise.royaltyRatePct,
        r.royalty,
        r.netPayable,
      ]),
    );
    onToast(ok ? `Exported ${settlementRows.length} franchise settlement rows.` : 'Export cancelled.');
  };

  return (
    <View style={styles.sectionStack}>
      <View style={styles.rowBetween}>
        <View style={styles.flex1}>
          <Text style={[styles.viewHeading, { color: theme.text }]}>Revenue & Royalty Ledger</Text>
          <Text style={[styles.panelSub, { color: theme.textSubtle }]}>
            15% company royalty · 85% net franchise settlement
          </Text>
        </View>
        <TouchableOpacity
          onPress={handleExport}
          style={[styles.outlinePill, { backgroundColor: theme.surface, borderColor: theme.borderStrong }]}
        >
          <Download size={14} color={theme.brandEnd} strokeWidth={1.75} />
          <Text style={[styles.outlinePillText, { color: theme.brandEnd }]}>CSV</Text>
        </TouchableOpacity>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hChips}>
        <TouchableOpacity
          onPress={() => setFranchiseFilter('all')}
          style={[
            styles.chip,
            {
              backgroundColor: franchiseFilter === 'all' ? theme.brandEnd : theme.surface,
              borderColor: franchiseFilter === 'all' ? theme.brandEnd : theme.border,
            },
          ]}
        >
          <Text style={[styles.chipText, { color: franchiseFilter === 'all' ? '#FFFFFF' : theme.text }]}>
            All Hubs
          </Text>
        </TouchableOpacity>
        {franchises.map(f => {
          const active = franchiseFilter === f.id;
          return (
            <TouchableOpacity
              key={f.id}
              onPress={() => setFranchiseFilter(f.id)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? theme.brandEnd : theme.surface,
                  borderColor: active ? theme.brandEnd : theme.border,
                },
              ]}
            >
              <Text style={[styles.chipText, { color: active ? '#FFFFFF' : theme.text }]}>{f.name}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <View style={styles.twoCol}>
        <View style={[styles.finCard, { backgroundColor: theme.kpi.emerald.bg, borderColor: theme.kpi.emerald.border }]}>
          <Text style={[styles.miniKpiLbl, { color: theme.textMuted }]}>Completed Revenue</Text>
          <Text style={[styles.finVal, { color: '#047857' }]}>{formatINR(financials.completedRev)}</Text>
        </View>
        <View style={[styles.finCard, { backgroundColor: theme.kpi.amber.bg, borderColor: theme.kpi.amber.border }]}>
          <Text style={[styles.miniKpiLbl, { color: theme.textMuted }]}>Pending Pipeline</Text>
          <Text style={[styles.finVal, { color: '#B45309' }]}>{formatINR(financials.pendingRev)}</Text>
        </View>
      </View>
      <View style={styles.twoCol}>
        <View style={[styles.finCard, { backgroundColor: theme.kpi.blue.bg, borderColor: theme.kpi.blue.border }]}>
          <Text style={[styles.miniKpiLbl, { color: theme.textMuted }]}>Company Royalty (15%)</Text>
          <Text style={[styles.finVal, { color: theme.brandEnd }]}>{formatINR(financials.royalty)}</Text>
        </View>
        <View style={[styles.finCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={[styles.miniKpiLbl, { color: theme.textMuted }]}>Net Payable (85%)</Text>
          <Text style={[styles.finVal, { color: theme.text }]}>{formatINR(financials.netPayable)}</Text>
        </View>
      </View>

      {/* Settlement Split Bars (Completed vs Pending) */}
      <View style={[styles.panel, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <View style={styles.rowBetween}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Franchise Settlement Split</Text>
          <View style={styles.rowCenter}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#059669' }} />
            <Text style={[styles.miniKpiLbl, { color: theme.textSubtle }]}>Done</Text>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#F59E0B', marginLeft: 4 }} />
            <Text style={[styles.miniKpiLbl, { color: theme.textSubtle }]}>Pending</Text>
          </View>
        </View>
        {settlementRows.map(r => {
          const total = Math.max(r.completedRev + r.pendingRev, 1);
          const donePct = Math.round((r.completedRev / total) * 100);
          const pendPct = Math.round((r.pendingRev / total) * 100);
          return (
            <View key={r.franchise.id} style={{ gap: 5, borderTopWidth: 1, borderTopColor: theme.border, paddingTop: 9 }}>
              <View style={styles.rowBetween}>
                <Text style={[styles.itemTitle, { color: theme.text, fontSize: 12.5, flex: 1 }]} numberOfLines={1}>
                  {r.franchise.name}
                </Text>
                <Text style={[styles.miniKpiLbl, { color: theme.brandEnd, fontWeight: '800' }]}>
                  Royalty {r.franchise.royaltyRatePct}%
                </Text>
              </View>
              <View style={[styles.progressTrack, { backgroundColor: theme.surfaceAlt, flexDirection: 'row' }]}>
                <View style={{ width: `${donePct}%`, height: '100%', backgroundColor: '#059669' }} />
                <View style={{ width: `${pendPct}%`, height: '100%', backgroundColor: '#F59E0B' }} />
              </View>
              <View style={styles.fourGrid}>
                <View style={styles.statCell}>
                  <Text style={[styles.statVal, { color: '#047857', fontSize: 11 }]}>{formatINR(r.completedRev)}</Text>
                  <Text style={[styles.statLbl, { color: theme.textSubtle }]}>Completed</Text>
                </View>
                <View style={styles.statCell}>
                  <Text style={[styles.statVal, { color: '#B45309', fontSize: 11 }]}>{formatINR(r.pendingRev)}</Text>
                  <Text style={[styles.statLbl, { color: theme.textSubtle }]}>Pending</Text>
                </View>
                <View style={styles.statCell}>
                  <Text style={[styles.statVal, { color: theme.brandEnd, fontSize: 11 }]}>{formatINR(r.royalty)}</Text>
                  <Text style={[styles.statLbl, { color: theme.textSubtle }]}>Royalty</Text>
                </View>
                <View style={styles.statCell}>
                  <Text style={[styles.statVal, { color: theme.text, fontSize: 11 }]}>{formatINR(r.netPayable)}</Text>
                  <Text style={[styles.statLbl, { color: theme.textSubtle }]}>Net Payable</Text>
                </View>
              </View>
            </View>
          );
        })}
      </View>

      {/* Booking Financial Ledger */}
      <View style={[styles.panel, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>
          Booking Ledger ({scoped.length})
        </Text>
        {scoped.map(b => {
          const gross = b.amount + b.extraEstimateAmount;
          const settled = b.status === 'completed';
          const rate = royaltyRateFor(b.franchiseId);
          const roy = Math.round(gross * rate);
          return (
            <TouchableOpacity
              key={b.id}
              onPress={() => onInspectBooking(b.id)}
              style={[styles.ledgerRow, { borderTopColor: theme.border }]}
            >
              <View style={styles.flex1}>
                <Text style={[styles.itemCode, { color: theme.brandEnd }]} numberOfLines={1}>
                  {b.code} <Text style={{ color: theme.text, fontWeight: '600' }}>· {b.customerName}</Text>
                </Text>
                <Text style={[styles.itemMeta, { color: theme.textMuted }]} numberOfLines={1}>
                  {b.franchiseName} · {settled ? 'Settled' : 'Pending'}
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={[styles.amountText, { color: theme.text }]}>{formatINR(gross)}</Text>
                <Text style={[styles.itemMeta, { color: settled ? '#047857' : '#B45309', fontSize: 10.5, fontWeight: '700' }]}>
                  {settled ? `Royalty ${formatINR(roy)}` : 'Pending'}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

/* ============================================================================
 * 8. TECHNICIAN SCORECARD VIEW
 * ============================================================================ */
export const TechnicianScorecardView: React.FC<{
  theme: ThemeTokens;
  technicians: Technician[];
  franchises: FranchiseSLA[];
  onEscalate: (draft: EscalationDraft) => void;
}> = ({ theme, technicians, franchises, onEscalate }) => {
  const [search, setSearch] = useState('');
  const [franchiseFilter, setFranchiseFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'qc' | 'completed' | 'tat' | 'rework'>('qc');

  const summary = useMemo(() => {
    const avgQc =
      technicians.reduce((s, t) => s + t.firstTimeQcPassPct, 0) / Math.max(technicians.length, 1);
    const avgTat =
      technicians.reduce((s, t) => s + t.avgTurnaroundHrs, 0) / Math.max(technicians.length, 1);
    const totalRework = technicians.reduce((s, t) => s + t.reworkCountMonth, 0);
    return {
      activeCount: technicians.length,
      avgQc: avgQc.toFixed(1),
      avgTat: avgTat.toFixed(1),
      totalRework,
    };
  }, [technicians]);

  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = technicians.filter(t => {
      if (franchiseFilter !== 'all' && t.franchiseId !== franchiseFilter) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.employeeCode.toLowerCase().includes(q) ||
        t.specialization.toLowerCase().includes(q)
      );
    });
    return [...filtered].sort((a, b) => {
      if (sortBy === 'qc') return b.firstTimeQcPassPct - a.firstTimeQcPassPct;
      if (sortBy === 'completed') return b.jobsCompletedMonth - a.jobsCompletedMonth;
      if (sortBy === 'tat') return a.avgTurnaroundHrs - b.avgTurnaroundHrs;
      return b.reworkCountMonth - a.reworkCountMonth;
    });
  }, [technicians, search, franchiseFilter, sortBy]);

  return (
    <View style={styles.sectionStack}>
      <View>
        <Text style={[styles.viewHeading, { color: theme.text }]}>Technician Scorecard</Text>
        <Text style={[styles.panelSub, { color: theme.textSubtle }]}>
          First-time QC pass rate, TAT & rework escalations
        </Text>
      </View>

      <View style={styles.fourGrid}>
        <View style={[styles.miniKpi, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={[styles.miniKpiVal, { color: theme.text }]}>{summary.activeCount}</Text>
          <Text style={[styles.miniKpiLbl, { color: theme.textSubtle }]}>Active Techs</Text>
        </View>
        <View style={[styles.miniKpi, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={[styles.miniKpiVal, { color: theme.brandEnd }]}>{summary.avgQc}%</Text>
          <Text style={[styles.miniKpiLbl, { color: theme.textSubtle }]}>Avg QC Pass</Text>
        </View>
        <View style={[styles.miniKpi, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={[styles.miniKpiVal, { color: '#059669' }]}>{summary.avgTat}h</Text>
          <Text style={[styles.miniKpiLbl, { color: theme.textSubtle }]}>Mean TAT</Text>
        </View>
        <View style={[styles.miniKpi, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={[styles.miniKpiVal, { color: '#D97706' }]}>{summary.totalRework}</Text>
          <Text style={[styles.miniKpiLbl, { color: theme.textSubtle }]}>Mo Reworks</Text>
        </View>
      </View>

      <View style={[styles.searchBar, { backgroundColor: theme.surface, borderColor: theme.borderStrong }]}>
        <Search size={16} color={theme.textSubtle} strokeWidth={1.75} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search tech name, code, specialization..."
          placeholderTextColor={theme.textSubtle}
          style={[styles.searchInput, { color: theme.text }]}
        />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hChips}>
        <TouchableOpacity
          onPress={() => setFranchiseFilter('all')}
          style={[
            styles.chip,
            {
              backgroundColor: franchiseFilter === 'all' ? theme.brandEnd : theme.surface,
              borderColor: franchiseFilter === 'all' ? theme.brandEnd : theme.border,
            },
          ]}
        >
          <Text style={[styles.chipText, { color: franchiseFilter === 'all' ? '#FFFFFF' : theme.text }]}>
            All Hubs
          </Text>
        </TouchableOpacity>
        {franchises.map(f => {
          const active = franchiseFilter === f.id;
          return (
            <TouchableOpacity
              key={f.id}
              onPress={() => setFranchiseFilter(f.id)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? theme.brandEnd : theme.surface,
                  borderColor: active ? theme.brandEnd : theme.border,
                },
              ]}
            >
              <Text style={[styles.chipText, { color: active ? '#FFFFFF' : theme.text }]}>{f.name}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hChips}>
        {(
          [
            ['qc', 'QC Pass %'],
            ['completed', 'Most Completed'],
            ['tat', 'Fastest TAT'],
            ['rework', 'Highest Rework'],
          ] as const
        ).map(([k, lbl]) => {
          const active = sortBy === k;
          return (
            <TouchableOpacity
              key={k}
              onPress={() => setSortBy(k)}
              style={[
                styles.smallFilterBtn,
                {
                  backgroundColor: active ? theme.brandSoft : theme.surface,
                  borderColor: active ? theme.brand : theme.border,
                },
              ]}
            >
              <Text style={{ fontSize: 11, fontWeight: '700', color: active ? theme.brandEnd : theme.textMuted }}>
                {lbl}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <View style={styles.listGap}>
        {list.map(t => {
          const flagged = t.firstTimeQcPassPct < 85 || t.reworkCountMonth >= 5;
          const barColor =
            t.firstTimeQcPassPct >= 92 ? '#059669' : t.firstTimeQcPassPct >= 85 ? '#D97706' : '#E11D48';
          return (
            <View
              key={t.id}
              style={[
                styles.card,
                {
                  backgroundColor: theme.surface,
                  borderColor: flagged ? '#FDA4AF' : theme.border,
                  shadowColor: theme.shadow,
                },
              ]}
            >
              <View style={styles.rowBetween}>
                <View style={styles.flex1}>
                  <Text style={[styles.itemTitle, { color: theme.text }]}>
                    {t.name} <Text style={{ color: theme.textSubtle, fontSize: 11.5 }}>({t.employeeCode})</Text>
                  </Text>
                  <Text style={[styles.itemMeta, { color: theme.textSubtle }]}>
                    {t.franchiseName} · {t.specialization}
                  </Text>
                  <Text
                    style={{
                      fontSize: 10.5,
                      fontWeight: '700',
                      marginTop: 2,
                      color:
                        t.status === 'On Duty'
                          ? '#059669'
                          : t.status === 'In Bay'
                          ? theme.brandEnd
                          : t.status === 'Doorstep Route'
                          ? '#D97706'
                          : theme.textSubtle,
                    }}
                  >
                    Status: {t.status}
                  </Text>
                </View>
                <View style={[styles.ratingPill, { backgroundColor: '#FFFBEB', borderColor: '#FDE68A' }]}>
                  <Star size={11} color="#D97706" fill="#F59E0B" strokeWidth={1.75} />
                  <Text style={{ fontSize: 11, fontWeight: '800', color: '#B45309' }}>
                    {t.customerRating.toFixed(1)}
                  </Text>
                </View>
              </View>

              <View style={{ gap: 4 }}>
                <View style={styles.rowBetween}>
                  <Text style={[styles.itemMeta, { color: theme.textMuted }]}>First-Time QC Pass</Text>
                  <Text style={{ fontSize: 12.5, fontWeight: '800', color: barColor }}>
                    {t.firstTimeQcPassPct}%
                  </Text>
                </View>
                <View style={[styles.progressTrack, { backgroundColor: theme.surfaceAlt }]}>
                  <View
                    style={[
                      styles.progressFill,
                      { width: `${Math.min(100, t.firstTimeQcPassPct)}%`, backgroundColor: barColor },
                    ]}
                  />
                </View>
              </View>

              <View style={[styles.statsGrid, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}>
                <View style={styles.statCell}>
                  <Text style={[styles.statVal, { color: theme.text }]}>
                    {t.jobsCompletedMonth} / {t.activeJobs}
                  </Text>
                  <Text style={[styles.statLbl, { color: theme.textSubtle }]}>Mo / Live</Text>
                </View>
                <View style={styles.statCell}>
                  <Text style={[styles.statVal, { color: theme.text }]}>{t.avgTurnaroundHrs}h</Text>
                  <Text style={[styles.statLbl, { color: theme.textSubtle }]}>Avg TAT</Text>
                </View>
                <View style={styles.statCell}>
                  <Text style={[styles.statVal, { color: flagged ? '#E11D48' : theme.text }]}>
                    {t.reworkCountMonth} / {t.slaBreachesMonth}
                  </Text>
                  <Text style={[styles.statLbl, { color: theme.textSubtle }]}>Rework / SLA</Text>
                </View>
              </View>

              <View style={styles.cardActionsRow}>
                <TouchableOpacity
                  onPress={() => dialPhone(t.phone)}
                  style={[styles.miniAction, { backgroundColor: theme.brandSoft, borderColor: theme.brandBorder }]}
                >
                  <Phone size={12} color={theme.brandEnd} strokeWidth={1.75} />
                  <Text style={[styles.miniActionText, { color: theme.brandEnd }]}>Call Tech</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() =>
                    onEscalate({
                      targetType: 'technician',
                      targetName: `${t.name} (${t.employeeCode})`,
                      franchiseName: t.franchiseName,
                    })
                  }
                  style={[
                    styles.miniAction,
                    {
                      flex: 1,
                      justifyContent: 'center',
                      backgroundColor: flagged ? '#DC2626' : '#FFF1F2',
                      borderColor: flagged ? '#DC2626' : '#FECDD3',
                    },
                  ]}
                >
                  <ShieldAlert size={12} color={flagged ? '#FFFFFF' : '#BE123C'} strokeWidth={1.75} />
                  <Text style={[styles.miniActionText, { color: flagged ? '#FFFFFF' : '#BE123C' }]}>
                    Escalate Tech to Admin
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
};

/* ============================================================================
 * 9. PROCUREMENT STORE VIEW
 * ============================================================================ */
export const ProcurementStoreView: React.FC<{
  theme: ThemeTokens;
  products: StoreProduct[];
  orders: StoreOrder[];
  onOpenProductForm: (product: StoreProduct | 'new') => void;
  onViewProduct: (product: StoreProduct) => void;
  onAdjustStock: (productId: string, delta: number) => void;
  onDispatchOrder: (orderId: string, courierRef: string) => void;
  onToast: (msg: string) => void;
}> = ({
  theme,
  products,
  orders,
  onOpenProductForm,
  onViewProduct,
  onAdjustStock,
  onDispatchOrder,
  onToast,
}) => {
  const [subTab, setSubTab] = useState<'catalog' | 'orders'>('catalog');
  const [category, setCategory] = useState<'all' | StoreCategory>('all');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [layout, setLayout] = useState<'grid' | 'list'>('grid');
  const [search, setSearch] = useState('');
  const [courierInputs, setCourierInputs] = useState<Record<string, string>>({});

  const lowStockCount = products.filter(p => p.stockQty <= p.reorderLevel).length;
  const pendingOrdersCount = orders.filter(o => o.paymentStatus === 'pending_verification').length;
  const verifiedProcRevenue = orders
    .filter(o => o.paymentStatus === 'verified')
    .reduce((s, o) => s + o.totalAmount, 0);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter(p => {
      if (category !== 'all' && p.category !== category) return false;
      if (lowStockOnly && p.stockQty > p.reorderLevel) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q)
      );
    });
  }, [products, category, lowStockOnly, search]);

  const handleExportOrders = async () => {
    const ok = await shareCsvExport(
      'FIC Procurement Orders',
      ['Order #', 'Franchise', 'Placed By', 'Date', 'UTR Ref', 'Total', 'Payment', 'Fulfillment'],
      orders.map(o => [
        o.orderNumber,
        o.franchiseName,
        o.placedBy,
        o.placedAt,
        o.utrReference,
        o.totalAmount,
        o.paymentStatus,
        o.fulfillmentStatus,
      ]),
    );
    onToast(ok ? `Exported ${orders.length} store orders.` : 'Export cancelled.');
  };

  return (
    <View style={styles.sectionStack}>
      <View style={styles.rowBetween}>
        <View style={styles.flex1}>
          <Text style={[styles.viewHeading, { color: theme.text }]}>Procurement Store</Text>
          <Text style={[styles.panelSub, { color: theme.textSubtle }]}>
            B2B equipment inventory & franchise order dispatch
          </Text>
        </View>
        {subTab === 'catalog' ? (
          <BrandGradientButton
            small
            pill
            height={34}
            label="Add Product"
            onPress={() => onOpenProductForm('new')}
            icon={<Plus size={14} color="#FFFFFF" strokeWidth={2} />}
          />
        ) : (
          <TouchableOpacity
            onPress={handleExportOrders}
            style={[styles.outlinePill, { backgroundColor: theme.surface, borderColor: theme.borderStrong }]}
          >
            <Download size={14} color={theme.brandEnd} strokeWidth={1.75} />
            <Text style={[styles.outlinePillText, { color: theme.brandEnd }]}>CSV</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* 4 Store KPIs */}
      <View style={styles.fourGrid}>
        <View style={[styles.miniKpi, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={[styles.miniKpiVal, { color: theme.text }]}>{products.length}</Text>
          <Text style={[styles.miniKpiLbl, { color: theme.textSubtle }]}>SKUs</Text>
        </View>
        <TouchableOpacity
          onPress={() => {
            setSubTab('catalog');
            setLowStockOnly(v => !v);
          }}
          style={[
            styles.miniKpi,
            {
              backgroundColor: lowStockOnly ? '#FFF1F2' : theme.surface,
              borderColor: lowStockCount > 0 ? '#FDA4AF' : theme.border,
            },
          ]}
        >
          <Text style={[styles.miniKpiVal, { color: '#E11D48' }]}>{lowStockCount}</Text>
          <Text style={[styles.miniKpiLbl, { color: '#BE123C' }]}>Low Stock</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setSubTab('orders')}
          style={[styles.miniKpi, { backgroundColor: theme.surface, borderColor: theme.border }]}
        >
          <Text style={[styles.miniKpiVal, { color: '#D97706' }]}>{pendingOrdersCount}</Text>
          <Text style={[styles.miniKpiLbl, { color: theme.textSubtle }]}>Pending</Text>
        </TouchableOpacity>
        <View style={[styles.miniKpi, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={[styles.miniKpiVal, { color: theme.brandEnd, fontSize: 12.5 }]} numberOfLines={1} adjustsFontSizeToFit>
            {formatINR(verifiedProcRevenue)}
          </Text>
          <Text style={[styles.miniKpiLbl, { color: theme.textSubtle }]}>Verified Rev</Text>
        </View>
      </View>

      {/* Sub-tabs */}
      <View style={styles.segmentRow}>
        {[
          ['catalog', `Product Catalog (${products.length})`],
          ['orders', `Franchise Orders (${pendingOrdersCount} pending)`],
        ].map(([k, lbl]) => {
          const active = subTab === k;
          return (
            <TouchableOpacity
              key={k}
              onPress={() => setSubTab(k as 'catalog' | 'orders')}
              style={[
                styles.segmentBtn,
                {
                  backgroundColor: active ? theme.brandEnd : theme.surface,
                  borderColor: active ? theme.brandEnd : theme.border,
                },
              ]}
            >
              <Text style={[styles.segmentText, { color: active ? '#FFFFFF' : theme.textMuted }]}>
                {lbl}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {subTab === 'catalog' ? (
        <>
          <View style={styles.rowCenter}>
            <View style={[styles.searchBar, { flex: 1, backgroundColor: theme.surface, borderColor: theme.borderStrong }]}>
              <Search size={15} color={theme.textSubtle} strokeWidth={1.75} />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search SKU, name, brand..."
                placeholderTextColor={theme.textSubtle}
                style={[styles.searchInput, { color: theme.text }]}
              />
            </View>
            <TouchableOpacity
              onPress={() => setLayout(l => (l === 'grid' ? 'list' : 'grid'))}
              style={[styles.iconToggle, { backgroundColor: theme.surface, borderColor: theme.borderStrong, height: 42, width: 42 }]}
            >
              {layout === 'grid' ? (
                <List size={16} color={theme.brandEnd} strokeWidth={1.75} />
              ) : (
                <Grid3X3 size={16} color={theme.brandEnd} strokeWidth={1.75} />
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.rowBetween}>
            <TouchableOpacity
              onPress={() => setLowStockOnly(v => !v)}
              style={[
                styles.togglePill,
                {
                  backgroundColor: lowStockOnly ? '#FFF1F2' : theme.surface,
                  borderColor: lowStockOnly ? '#FDA4AF' : theme.borderStrong,
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                },
              ]}
            >
              <View
                style={{
                  width: 14,
                  height: 14,
                  borderRadius: 4,
                  borderWidth: 1.5,
                  borderColor: lowStockOnly ? '#E11D48' : theme.borderStrong,
                  backgroundColor: lowStockOnly ? '#E11D48' : 'transparent',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {lowStockOnly ? <Check size={10} color="#FFFFFF" strokeWidth={2.5} /> : null}
              </View>
              <Text style={{ fontSize: 11.5, fontWeight: '700', color: lowStockOnly ? '#BE123C' : theme.textMuted }}>
                Low stock only ({lowStockCount})
              </Text>
            </TouchableOpacity>
            <Text style={[styles.itemMeta, { color: theme.textSubtle }]}>
              {filteredProducts.length} SKUs shown
            </Text>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hChips}>
            <TouchableOpacity
              onPress={() => setCategory('all')}
              style={[
                styles.chip,
                {
                  backgroundColor: category === 'all' ? theme.brandEnd : theme.surface,
                  borderColor: category === 'all' ? theme.brandEnd : theme.border,
                },
              ]}
            >
              <Text style={[styles.chipText, { color: category === 'all' ? '#FFFFFF' : theme.text }]}>
                All
              </Text>
            </TouchableOpacity>
            {STORE_CATEGORIES.map(c => {
              const active = category === c;
              return (
                <TouchableOpacity
                  key={c}
                  onPress={() => setCategory(c)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? theme.brandEnd : theme.surface,
                      borderColor: active ? theme.brandEnd : theme.border,
                    },
                  ]}
                >
                  <Text style={[styles.chipText, { color: active ? '#FFFFFF' : theme.text }]}>{c}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <View style={layout === 'grid' ? styles.productGrid : styles.listGap}>
            {filteredProducts.map((p, idx) => {
              const isLow = p.stockQty <= p.reorderLevel;
              return (
                <View
                  key={p.id}
                  style={[
                    layout === 'grid' ? styles.productGridCard : styles.card,
                    {
                      backgroundColor: theme.surface,
                      borderColor: isLow ? '#FDA4AF' : theme.border,
                      overflow: 'hidden',
                      padding: 0,
                    },
                  ]}
                >
                  <TouchableOpacity activeOpacity={0.85} onPress={() => onViewProduct(p)}>
                    <EquipmentVisual product={p} theme={theme} height={layout === 'grid' ? 88 : 96} />
                  </TouchableOpacity>
                  <View style={{ padding: 10, gap: 4 }}>
                    <View style={styles.rowBetween}>
                      <Text style={[styles.itemMeta, { color: theme.brandEnd, fontWeight: '700' }]}>
                        #{String(idx + 1).padStart(2, '0')} · {p.sku}
                      </Text>
                      {isLow ? (
                        <Text style={{ fontSize: 9.5, fontWeight: '800', color: '#E11D48' }}>LOW</Text>
                      ) : null}
                    </View>
                    <Text style={[styles.itemTitle, { color: theme.text, fontSize: 12.5 }]} numberOfLines={2}>
                      {p.name}
                    </Text>
                    <Text style={[styles.amountText, { color: theme.text, fontSize: 12.5 }]}>
                      {formatINR(p.unitPrice)} <Text style={{ fontSize: 10, color: theme.textSubtle }}>+{p.gstPct}% GST</Text>
                    </Text>

                    {/* Inline Stock Adjuster */}
                    <View style={[styles.stockBar, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}>
                      <TouchableOpacity onPress={() => onAdjustStock(p.id, -1)} style={styles.stockBtn}>
                        <Minus size={12} color={theme.text} strokeWidth={2.2} />
                      </TouchableOpacity>
                      <Text style={{ fontSize: 11.5, fontWeight: '800', color: isLow ? '#E11D48' : '#059669' }}>
                        {p.stockQty} {p.unit}
                      </Text>
                      <TouchableOpacity onPress={() => onAdjustStock(p.id, 1)} style={styles.stockBtn}>
                        <Plus size={12} color={theme.text} strokeWidth={2.2} />
                      </TouchableOpacity>
                    </View>

                    <View style={styles.twoCol}>
                      <TouchableOpacity
                        onPress={() => onViewProduct(p)}
                        style={[styles.cardBtn, { borderColor: theme.borderStrong }]}
                      >
                        <Eye size={12} color={theme.textMuted} strokeWidth={1.75} />
                        <Text style={[styles.cardBtnText, { color: theme.text }]}>Details</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => onOpenProductForm(p)}
                        style={[styles.cardBtn, { borderColor: theme.brandBorder, backgroundColor: theme.brandSoft }]}
                      >
                        <Edit3 size={12} color={theme.brandEnd} strokeWidth={1.75} />
                        <Text style={[styles.cardBtnText, { color: theme.brandEnd }]}>Edit</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        </>
      ) : (
        <View style={styles.listGap}>
          {orders.map(o => {
            const awaiting = o.paymentStatus === 'pending_verification';
            return (
              <View
                key={o.id}
                style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}
              >
                <View style={styles.rowBetween}>
                  <Text style={[styles.itemCode, { color: theme.brandEnd }]}>{o.orderNumber}</Text>
                  <View
                    style={[
                      styles.statusTag,
                      { backgroundColor: awaiting ? '#FFFBEB' : '#ECFDF5' },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusTagText,
                        { color: awaiting ? '#B45309' : '#047857' },
                      ]}
                    >
                      {awaiting ? 'Pending UTR Verify' : o.fulfillmentStatus.toUpperCase()}
                    </Text>
                  </View>
                </View>
                <Text style={[styles.itemTitle, { color: theme.text }]}>{o.franchiseName}</Text>
                <Text style={[styles.itemMeta, { color: theme.textSubtle }]}>
                  By {o.placedBy} · {o.placedAt} · UTR: {o.utrReference || '—'}
                </Text>

                <View style={[styles.noteBox, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}>
                  {o.items.map((it, i) => (
                    <View key={i} style={styles.rowBetween}>
                      <Text style={[styles.itemMeta, { color: theme.text, flex: 1 }]} numberOfLines={1}>
                        {it.qty}x <Text style={{ color: theme.brandEnd, fontWeight: '700' }}>{it.sku}</Text> · {it.name}
                      </Text>
                      <Text style={[styles.itemMeta, { color: theme.textMuted, fontWeight: '700' }]}>
                        {formatINR(it.qty * it.unitPrice)}
                      </Text>
                    </View>
                  ))}
                  <View style={[styles.rowBetween, { borderTopWidth: 1, borderTopColor: theme.border, paddingTop: 5, marginTop: 4 }]}>
                    <Text style={[styles.itemMeta, { color: theme.textSubtle }]}>
                      Base {formatINR(o.subtotal)} + GST {formatINR(o.gstAmount)}
                    </Text>
                  </View>
                  <View style={styles.rowBetween}>
                    <Text style={[styles.itemTitle, { color: theme.text, fontSize: 12.5 }]}>Total (incl GST)</Text>
                    <Text style={[styles.amountText, { color: theme.brandEnd }]}>{formatINR(o.totalAmount)}</Text>
                  </View>
                </View>

                {awaiting ? (
                  <View style={{ gap: 8 }}>
                    <TextInput
                      value={courierInputs[o.id] || ''}
                      onChangeText={val => setCourierInputs(prev => ({ ...prev, [o.id]: val }))}
                      placeholder="Courier / AWB Tracking Reference"
                      placeholderTextColor={theme.textSubtle}
                      style={[
                        styles.textInput,
                        { backgroundColor: theme.inputBg, borderColor: theme.borderStrong, color: theme.text },
                      ]}
                    />
                    <BrandGradientButton
                      small
                      height={38}
                      label="Verify Payment & Dispatch"
                      onPress={() => {
                        onDispatchOrder(o.id, (courierInputs[o.id] || '').trim() || `FIC-AWB-${Math.floor(10000 + Math.random() * 89999)}`);
                      }}
                      icon={<Truck size={14} color="#FFFFFF" strokeWidth={1.75} />}
                    />
                  </View>
                ) : (
                  <Text style={[styles.itemMeta, { color: '#059669', fontWeight: '700' }]}>
                    Dispatched · Ref: {o.courierRef || 'Assigned'}
                  </Text>
                )}
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
};

/* ============================================================================
 * 10. DAILY REPORTS & ADMIN ESCALATIONS VIEW
 * ============================================================================ */
export const DailyReportsView: React.FC<{
  theme: ThemeTokens;
  dailyReports: DailyReport[];
  escalations: EscalationReport[];
  liveMetrics: {
    completedCount: number;
    pendingActiveCount: number;
    overdueCount: number;
    qcPendingCount: number;
    qcApprovedCount: number;
    qcReworkCount: number;
    completedRevenue: number;
    pendingRevenue: number;
  };
  onSubmitDailyReport: (payload: {
    shift: 'Morning & Day Shift' | 'Full Day Operations';
    handoverNotes: string;
    keyBlockers: string;
    checklistVerified: boolean;
  }) => void;
  onOpenEscalation: () => void;
  onToast: (msg: string) => void;
}> = ({
  theme,
  dailyReports,
  escalations,
  liveMetrics,
  onSubmitDailyReport,
  onOpenEscalation,
  onToast,
}) => {
  const [shift, setShift] = useState<'Morning & Day Shift' | 'Full Day Operations'>(
    'Full Day Operations',
  );
  const [handoverNotes, setHandoverNotes] = useState('');
  const [keyBlockers, setKeyBlockers] = useState('');
  const [checklistVerified, setChecklistVerified] = useState(true);
  const [archiveTab, setArchiveTab] = useState<'reports' | 'escalations'>('reports');

  const handleCopyBrief = () => {
    const brief = [
      `FIC CCCP Daily Operations Brief (${getTodayDateShort()})`,
      `Shift: ${shift}`,
      `Completed: ${liveMetrics.completedCount} | Active: ${liveMetrics.pendingActiveCount} | Overdue: ${liveMetrics.overdueCount}`,
      `QC Approved: ${liveMetrics.qcApprovedCount} | Rework: ${liveMetrics.qcReworkCount}`,
      `Revenue Done: ${formatINR(liveMetrics.completedRevenue)} | Pending: ${formatINR(liveMetrics.pendingRevenue)}`,
      handoverNotes ? `Notes: ${handoverNotes}` : '',
      keyBlockers ? `Blockers: ${keyBlockers}` : '',
    ]
      .filter(Boolean)
      .join('\n');
    copyText(brief);
    onToast('Shift handover brief copied.');
  };

  return (
    <View style={styles.sectionStack}>
      <View style={styles.rowBetween}>
        <View style={styles.flex1}>
          <Text style={[styles.viewHeading, { color: theme.text }]}>Daily Reports & Escalations</Text>
          <Text style={[styles.panelSub, { color: theme.textSubtle }]}>
            Transmit EOD handover briefs to Main Admin
          </Text>
        </View>
        <TouchableOpacity
          onPress={onOpenEscalation}
          style={[styles.miniAction, { backgroundColor: '#FFF1F2', borderColor: '#FECDD3', height: 34 }]}
        >
          <ShieldAlert size={13} color="#BE123C" strokeWidth={1.75} />
          <Text style={[styles.miniActionText, { color: '#BE123C' }]}>Escalate</Text>
        </TouchableOpacity>
      </View>

      {/* End-of-Day Handover Form */}
      <View style={[styles.panel, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <View style={styles.rowBetween}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>End-of-Day Handover Form</Text>
          <TouchableOpacity onPress={handleCopyBrief} style={styles.linkRow}>
            <Copy size={13} color={theme.brandEnd} strokeWidth={1.75} />
            <Text style={[styles.linkText, { color: theme.brandEnd }]}>Copy Brief</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.twoCol}>
          <View style={[styles.finCard, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}>
            <Text style={[styles.miniKpiLbl, { color: theme.textSubtle }]}>Completed / Active</Text>
            <Text style={[styles.finVal, { color: '#059669' }]}>
              {liveMetrics.completedCount} / {liveMetrics.pendingActiveCount}
            </Text>
          </View>
          <View style={[styles.finCard, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}>
            <Text style={[styles.miniKpiLbl, { color: theme.textSubtle }]}>Overdue / QC Queue</Text>
            <Text style={[styles.finVal, { color: '#E11D48' }]}>
              {liveMetrics.overdueCount} / {liveMetrics.qcPendingCount}
            </Text>
          </View>
        </View>
        <View style={styles.twoCol}>
          <View style={[styles.finCard, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}>
            <Text style={[styles.miniKpiLbl, { color: theme.textSubtle }]}>Completed Rev</Text>
            <Text style={[styles.finVal, { color: theme.brandEnd, fontSize: 14 }]}>
              {formatINR(liveMetrics.completedRevenue)}
            </Text>
          </View>
          <View style={[styles.finCard, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}>
            <Text style={[styles.miniKpiLbl, { color: theme.textSubtle }]}>Pending Rev</Text>
            <Text style={[styles.finVal, { color: '#D97706', fontSize: 14 }]}>
              {formatINR(liveMetrics.pendingRevenue)}
            </Text>
          </View>
        </View>

        <View style={styles.twoCol}>
          {(['Full Day Operations', 'Morning & Day Shift'] as const).map(opt => {
            const active = shift === opt;
            return (
              <TouchableOpacity
                key={opt}
                onPress={() => setShift(opt)}
                style={[
                  styles.segmentBtn,
                  {
                    backgroundColor: active ? theme.brandEnd : theme.surfaceAlt,
                    borderColor: active ? theme.brandEnd : theme.borderStrong,
                  },
                ]}
              >
                <Text style={[styles.segmentText, { color: active ? '#FFFFFF' : theme.text }]}>
                  {opt}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <TextInput
          value={handoverNotes}
          onChangeText={setHandoverNotes}
          multiline
          placeholder="Shift handover notes, SLA highlights & carry-over jobs..."
          placeholderTextColor={theme.textSubtle}
          style={[
            styles.multilineInput,
            { backgroundColor: theme.inputBg, borderColor: theme.borderStrong, color: theme.text },
          ]}
        />
        <TextInput
          value={keyBlockers}
          onChangeText={setKeyBlockers}
          placeholder="Key blockers, parts shortages, or admin actions required..."
          placeholderTextColor={theme.textSubtle}
          style={[
            styles.textInput,
            { backgroundColor: theme.inputBg, borderColor: theme.borderStrong, color: theme.text },
          ]}
        />
        <View style={styles.rowBetween}>
          <Text style={[styles.itemMeta, { color: theme.textMuted, flex: 1 }]}>
            All overdue jobs logged, QC queue &amp; B2B UTR verifications reviewed
          </Text>
          <Switch
            value={checklistVerified}
            onValueChange={setChecklistVerified}
            trackColor={{ true: theme.brand, false: theme.borderStrong }}
          />
        </View>
        <BrandGradientButton
          label="Submit Daily Report to Main Admin"
          disabled={!handoverNotes.trim()}
          onPress={() => {
            onSubmitDailyReport({
              shift,
              handoverNotes: handoverNotes.trim(),
              keyBlockers: keyBlockers.trim(),
              checklistVerified,
            });
            setHandoverNotes('');
            setKeyBlockers('');
          }}
          icon={<Send size={15} color="#FFFFFF" strokeWidth={1.75} />}
        />
      </View>

      {/* Archive */}
      <View style={styles.segmentRow}>
        {[
          ['reports', `Daily Reports (${dailyReports.length})`],
          ['escalations', `Escalations (${escalations.length})`],
        ].map(([k, lbl]) => {
          const active = archiveTab === k;
          return (
            <TouchableOpacity
              key={k}
              onPress={() => setArchiveTab(k as 'reports' | 'escalations')}
              style={[
                styles.segmentBtn,
                {
                  backgroundColor: active ? theme.brandEnd : theme.surface,
                  borderColor: active ? theme.brandEnd : theme.border,
                },
              ]}
            >
              <Text style={[styles.segmentText, { color: active ? '#FFFFFF' : theme.textMuted }]}>
                {lbl}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {archiveTab === 'reports' ? (
        <View style={styles.listGap}>
          {dailyReports.map(r => (
            <View
              key={r.id}
              style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}
            >
              <View style={styles.rowBetween}>
                <Text style={[styles.itemCode, { color: theme.brandEnd }]}>
                  {r.reportDate} · {r.shift}
                </Text>
                <Text style={[styles.itemMeta, { color: theme.textSubtle }]}>{r.submittedAt}</Text>
              </View>
              <Text style={[styles.itemMeta, { color: theme.textSubtle }]}>
                Submitted by {r.submittedBy}
              </Text>
              <Text style={[styles.itemMeta, { color: theme.textMuted }]}>
                Done {r.completedJobs} · Pending {r.pendingJobs} · Overdue {r.overdueJobs} · Rev {formatINR(r.completedRevenue)}
              </Text>
              <Text style={[styles.noteText, { color: theme.text }]}>{r.handoverNotes}</Text>
              {r.keyBlockers ? (
                <Text style={[styles.itemMeta, { color: '#B45309' }]}>Blockers: {r.keyBlockers}</Text>
              ) : null}
            </View>
          ))}
        </View>
      ) : (
        <View style={styles.listGap}>
          {escalations.map(e => (
            <View
              key={e.id}
              style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}
            >
              <View style={styles.rowBetween}>
                <Text style={[styles.itemCode, { color: '#DC2626' }]}>
                  {e.reportCode} · {e.severity.toUpperCase()}
                </Text>
                <View
                  style={[
                    styles.statusTag,
                    {
                      backgroundColor:
                        e.adminStatus === 'Resolved'
                          ? '#ECFDF5'
                          : e.adminStatus === 'Under Review'
                          ? '#FFFBEB'
                          : '#FFF1F2',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.statusTagText,
                      {
                        color:
                          e.adminStatus === 'Resolved'
                            ? '#047857'
                            : e.adminStatus === 'Under Review'
                            ? '#B45309'
                            : '#BE123C',
                      },
                    ]}
                  >
                    {e.adminStatus}
                  </Text>
                </View>
              </View>
              <Text style={[styles.itemTitle, { color: theme.text }]}>{e.targetName}</Text>
              <Text style={[styles.itemMeta, { color: theme.textSubtle }]}>
                {e.franchiseName} · {e.category} · {e.submittedAt}
              </Text>
              <Text style={[styles.noteText, { color: theme.textMuted }]}>{e.summary}</Text>
              {e.adminRemark ? (
                <Text style={[styles.itemMeta, { color: theme.brandEnd, fontWeight: '700' }]}>
                  Admin Directive: {e.adminRemark}
                </Text>
              ) : null}
            </View>
          ))}
        </View>
      )}
    </View>
  );
};

/* ============================================================================
 * 11. PROFILE & SETTINGS VIEW
 * ============================================================================ */
export const ProfileView: React.FC<{
  theme: ThemeTokens;
  profile: SupervisorProfile;
  prefs: AppPreferences;
  apiBaseUrl: string;
  onUpdatePrefs: (patch: Partial<AppPreferences>) => void;
  onSaveProfile: (name: string, phone: string) => Promise<void>;
  onChangePassword: (currentPassword: string, newPassword: string) => Promise<boolean>;
  onResetLocalCache: () => void;
  onOpenNotifSettings?: () => void;
  onSignOut: () => void;
}> = ({
  theme,
  profile,
  prefs,
  apiBaseUrl,
  onUpdatePrefs,
  onSaveProfile,
  onChangePassword,
  onResetLocalCache,
  onOpenNotifSettings,
  onSignOut,
}) => {
  const [name, setName] = useState(profile.displayName);
  const [phone, setPhone] = useState(profile.phone);
  const [savingProfile, setSavingProfile] = useState(false);

  const [currPass, setCurrPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [savingPass, setSavingPass] = useState(false);

  const initials = profile.displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(p => p[0].toUpperCase())
    .join('') || 'SS';

  return (
    <View style={styles.sectionStack}>
      <View style={[styles.panel, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <View style={styles.rowCenter}>
          <View style={[styles.avatarLg, { backgroundColor: theme.brandEnd }]}>
            <Text style={styles.avatarLgText}>{initials}</Text>
          </View>
          <View style={styles.flex1}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>{profile.displayName}</Text>
            <Text style={[styles.itemMeta, { color: theme.textMuted }]}>{profile.email}</Text>
            <Text style={[styles.itemCode, { color: theme.brandEnd }]}>
              {profile.role === 'admin' ? 'Main Admin' : 'Service Supervisor'} · {profile.cluster}
            </Text>
          </View>
        </View>
      </View>

      {/* Edit Profile */}
      <View style={[styles.panel, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <View style={styles.rowCenter}>
          <User size={16} color={theme.brandEnd} strokeWidth={1.75} />
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Account Details</Text>
        </View>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Display Name"
          placeholderTextColor={theme.textSubtle}
          style={[styles.textInput, { backgroundColor: theme.inputBg, borderColor: theme.borderStrong, color: theme.text }]}
        />
        <TextInput
          value={phone}
          onChangeText={setPhone}
          placeholder="Mobile Number"
          keyboardType="phone-pad"
          placeholderTextColor={theme.textSubtle}
          style={[styles.textInput, { backgroundColor: theme.inputBg, borderColor: theme.borderStrong, color: theme.text }]}
        />
        <BrandGradientButton
          small
          height={40}
          loading={savingProfile}
          label="Save Profile"
          onPress={async () => {
            setSavingProfile(true);
            await onSaveProfile(name.trim(), phone.trim());
            setSavingProfile(false);
          }}
        />
      </View>

      {/* Preferences */}
      <View style={[styles.panel, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>App Preferences</Text>
        <View style={styles.prefRow}>
          <View style={styles.rowCenter}>
            {prefs.darkMode ? (
              <Moon size={16} color={theme.brandSky} strokeWidth={1.75} />
            ) : (
              <Sun size={16} color="#D97706" strokeWidth={1.75} />
            )}
            <Text style={[styles.itemTitle, { color: theme.text, fontSize: 13 }]}>Dark Theme</Text>
          </View>
          <Switch
            value={prefs.darkMode}
            onValueChange={val => onUpdatePrefs({ darkMode: val })}
            trackColor={{ true: theme.brand, false: theme.borderStrong }}
          />
        </View>
        <View style={[styles.prefRow, { borderTopWidth: 1, borderTopColor: theme.border, paddingTop: 10 }]}>
          <Text style={[styles.itemTitle, { color: theme.text, fontSize: 13 }]}>Compact Card Spacing</Text>
          <Switch
            value={prefs.compact}
            onValueChange={val => onUpdatePrefs({ compact: val })}
            trackColor={{ true: theme.brand, false: theme.borderStrong }}
          />
        </View>
        <View style={[styles.prefRow, { borderTopWidth: 1, borderTopColor: theme.border, paddingTop: 10 }]}>
          <Text style={[styles.itemTitle, { color: theme.text, fontSize: 13 }]}>On Duty Status</Text>
          <Switch
            value={prefs.dutyStatus === 'on_duty'}
            onValueChange={val => onUpdatePrefs({ dutyStatus: val ? 'on_duty' : 'on_break' })}
            trackColor={{ true: '#10B981', false: '#F59E0B' }}
          />
        </View>
        {onOpenNotifSettings ? (
          <TouchableOpacity
            onPress={onOpenNotifSettings}
            style={[
              styles.outlineActionBtn,
              { backgroundColor: theme.brandSoft, borderColor: theme.brandEnd, marginTop: 8 },
            ]}
          >
            <Text style={{ color: theme.brandEnd, fontSize: 12.5, fontWeight: '700' }}>
              Manage Notification Categories & Push
            </Text>
          </TouchableOpacity>
        ) : null}
        <Text style={[styles.itemMeta, { color: theme.textSubtle, marginTop: 4 }]}>
          Connected API: {apiBaseUrl}
        </Text>
      </View>

      {/* Change Password */}
      <View style={[styles.panel, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <View style={styles.rowCenter}>
          <Lock size={16} color={theme.brandEnd} strokeWidth={1.75} />
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Update Password</Text>
        </View>
        <TextInput
          value={currPass}
          onChangeText={setCurrPass}
          secureTextEntry
          placeholder="Current password"
          placeholderTextColor={theme.textSubtle}
          style={[styles.textInput, { backgroundColor: theme.inputBg, borderColor: theme.borderStrong, color: theme.text }]}
        />
        <TextInput
          value={newPass}
          onChangeText={setNewPass}
          secureTextEntry
          placeholder="New password (min 6 chars)"
          placeholderTextColor={theme.textSubtle}
          style={[styles.textInput, { backgroundColor: theme.inputBg, borderColor: theme.borderStrong, color: theme.text }]}
        />
        <BrandGradientButton
          small
          height={40}
          loading={savingPass}
          disabled={!currPass || newPass.length < 6}
          label="Change Password"
          onPress={async () => {
            setSavingPass(true);
            const ok = await onChangePassword(currPass, newPass);
            setSavingPass(false);
            if (ok) {
              setCurrPass('');
              setNewPass('');
            }
          }}
        />
      </View>

      {/* Reset Cache & Sign Out */}
      <View style={styles.twoCol}>
        <TouchableOpacity
          onPress={onResetLocalCache}
          style={[
            styles.outlineActionBtn,
            { backgroundColor: theme.surface, borderColor: theme.borderStrong, flexDirection: 'row', gap: 6 },
          ]}
        >
          <RefreshCw size={14} color={theme.textMuted} strokeWidth={1.75} />
          <Text style={[styles.miniActionText, { color: theme.text }]}>Reset Cache</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={onSignOut} style={styles.signOutBtn}>
          <LogOut size={14} color="#FFFFFF" strokeWidth={1.75} />
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  sectionStack: { gap: 12 },
  flex1: { flex: 1 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  rowCenter: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  twoCol: { flexDirection: 'row', gap: 8 },
  threeCol: { flexDirection: 'row', gap: 8 },
  fourGrid: { flexDirection: 'row', gap: 7 },
  viewHeading: { fontSize: 18, fontWeight: '900' },
  sectionTitle: { fontSize: 15, fontWeight: '800' },
  panelSub: { fontSize: 11.5 },
  itemCode: { fontSize: 11.5, fontWeight: '800' },
  itemTitle: { fontSize: 13.5, fontWeight: '700' },
  itemMeta: { fontSize: 11.5 },
  amountText: { fontSize: 13, fontWeight: '800' },
  noteText: { fontSize: 12.5, lineHeight: 17 },
  listGap: { gap: 9 },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 13,
    gap: 7,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 1,
  },
  panel: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  miniKpi: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    gap: 2,
  },
  miniKpiVal: { fontSize: 15, fontWeight: '900' },
  miniKpiLbl: { fontSize: 10, fontWeight: '600' },
  finCard: { flex: 1, borderWidth: 1, borderRadius: 13, padding: 12, gap: 3 },
  finVal: { fontSize: 16, fontWeight: '900' },
  progressTrack: { height: 7, borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 4 },
  statsGrid: { flexDirection: 'row', borderWidth: 1, borderRadius: 10, paddingVertical: 8 },
  statCell: { flex: 1, alignItems: 'center', gap: 1 },
  statVal: { fontSize: 12, fontWeight: '800' },
  statLbl: { fontSize: 9.5, fontWeight: '600' },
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
  outlinePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 11,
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
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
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
  alertBanner: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  smallFilterBtn: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  togglePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  fullToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 10,
    height: 36,
    marginTop: 4,
  },
  ledgerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    borderTopWidth: 1,
    paddingTop: 9,
  },
  ratingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  iconToggle: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  productGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  productGridCard: { width: '48%', borderRadius: 14, borderWidth: 1 },
  stockBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 9,
    height: 30,
    paddingHorizontal: 4,
    marginVertical: 2,
  },
  stockBtn: { width: 26, height: 24, alignItems: 'center', justifyContent: 'center' },
  cardBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: 8,
    height: 30,
  },
  cardBtnText: { fontSize: 11, fontWeight: '700' },
  noteBox: { borderWidth: 1, borderRadius: 10, padding: 10, gap: 4 },
  statusTag: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  statusTagText: { fontSize: 10, fontWeight: '700' },
  textInput: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, height: 40, fontSize: 12.5 },
  multilineInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingTop: 10,
    height: 74,
    fontSize: 12.5,
    textAlignVertical: 'top',
  },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  linkText: { fontSize: 12, fontWeight: '700' },
  avatarLg: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  avatarLgText: { color: '#FFFFFF', fontSize: 18, fontWeight: '800' },
  prefRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  outlineActionBtn: {
    flex: 1,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  signOutBtn: {
    flex: 1,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#DC2626',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  signOutText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
});
