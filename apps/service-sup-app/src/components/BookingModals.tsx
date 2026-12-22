import React, { useEffect, useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Clock,
  MessageCircle,
  Phone,
  Send,
  ShieldAlert,
  UserCheck,
  Wrench,
  X,
} from 'lucide-react-native';
import { BrandGradientButton } from './BrandButton';
import { ThemeTokens, formatINR } from '../theme/tokens';
import {
  Booking,
  BookingStatus,
  DELAY_REASONS,
  DelayReasonCode,
  EscalationDraft,
  EscalationSeverity,
  Technician,
} from '../types/portal';
import {
  dialPhone,
  formatSlaVariance,
  getBookingStatusMeta,
  openWhatsAppChat,
} from '../utils/format';

/* ---------------- 1. BOOKING INSPECTOR SHEET ---------------- */
export const BookingInspectorModal: React.FC<{
  theme: ThemeTokens;
  booking: Booking | null;
  technicians: Technician[];
  onClose: () => void;
  onUpdateStatus: (bookingId: string, status: BookingStatus) => void;
  onReassignTech: (bookingId: string, technicianId: string) => void;
  onOpenDelay: (bookingId: string) => void;
  onOpenQc: () => void;
  onEscalate: (draft: EscalationDraft) => void;
}> = ({
  theme,
  booking,
  technicians,
  onClose,
  onUpdateStatus,
  onReassignTech,
  onOpenDelay,
  onOpenQc,
  onEscalate,
}) => {
  if (!booking) return null;
  const statusMeta = getBookingStatusMeta(booking.status);
  const sla = formatSlaVariance(booking.slaVarianceMins, booking.status);
  const franchiseTechs = technicians.filter(t => t.franchiseId === booking.franchiseId);
  const assignableTechs = franchiseTechs.length > 0 ? franchiseTechs : technicians;
  const statuses: { key: BookingStatus; label: string }[] = [
    { key: 'pending', label: 'Scheduled' },
    { key: 'in_progress', label: 'In Progress' },
    { key: 'qc_pending', label: 'QC Pending' },
    { key: 'qc_rework', label: 'QC Rework' },
    { key: 'overdue', label: 'Overdue' },
    { key: 'completed', label: 'Delivered' },
  ];

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={[styles.sheetOverlay, { backgroundColor: theme.overlay }]}>
        <View style={[styles.sheet, { backgroundColor: theme.modalBg, borderColor: theme.border }]}>
          <View style={[styles.sheetHeader, { borderBottomColor: theme.border }]}>
            <View style={styles.flex1}>
              <Text style={[styles.metaLine, { color: theme.textSubtle }]}>
                <Text style={{ color: theme.brandEnd, fontWeight: '800' }}>{booking.code}</Text>
                {' · '}
                <Text style={{ color: statusMeta.color, fontWeight: '700' }}>{statusMeta.label}</Text>
                {' · '}
                {booking.serviceMode === 'garage' ? 'Shop Visit' : 'Doorstep'}
              </Text>
              <Text style={[styles.sheetTitle, { color: theme.text }]} numberOfLines={1}>
                {booking.vehicleModel} ({booking.vehicleReg})
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <X size={20} color={theme.textMuted} strokeWidth={1.75} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.sheetBody}>
            {/* Summary strip */}
            <View
              style={[
                styles.stripRow,
                { backgroundColor: theme.surfaceAlt, borderColor: theme.border },
              ]}
            >
              <View style={styles.stripCell}>
                <Text style={[styles.stripLabel, { color: theme.textSubtle }]}>SLA Status</Text>
                <Text style={[styles.stripVal, { color: sla.color }]} numberOfLines={1}>
                  {sla.text}
                </Text>
                <Text style={[styles.stripSub, { color: theme.textSubtle }]}>
                  Target {booking.slaTargetAt}
                </Text>
              </View>
              <View style={[styles.stripCell, styles.stripBorder, { borderLeftColor: theme.border }]}>
                <Text style={[styles.stripLabel, { color: theme.textSubtle }]}>Base / Extra</Text>
                <Text style={[styles.stripVal, { color: theme.text }]}>
                  {formatINR(booking.amount)}
                </Text>
                <Text style={[styles.stripSub, { color: '#D97706' }]}>
                  +{formatINR(booking.extraEstimateAmount)}
                </Text>
              </View>
              <View style={[styles.stripCell, styles.stripBorder, { borderLeftColor: theme.border }]}>
                <Text style={[styles.stripLabel, { color: theme.textSubtle }]}>Total Value</Text>
                <Text style={[styles.stripVal, { color: theme.brandEnd }]}>
                  {formatINR(booking.amount + booking.extraEstimateAmount)}
                </Text>
                <Text style={[styles.stripSub, { color: theme.textSubtle }]}>
                  {booking.bayOrVan}
                </Text>
              </View>
            </View>

            {/* Customer & Assignment */}
            <View style={[styles.block, { borderTopColor: theme.border }]}>
              <Text style={[styles.blockTitle, { color: theme.textSubtle }]}>
                Customer &amp; Assignment
              </Text>
              <View style={styles.twoCol}>
                <View style={styles.flex1}>
                  <Text style={[styles.fieldHint, { color: theme.textSubtle }]}>Customer</Text>
                  <Text style={[styles.strongText, { color: theme.text }]}>
                    {booking.customerName}
                  </Text>
                  <Text style={[styles.subText, { color: theme.textMuted }]}>
                    {booking.customerPhone}
                  </Text>
                </View>
                <View style={styles.flex1}>
                  <Text style={[styles.fieldHint, { color: theme.textSubtle }]}>Franchise</Text>
                  <Text style={[styles.strongText, { color: theme.text }]}>
                    {booking.franchiseName}
                  </Text>
                  <Text style={[styles.subText, { color: theme.textMuted }]}>
                    {booking.bayOrVan}
                  </Text>
                </View>
              </View>
              <View style={styles.quickContactRow}>
                <TouchableOpacity
                  onPress={() => dialPhone(booking.customerPhone)}
                  style={[styles.contactBtn, { backgroundColor: theme.brandEnd }]}
                >
                  <Phone size={13} color="#FFFFFF" strokeWidth={1.75} />
                  <Text style={styles.contactBtnText}>Call</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() =>
                    openWhatsAppChat(
                      booking.customerPhone,
                      `Hi ${booking.customerName}, update on your ${booking.vehicleModel} (${booking.vehicleReg}) booking ${booking.code} at ${booking.franchiseName}.`,
                    )
                  }
                  style={[
                    styles.contactBtnOutline,
                    { borderColor: '#A7F3D0', backgroundColor: '#ECFDF5' },
                  ]}
                >
                  <MessageCircle size={13} color="#047857" strokeWidth={1.75} />
                  <Text style={[styles.contactBtnOutlineText, { color: '#047857' }]}>
                    WhatsApp
                  </Text>
                </TouchableOpacity>
              </View>
              <Text style={[styles.fieldHint, { color: theme.textSubtle, marginTop: 8 }]}>
                Service Package
              </Text>
              <Text style={[styles.subText, { color: theme.text, fontWeight: '600' }]}>
                {booking.servicePackage}
              </Text>
            </View>

            {/* Stage Override */}
            <View style={[styles.block, { borderTopColor: theme.border }]}>
              <View style={styles.iconHeading}>
                <Wrench size={14} color={theme.brandEnd} strokeWidth={1.75} />
                <Text style={[styles.blockTitle, { color: theme.textSubtle }]}>
                  Stage Override
                </Text>
              </View>
              <View style={styles.chipsWrap}>
                {statuses.map(st => {
                  const active = booking.status === st.key;
                  return (
                    <TouchableOpacity
                      key={st.key}
                      onPress={() => onUpdateStatus(booking.id, st.key)}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: active ? theme.brandEnd : theme.surfaceAlt,
                          borderColor: active ? theme.brandEnd : theme.borderStrong,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          { color: active ? '#FFFFFF' : theme.text },
                        ]}
                      >
                        {st.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Reassign Technician */}
            <View style={[styles.block, { borderTopColor: theme.border }]}>
              <View style={styles.iconHeading}>
                <UserCheck size={14} color={theme.brandEnd} strokeWidth={1.75} />
                <Text style={[styles.blockTitle, { color: theme.textSubtle }]}>
                  Assigned Technician
                </Text>
              </View>
              <View style={styles.chipsWrap}>
                {assignableTechs.map(t => {
                  const active = booking.technicianId === t.id;
                  return (
                    <TouchableOpacity
                      key={t.id}
                      onPress={() => onReassignTech(booking.id, t.id)}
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
                        {t.name} ({t.employeeCode})
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Timeline */}
            <View style={[styles.block, { borderTopColor: theme.border }]}>
              <Text style={[styles.blockTitle, { color: theme.textSubtle }]}>
                Service Progress Timeline
              </Text>
              <View style={styles.timelineList}>
                {booking.timeline.map((step, i) => (
                  <View key={i} style={styles.timelineRow}>
                    <View style={styles.timelineLeft}>
                      {step.completed ? (
                        <CheckCircle2 size={16} color="#059669" strokeWidth={1.75} />
                      ) : (
                        <Clock size={16} color={theme.borderStrong} strokeWidth={1.75} />
                      )}
                      <Text
                        style={[
                          styles.subText,
                          {
                            color: step.completed ? theme.text : theme.textSubtle,
                            fontWeight: step.completed ? '700' : '500',
                          },
                        ]}
                      >
                        {step.step}
                      </Text>
                    </View>
                    <Text style={[styles.timeText, { color: theme.textSubtle }]}>{step.time}</Text>
                  </View>
                ))}
              </View>
            </View>

            {/* Delay Audit Log */}
            <View style={[styles.block, { borderTopColor: theme.border }]}>
              <View style={styles.between}>
                <Text style={[styles.blockTitle, { color: theme.textSubtle }]}>
                  Delay Audit Log ({booking.delayLogs.length})
                </Text>
                {booking.status !== 'completed' ? (
                  <TouchableOpacity onPress={() => onOpenDelay(booking.id)}>
                    <Text style={{ color: theme.brandEnd, fontSize: 12, fontWeight: '700' }}>
                      + Log Delay
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
              {booking.delayLogs.length === 0 ? (
                <Text style={[styles.subText, { color: theme.textSubtle }]}>
                  No delay reasons recorded for this job yet.
                </Text>
              ) : (
                <View style={{ gap: 8 }}>
                  {booking.delayLogs.map(dl => (
                    <View
                      key={dl.id}
                      style={[
                        styles.auditCard,
                        { backgroundColor: theme.surfaceAlt, borderColor: theme.border },
                      ]}
                    >
                      <View style={styles.between}>
                        <Text style={{ color: '#B45309', fontSize: 12, fontWeight: '700', flex: 1 }}>
                          {DELAY_REASONS[dl.reasonCode].label}
                        </Text>
                        <Text style={[styles.timeText, { color: theme.textSubtle }]}>
                          +{dl.etaExtensionMins}m · {dl.loggedAt}
                        </Text>
                      </View>
                      <Text style={[styles.subText, { color: theme.textMuted }]}>{dl.note}</Text>
                      <Text style={[styles.stripSub, { color: theme.textSubtle }]}>
                        Logged by {dl.loggedBy}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </View>

            {/* Footer actions */}
            <View style={[styles.footerActions, { borderTopColor: theme.border }]}>
              <TouchableOpacity
                onPress={() =>
                  onEscalate({
                    targetType: 'booking',
                    targetName: `${booking.code} · ${booking.franchiseName}`,
                    franchiseName: booking.franchiseName,
                    relatedBookingCode: booking.code,
                  })
                }
                style={styles.escalateOutlineBtn}
              >
                <ShieldAlert size={14} color="#BE123C" strokeWidth={1.75} />
                <Text style={styles.escalateOutlineText}>Escalate</Text>
              </TouchableOpacity>
              {booking.status === 'qc_pending' || booking.status === 'qc_rework' ? (
                <TouchableOpacity
                  onPress={() => {
                    onClose();
                    onOpenQc();
                  }}
                  style={[
                    styles.contactBtnOutline,
                    { borderColor: theme.brandBorder, backgroundColor: theme.brandSoft },
                  ]}
                >
                  <Camera size={14} color={theme.brandEnd} strokeWidth={1.75} />
                  <Text style={[styles.contactBtnOutlineText, { color: theme.brandEnd }]}>
                    QC Photos
                  </Text>
                </TouchableOpacity>
              ) : null}
              {booking.status !== 'completed' ? (
                <BrandGradientButton
                  small
                  height={38}
                  label="Log Delay"
                  onPress={() => onOpenDelay(booking.id)}
                  icon={<AlertTriangle size={14} color="#FFFFFF" strokeWidth={1.75} />}
                  style={{ flex: 1 }}
                />
              ) : null}
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

/* ---------------- 2. LOG DELAY MODAL ---------------- */
export const LogDelayModal: React.FC<{
  theme: ThemeTokens;
  booking: Booking | null;
  onClose: () => void;
  onSubmit: (
    bookingId: string,
    reasonCode: DelayReasonCode,
    note: string,
    etaExtensionMins: number,
  ) => void;
}> = ({ theme, booking, onClose, onSubmit }) => {
  const [reasonCode, setReasonCode] = useState<DelayReasonCode>('awaiting_estimate');
  const [etaMins, setEtaMins] = useState<number>(45);
  const [note, setNote] = useState('');

  useEffect(() => {
    if (booking) {
      setReasonCode('awaiting_estimate');
      setEtaMins(45);
      setNote('');
    }
  }, [booking]);

  if (!booking) return null;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.centerOverlay, { backgroundColor: theme.overlay }]}>
        <View style={[styles.modalCard, { backgroundColor: theme.modalBg, borderColor: theme.border }]}>
          <View style={styles.between}>
            <View style={styles.iconHeading}>
              <AlertTriangle size={18} color="#D97706" strokeWidth={1.75} />
              <Text style={[styles.modalTitle, { color: theme.text }]}>
                Log Delay · {booking.code}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose}>
              <X size={20} color={theme.textMuted} strokeWidth={1.75} />
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={styles.modalBody}>
            <Text style={[styles.subText, { color: theme.textSubtle }]}>
              {booking.customerName} · {booking.vehicleModel} ({booking.vehicleReg}) · {booking.franchiseName}
            </Text>
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Standardized Delay Code</Text>
            <View style={styles.chipsWrap}>
              {(Object.keys(DELAY_REASONS) as DelayReasonCode[]).map(code => {
                const active = reasonCode === code;
                return (
                  <TouchableOpacity
                    key={code}
                    onPress={() => setReasonCode(code)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? theme.brandEnd : theme.surfaceAlt,
                        borderColor: active ? theme.brandEnd : theme.borderStrong,
                      },
                    ]}
                  >
                    <Text style={[styles.chipText, { color: active ? '#FFFFFF' : theme.text }]}>
                      {DELAY_REASONS[code].shortLabel}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Revised ETA Extension</Text>
            <View style={styles.fourRow}>
              {[30, 45, 60, 120].map(mins => {
                const active = etaMins === mins;
                return (
                  <TouchableOpacity
                    key={mins}
                    onPress={() => setEtaMins(mins)}
                    style={[
                      styles.etaBtn,
                      {
                        backgroundColor: active ? theme.brandEnd : theme.surfaceAlt,
                        borderColor: active ? theme.brandEnd : theme.borderStrong,
                      },
                    ]}
                  >
                    <Text style={{ color: active ? '#FFFFFF' : theme.text, fontSize: 12, fontWeight: '700' }}>
                      +{mins}m
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Supervisor Audit Remark</Text>
            <TextInput
              value={note}
              onChangeText={setNote}
              multiline
              placeholder="Explain root cause, customer update, and recovery action..."
              placeholderTextColor={theme.textSubtle}
              style={[
                styles.input,
                styles.multiline,
                { backgroundColor: theme.inputBg, borderColor: theme.borderStrong, color: theme.text },
              ]}
            />
            <View style={styles.modalFooter}>
              <TouchableOpacity
                onPress={onClose}
                style={[styles.cancelBtn, { borderColor: theme.borderStrong }]}
              >
                <Text style={[styles.cancelBtnText, { color: theme.text }]}>Cancel</Text>
              </TouchableOpacity>
              <BrandGradientButton
                small
                height={40}
                label="Save Delay Audit"
                disabled={!note.trim()}
                onPress={() => {
                  onSubmit(
                    booking.id,
                    reasonCode,
                    note.trim(),
                    etaMins,
                  );
                  onClose();
                }}
                style={{ flex: 1 }}
              />
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

/* ---------------- 3. ESCALATE TO MAIN ADMIN MODAL ---------------- */
export const EscalationModal: React.FC<{
  theme: ThemeTokens;
  draft: EscalationDraft | null;
  onClose: () => void;
  onSubmit: (payload: {
    targetType: EscalationDraft['targetType'];
    targetName: string;
    franchiseName: string;
    relatedBookingCode?: string;
    severity: EscalationSeverity;
    category: string;
    summary: string;
  }) => void;
}> = ({ theme, draft, onClose, onSubmit }) => {
  const [severity, setSeverity] = useState<EscalationSeverity>('high');
  const [category, setCategory] = useState('Repeated SLA Breach');
  const [summary, setSummary] = useState('');

  useEffect(() => {
    if (draft) {
      setSeverity('high');
      setCategory(
        draft.targetType === 'technician'
          ? 'Workmanship & QC Rework'
          : draft.targetType === 'franchise'
          ? 'Franchise SLA Non-Compliance'
          : 'Critical Job Delay Escalation',
      );
      setSummary('');
    }
  }, [draft]);

  if (!draft) return null;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.centerOverlay, { backgroundColor: theme.overlay }]}>
        <View style={[styles.modalCard, { backgroundColor: theme.modalBg, borderColor: theme.border }]}>
          <View style={styles.between}>
            <View style={styles.iconHeading}>
              <ShieldAlert size={18} color="#DC2626" strokeWidth={1.75} />
              <Text style={[styles.modalTitle, { color: theme.text }]}>
                Escalate to Main Admin
              </Text>
            </View>
            <TouchableOpacity onPress={onClose}>
              <X size={20} color={theme.textMuted} strokeWidth={1.75} />
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={styles.modalBody}>
            <View
              style={[
                styles.auditCard,
                { backgroundColor: theme.surfaceAlt, borderColor: theme.border },
              ]}
            >
              <Text style={[styles.stripLabel, { color: theme.textSubtle }]}>Escalation Subject</Text>
              <Text style={[styles.strongText, { color: theme.text }]}>
                {draft.targetName} · {draft.franchiseName}
                {draft.relatedBookingCode ? ` (${draft.relatedBookingCode})` : ''}
              </Text>
            </View>
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Severity</Text>
            <View style={{ gap: 6 }}>
              {(
                [
                  ['critical', 'Critical — Immediate Intervention'],
                  ['high', 'High — Priority Review'],
                  ['medium', 'Medium — Monitor & Track'],
                ] as [EscalationSeverity, string][]
              ).map(([sev, label]) => {
                const active = severity === sev;
                const activeBg = sev === 'critical' ? '#DC2626' : sev === 'high' ? '#D97706' : theme.brandEnd;
                return (
                  <TouchableOpacity
                    key={sev}
                    onPress={() => setSeverity(sev)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? activeBg : theme.surfaceAlt,
                        borderColor: active ? activeBg : theme.borderStrong,
                        paddingVertical: 8,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: active ? '#FFFFFF' : theme.text,
                        fontSize: 12,
                        fontWeight: '700',
                      }}
                    >
                      {label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Category</Text>
            <TextInput
              value={category}
              onChangeText={setCategory}
              style={[
                styles.input,
                { backgroundColor: theme.inputBg, borderColor: theme.borderStrong, color: theme.text },
              ]}
            />
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>
              Formal Escalation Summary
            </Text>
            <TextInput
              value={summary}
              onChangeText={setSummary}
              multiline
              placeholder="Detail SLA impact, workmanship findings, and recommended Main Admin action..."
              placeholderTextColor={theme.textSubtle}
              style={[
                styles.input,
                styles.multiline,
                { backgroundColor: theme.inputBg, borderColor: theme.borderStrong, color: theme.text },
              ]}
            />
            <View style={styles.modalFooter}>
              <TouchableOpacity
                onPress={onClose}
                style={[styles.cancelBtn, { borderColor: theme.borderStrong }]}
              >
                <Text style={[styles.cancelBtnText, { color: theme.text }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  if (!summary.trim()) return;
                  onSubmit({
                    targetType: draft.targetType,
                    targetName: draft.targetName,
                    franchiseName: draft.franchiseName,
                    relatedBookingCode: draft.relatedBookingCode,
                    severity,
                    category: category.trim() || 'SLA Escalation',
                    summary: summary.trim(),
                  });
                  onClose();
                }}
                style={[styles.dangerBtn, { opacity: summary.trim() ? 1 : 0.55 }]}
              >
                <Text style={styles.dangerBtnText}>Submit Escalation</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

/* ---------------- 4. QUICK DAILY REPORT MODAL ---------------- */
export const DailyReportModal: React.FC<{
  theme: ThemeTokens;
  visible: boolean;
  metrics: {
    completedCount: number;
    pendingActiveCount: number;
    overdueCount: number;
    qcPendingCount: number;
    completedRevenue: number;
  };
  onClose: () => void;
  onSubmit: (payload: {
    shift: 'Morning & Day Shift' | 'Full Day Operations';
    handoverNotes: string;
    keyBlockers: string;
    checklistVerified: boolean;
  }) => void;
}> = ({ theme, visible, metrics, onClose, onSubmit }) => {
  const [shift, setShift] = useState<'Morning & Day Shift' | 'Full Day Operations'>(
    'Full Day Operations',
  );
  const [handoverNotes, setHandoverNotes] = useState('');
  const [keyBlockers, setKeyBlockers] = useState('');
  const [checklistVerified, setChecklistVerified] = useState(true);

  if (!visible) return null;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.centerOverlay, { backgroundColor: theme.overlay }]}>
        <View style={[styles.modalCard, { backgroundColor: theme.modalBg, borderColor: theme.border }]}>
          <View style={styles.between}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>
              Submit Daily Operational Report
            </Text>
            <TouchableOpacity onPress={onClose}>
              <X size={20} color={theme.textMuted} strokeWidth={1.75} />
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={styles.modalBody}>
            <View
              style={[
                styles.stripRow,
                { backgroundColor: theme.surfaceAlt, borderColor: theme.border },
              ]}
            >
              <View style={styles.stripCell}>
                <Text style={[styles.stripLabel, { color: theme.textSubtle }]}>Done</Text>
                <Text style={[styles.stripVal, { color: '#059669' }]}>{metrics.completedCount}</Text>
              </View>
              <View style={[styles.stripCell, styles.stripBorder, { borderLeftColor: theme.border }]}>
                <Text style={[styles.stripLabel, { color: theme.textSubtle }]}>Overdue</Text>
                <Text style={[styles.stripVal, { color: '#BE123C' }]}>{metrics.overdueCount}</Text>
              </View>
              <View style={[styles.stripCell, styles.stripBorder, { borderLeftColor: theme.border }]}>
                <Text style={[styles.stripLabel, { color: theme.textSubtle }]}>QC Queue</Text>
                <Text style={[styles.stripVal, { color: '#D97706' }]}>{metrics.qcPendingCount}</Text>
              </View>
              <View style={[styles.stripCell, styles.stripBorder, { borderLeftColor: theme.border }]}>
                <Text style={[styles.stripLabel, { color: theme.textSubtle }]}>Revenue</Text>
                <Text style={[styles.stripVal, { color: theme.brandEnd, fontSize: 11.5 }]}>
                  {formatINR(metrics.completedRevenue)}
                </Text>
              </View>
            </View>
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Shift Coverage</Text>
            <View style={styles.twoCol}>
              {(['Full Day Operations', 'Morning & Day Shift'] as const).map(opt => {
                const active = shift === opt;
                return (
                  <TouchableOpacity
                    key={opt}
                    onPress={() => setShift(opt)}
                    style={[
                      styles.etaBtn,
                      {
                        backgroundColor: active ? theme.brandEnd : theme.surfaceAlt,
                        borderColor: active ? theme.brandEnd : theme.borderStrong,
                      },
                    ]}
                  >
                    <Text
                      style={{ color: active ? '#FFFFFF' : theme.text, fontSize: 11.5, fontWeight: '700' }}
                      numberOfLines={1}
                    >
                      {opt}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>
              Shift Summary &amp; Handover Notes
            </Text>
            <TextInput
              value={handoverNotes}
              onChangeText={setHandoverNotes}
              multiline
              placeholder="Summarize SLA performance, carry-over jobs, and QC throughput..."
              placeholderTextColor={theme.textSubtle}
              style={[
                styles.input,
                styles.multiline,
                { backgroundColor: theme.inputBg, borderColor: theme.borderStrong, color: theme.text },
              ]}
            />
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>
              Key Blockers / Stock Alerts
            </Text>
            <TextInput
              value={keyBlockers}
              onChangeText={setKeyBlockers}
              placeholder="Optional: bay bottlenecks, parts shortages, UTRs..."
              placeholderTextColor={theme.textSubtle}
              style={[
                styles.input,
                { backgroundColor: theme.inputBg, borderColor: theme.borderStrong, color: theme.text },
              ]}
            />
            <View style={styles.switchRow}>
              <Text style={[styles.subText, { color: theme.textMuted, flex: 1 }]}>
                Confirmed overdue jobs have delay codes &amp; QC queues reviewed
              </Text>
              <Switch
                value={checklistVerified}
                onValueChange={setChecklistVerified}
                trackColor={{ true: theme.brand, false: theme.borderStrong }}
              />
            </View>
            <View style={styles.modalFooter}>
              <TouchableOpacity
                onPress={onClose}
                style={[styles.cancelBtn, { borderColor: theme.borderStrong }]}
              >
                <Text style={[styles.cancelBtnText, { color: theme.text }]}>Cancel</Text>
              </TouchableOpacity>
              <BrandGradientButton
                small
                height={40}
                label="Transmit Report"
                disabled={!handoverNotes.trim()}
                onPress={() => {
                  onSubmit({
                    shift,
                    handoverNotes: handoverNotes.trim(),
                    keyBlockers: keyBlockers.trim(),
                    checklistVerified,
                  });
                  setHandoverNotes('');
                  setKeyBlockers('');
                  onClose();
                }}
                icon={<Send size={14} color="#FFFFFF" strokeWidth={1.75} />}
                style={{ flex: 1 }}
              />
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  flex1: { flex: 1 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  iconHeading: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  sheetOverlay: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderWidth: 1,
    maxHeight: '90%',
    overflow: 'hidden',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    gap: 8,
  },
  metaLine: { fontSize: 11.5 },
  sheetTitle: { fontSize: 16, fontWeight: '800', marginTop: 2 },
  closeBtn: { padding: 4 },
  sheetBody: { padding: 16, gap: 14, paddingBottom: 28 },
  stripRow: { flexDirection: 'row', borderWidth: 1, borderRadius: 12, overflow: 'hidden' },
  stripCell: { flex: 1, padding: 10, gap: 2 },
  stripBorder: { borderLeftWidth: 1 },
  stripLabel: { fontSize: 10, fontWeight: '600' },
  stripVal: { fontSize: 13, fontWeight: '800' },
  stripSub: { fontSize: 10 },
  block: { borderTopWidth: 1, paddingTop: 12, gap: 8 },
  blockTitle: { fontSize: 11.5, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.5 },
  twoCol: { flexDirection: 'row', gap: 10 },
  fieldHint: { fontSize: 10.5, fontWeight: '600' },
  strongText: { fontSize: 13, fontWeight: '700' },
  subText: { fontSize: 12, lineHeight: 17 },
  timeText: { fontSize: 11, fontWeight: '600' },
  quickContactRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  contactBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 14,
    height: 36,
    borderRadius: 999,
  },
  contactBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  contactBtnOutline: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 14,
    height: 36,
    borderRadius: 999,
    borderWidth: 1,
  },
  contactBtnOutlineText: { fontSize: 12, fontWeight: '700' },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 11, paddingVertical: 6 },
  chipText: { fontSize: 11.5, fontWeight: '600' },
  timelineList: { gap: 8 },
  timelineRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  timelineLeft: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  auditCard: { borderWidth: 1, borderRadius: 10, padding: 10, gap: 4 },
  footerActions: { flexDirection: 'row', alignItems: 'center', gap: 8, borderTopWidth: 1, paddingTop: 12 },
  escalateOutlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderColor: '#FECDD3',
    backgroundColor: '#FFF1F2',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 38,
  },
  escalateOutlineText: { color: '#BE123C', fontSize: 12, fontWeight: '700' },
  centerOverlay: { flex: 1, justifyContent: 'center', padding: 16 },
  modalCard: { borderWidth: 1, borderRadius: 18, padding: 16, maxHeight: '88%' },
  modalTitle: { fontSize: 16, fontWeight: '800', flex: 1 },
  modalBody: { paddingTop: 12, gap: 8 },
  fieldLabel: { fontSize: 11.5, fontWeight: '700', marginTop: 4 },
  fourRow: { flexDirection: 'row', gap: 8 },
  etaBtn: {
    flex: 1,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, height: 42, fontSize: 13 },
  multiline: { height: 78, paddingTop: 10, textAlignVertical: 'top' },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4 },
  modalFooter: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 },
  cancelBtn: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 16,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: { fontSize: 13, fontWeight: '700' },
  dangerBtn: {
    flex: 1,
    backgroundColor: '#DC2626',
    borderRadius: 10,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dangerBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
});
