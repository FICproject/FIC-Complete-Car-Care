import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Alert } from 'react-native';
import {
  ChevronLeft,
  Truck,
  CheckCircle2,
  MapPin,
  Phone,
  User,
  Navigation,
} from 'lucide-react-native';
import { COLORS } from '../theme/colors';

function ScreenHeader({ title, onBack }) {
  return (
    <View style={styles.header}>
      <TouchableOpacity onPress={onBack} style={styles.backBtn}>
        <ChevronLeft size={22} color={COLORS.textPrimary} strokeWidth={2} />
      </TouchableOpacity>
      <Text style={styles.headerTitle}>{title}</Text>
      <View style={{ width: 34 }} />
    </View>
  );
}

export function TowingServiceScreen({ onBack, onRequestTowing }) {
  return (
    <View style={styles.container}>
      <ScreenHeader title="Towing Service" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.illustrationBox}>
          <Truck size={68} color={COLORS.primary} strokeWidth={1.5} />
        </View>

        <Text style={styles.title}>Vehicle breakdown?{'\n'}We&apos;ll tow you to safety.</Text>

        <View style={styles.featureList}>
          {['24/7 Availability', 'Fast Response', 'Safe & Reliable'].map((item) => (
            <View key={item} style={styles.featureRow}>
              <CheckCircle2 size={18} color={COLORS.success} strokeWidth={2} />
              <Text style={styles.featureText}>{item}</Text>
            </View>
          ))}
        </View>

        <TouchableOpacity style={styles.primaryBtn} onPress={onRequestTowing}>
          <Text style={styles.primaryBtnText}>Request Towing</Text>
        </TouchableOpacity>

        <Text style={styles.subHeading}>How It Works?</Text>
        <View style={styles.stepsCard}>
          {[
            { num: '1', label: 'Request Service' },
            { num: '2', label: 'Track Technician' },
            { num: '3', label: 'Get Help' },
          ].map((st) => (
            <View key={st.num} style={styles.stepRow}>
              <View style={styles.stepBadge}>
                <Text style={styles.stepNum}>{st.num}</Text>
              </View>
              <Text style={styles.stepLabel}>{st.label}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

export function LiveTrackingScreen({ onBack }) {
  const stages = ['Request Sent', 'Technician Assigned', 'On the Way', 'Arrived'];
  const currentStage = 2;

  return (
    <View style={styles.container}>
      <ScreenHeader title="Track Your Service" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Map Route Visualization */}
        <View style={styles.mapBox}>
          <View style={styles.mapPinTop}>
            <MapPin size={22} color={COLORS.emergency} strokeWidth={2} />
            <Text style={styles.mapLabel}>Your Location</Text>
          </View>
          <View style={styles.routeLine} />
          <View style={styles.mapPinMid}>
            <Navigation size={20} color={COLORS.primary} strokeWidth={2} />
            <Text style={styles.mapLabel}>Technician En Route</Text>
          </View>
        </View>

        {/* Technician Card */}
        <View style={styles.techCard}>
          <View style={styles.techAvatar}>
            <User size={24} color={COLORS.navy} strokeWidth={1.75} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.techStatus}>Technician On the Way</Text>
            <Text style={styles.techEta}>ETA: 8 min</Text>
            <Text style={styles.techReg}>TN 01 AB 1234</Text>
          </View>
          <TouchableOpacity
            style={styles.callBtn}
            onPress={() => Alert.alert('Call Technician', 'Calling Ramesh Kumar...')}
          >
            <Phone size={18} color={COLORS.white} strokeWidth={1.75} />
          </TouchableOpacity>
        </View>

        {/* Progress Tracker */}
        <View style={styles.progressCard}>
          {stages.map((stage, idx) => {
            const done = idx <= currentStage;
            return (
              <View key={stage} style={styles.progressItem}>
                <CheckCircle2
                  size={18}
                  color={done ? COLORS.primary : '#D4C8BA'}
                  strokeWidth={2}
                />
                <Text style={[styles.progressLabel, done && styles.progressLabelDone]}>
                  {stage}
                </Text>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { height: 56, backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.border, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backBtn: { padding: 6 },
  headerTitle: { fontSize: 16, fontWeight: '800', color: COLORS.textPrimary },
  scroll: { padding: 16, gap: 16 },
  illustrationBox: { height: 150, backgroundColor: COLORS.white, borderRadius: 22, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.textPrimary, lineHeight: 29 },
  featureList: { gap: 10 },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  featureText: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },
  primaryBtn: { backgroundColor: COLORS.primary, borderRadius: 28, paddingVertical: 15, alignItems: 'center' },
  primaryBtnText: { color: COLORS.white, fontSize: 15, fontWeight: '800' },
  subHeading: { fontSize: 16, fontWeight: '800', color: COLORS.textPrimary, marginTop: 4 },
  stepsCard: { backgroundColor: COLORS.white, borderRadius: 20, padding: 16, borderWidth: 1, borderColor: COLORS.border, gap: 12 },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepBadge: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#FFF0DC', alignItems: 'center', justifyContent: 'center' },
  stepNum: { fontSize: 13, fontWeight: '800', color: COLORS.primary },
  stepLabel: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },
  mapBox: { height: 220, backgroundColor: '#EFECE6', borderRadius: 22, borderWidth: 1, borderColor: COLORS.border, padding: 20, justifyContent: 'space-between', alignItems: 'center' },
  mapPinTop: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: COLORS.white, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14 },
  mapPinMid: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: COLORS.white, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14 },
  routeLine: { width: 3, height: 70, backgroundColor: COLORS.primary, borderRadius: 2 },
  mapLabel: { fontSize: 12, fontWeight: '700', color: COLORS.textPrimary },
  techCard: { backgroundColor: COLORS.white, borderRadius: 20, padding: 16, borderWidth: 1, borderColor: COLORS.border, flexDirection: 'row', alignItems: 'center', gap: 12 },
  techAvatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#FFF0DC', alignItems: 'center', justifyContent: 'center' },
  techStatus: { fontSize: 15, fontWeight: '800', color: COLORS.textPrimary },
  techEta: { fontSize: 12, fontWeight: '700', color: COLORS.primary, marginTop: 2 },
  techReg: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary, marginTop: 2 },
  callBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
  progressCard: { backgroundColor: COLORS.white, borderRadius: 20, padding: 16, borderWidth: 1, borderColor: COLORS.border, gap: 12 },
  progressItem: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  progressLabel: { fontSize: 13, color: COLORS.textSecondary },
  progressLabelDone: { color: COLORS.textPrimary, fontWeight: '700' },
});

export function ServiceRequestScreen({ onBack, onConfirm }) {
  const [selected, setSelected] = React.useState('Towing Service');
  const [reg, setReg] = React.useState('KA 01 AB 1234');
  const [location, setLocation] = React.useState('Nagarbhavi, Bengaluru, Karnataka');
  const [issue, setIssue] = React.useState('');
  const [contact, setContact] = React.useState('+91 98765 43210');

  const services = [
    'Towing Service',
    'Fuel Delivery',
    'Puncture Assistance',
    'Battery Jump Start',
    'Minor Repairs',
    'Insurance Support',
  ];

  return (
    <View style={styles.container}>
      <ScreenHeader title="Service Request" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.subHeading}>Select Service Type</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 }}>
          {services.map((s) => {
            const active = selected === s;
            return (
              <TouchableOpacity
                key={s}
                onPress={() => setSelected(s)}
                style={{
                  width: '31%',
                  backgroundColor: active ? '#FFF0DC' : COLORS.white,
                  borderWidth: 1.5,
                  borderColor: active ? COLORS.primary : COLORS.border,
                  borderRadius: 14,
                  padding: 10,
                  alignItems: 'center',
                }}
              >
                <Text style={{ fontSize: 11, fontWeight: '700', color: COLORS.textPrimary, textAlign: 'center' }}>
                  {s}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={styles.subHeading}>Customer &amp; Vehicle Details</Text>
        <View style={styles.stepsCard}>
          <Text style={{ fontSize: 11, color: COLORS.textSecondary }}>Vehicle Registration Number</Text>
          <Text style={{ fontSize: 14, fontWeight: '700', color: COLORS.textPrimary }}>{reg}</Text>
          <Text style={{ fontSize: 11, color: COLORS.textSecondary, marginTop: 6 }}>Current Location</Text>
          <Text style={{ fontSize: 14, fontWeight: '700', color: COLORS.textPrimary }}>{location}</Text>
          <Text style={{ fontSize: 11, color: COLORS.textSecondary, marginTop: 6 }}>Contact Number</Text>
          <Text style={{ fontSize: 14, fontWeight: '700', color: COLORS.textPrimary }}>{contact}</Text>
        </View>

        <View style={styles.stepsCard}>
          <Text style={{ fontSize: 14, fontWeight: '800', color: COLORS.textPrimary }}>Booking Summary</Text>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ fontSize: 12, color: COLORS.textSecondary }}>Selected Service</Text>
            <Text style={{ fontSize: 12, fontWeight: '700', color: COLORS.primary }}>{selected}</Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ fontSize: 12, color: COLORS.textSecondary }}>Estimated Arrival</Text>
            <Text style={{ fontSize: 12, fontWeight: '700', color: COLORS.textPrimary }}>15 mins</Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ fontSize: 12, color: COLORS.textSecondary }}>Estimated Base Fee</Text>
            <Text style={{ fontSize: 12, fontWeight: '700', color: COLORS.textPrimary }}>₹499</Text>
          </View>
        </View>

        <TouchableOpacity style={styles.primaryBtn} onPress={() => onConfirm(selected)}>
          <Text style={styles.primaryBtnText}>Confirm Emergency Request</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}
