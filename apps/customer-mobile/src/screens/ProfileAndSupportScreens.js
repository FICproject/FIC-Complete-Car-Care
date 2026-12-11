import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Alert } from 'react-native';
import {
  ChevronLeft,
  User,
  Calendar,
  MapPin,
  CreditCard,
  HelpCircle,
  Info,
  LogOut,
  ChevronRight,
  Headphones,
  MessageSquare,
  Phone,
  Gift,
  Shield,
  CheckCircle2,
} from 'lucide-react-native';
import { COLORS } from '../theme/colors';

function Header({ title, onBack }) {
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

export function ProfileScreen({ user, onBack, onNavigate, onLogout }) {
  const menu = [
    { label: 'My Bookings', icon: Calendar, action: () => onNavigate('Bookings') },
    { label: 'Saved Addresses', icon: MapPin, action: () => Alert.alert('Addresses', 'Indiranagar, Bengaluru') },
    { label: 'Payment Methods', icon: CreditCard, action: () => Alert.alert('Payments', 'UPI & Cards enabled') },
    { label: 'Help & Support', icon: HelpCircle, action: () => onNavigate('HelpSupport') },
    { label: 'About CCCP', icon: Info, action: () => Alert.alert('CCCP', 'Complete Car Care Platform v1.0') },
  ];

  return (
    <View style={styles.container}>
      <Header title="My Profile" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.profileTop}>
          <View style={styles.avatarCircle}>
            <User size={34} color={COLORS.navy} strokeWidth={1.75} />
          </View>
          <Text style={styles.profileName}>{user?.name || 'Balamurugan Govindraj'}</Text>
          <Text style={styles.profilePhone}>+91 {user?.mobile || '98765 43210'}</Text>
        </View>

        <View style={styles.menuCard}>
          {menu.map((m) => {
            const Icon = m.icon;
            return (
              <TouchableOpacity key={m.label} style={styles.menuRow} onPress={m.action}>
                <View style={styles.row}>
                  <Icon size={18} color={COLORS.textPrimary} strokeWidth={1.75} />
                  <Text style={styles.menuLabel}>{m.label}</Text>
                </View>
                <ChevronRight size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
              </TouchableOpacity>
            );
          })}
          <TouchableOpacity style={styles.menuRow} onPress={onLogout}>
            <View style={styles.row}>
              <LogOut size={18} color={COLORS.emergency} strokeWidth={1.75} />
              <Text style={[styles.menuLabel, { color: COLORS.emergency }]}>Log Out</Text>
            </View>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

export function HelpSupportScreen({ onBack }) {
  return (
    <View style={styles.container}>
      <Header title="Help & Support" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.centerBox}>
          <View style={styles.illusCircle}>
            <Headphones size={48} color={COLORS.primary} strokeWidth={1.75} />
          </View>
          <Text style={styles.bigTitle}>We&apos;re here to help!</Text>
          <Text style={styles.subText}>
            Get in touch with our support team anytime you need assistance.
          </Text>
        </View>

        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={() => Alert.alert('Live Chat', 'Connecting to CCCP Support agent...')}
        >
          <MessageSquare size={18} color={COLORS.white} strokeWidth={1.75} />
          <Text style={styles.primaryBtnText}>Live Chat</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryBtn}
          onPress={() => Alert.alert('Call Support', 'Dialing 1800-123-CCCP...')}
        >
          <Phone size={18} color={COLORS.navy} strokeWidth={1.75} />
          <Text style={styles.secondaryBtnText}>Call Us</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

export function OffersRewardsScreen({ onBack }) {
  return (
    <View style={styles.container}>
      <Header title="Offers & Rewards" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.centerBox}>
          <View style={styles.illusCircle}>
            <Gift size={48} color={COLORS.primary} strokeWidth={1.75} />
          </View>
          <Text style={styles.bigTitle}>Special Offers{'\n'}Just for You!</Text>
          <Text style={styles.subText}>
            Get exclusive discounts and rewards on CCCP services.
          </Text>
        </View>

        <View style={styles.offerCard}>
          <Text style={styles.offerCode}>CCCP20</Text>
          <Text style={styles.offerTitle}>Get 20% off on your next service!</Text>
        </View>

        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={() => Alert.alert('Offers', 'Promo code CCCP20 copied!')}
        >
          <Text style={styles.primaryBtnText}>View Offers</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

export function SafetyTipsScreen({ onBack }) {
  const tips = [
    'Keep an emergency kit',
    'Check tyre pressure regularly',
    'Avoid driving in extreme weather',
    'Follow traffic rules',
  ];

  return (
    <View style={styles.container}>
      <Header title="Safety Tips" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.centerBox}>
          <View style={styles.illusCircle}>
            <Shield size={48} color={COLORS.primary} strokeWidth={1.75} />
          </View>
          <Text style={styles.bigTitle}>Stay Safe on the Road</Text>
        </View>

        <View style={styles.tipsCard}>
          {tips.map((t) => (
            <View key={t} style={styles.tipRow}>
              <CheckCircle2 size={18} color={COLORS.success} strokeWidth={2} />
              <Text style={styles.tipText}>{t}</Text>
            </View>
          ))}
        </View>

        <TouchableOpacity style={styles.primaryBtn} onPress={onBack}>
          <Text style={styles.primaryBtnText}>Know More</Text>
        </TouchableOpacity>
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
  profileTop: { alignItems: 'center', paddingVertical: 12 },
  avatarCircle: { width: 76, height: 76, borderRadius: 38, backgroundColor: '#FFF0DC', borderWidth: 2, borderColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
  profileName: { fontSize: 18, fontWeight: '800', color: COLORS.textPrimary, marginTop: 10 },
  profilePhone: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  menuCard: { backgroundColor: COLORS.white, borderRadius: 20, borderWidth: 1, borderColor: COLORS.border, overflow: 'hidden' },
  menuRow: { paddingHorizontal: 16, paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: COLORS.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  menuLabel: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },
  centerBox: { alignItems: 'center', paddingVertical: 14, gap: 10 },
  illusCircle: { width: 96, height: 96, borderRadius: 48, backgroundColor: '#FFF0DC', alignItems: 'center', justifyContent: 'center' },
  bigTitle: { fontSize: 22, fontWeight: '800', color: COLORS.textPrimary, textAlign: 'center' },
  subText: { fontSize: 13, color: COLORS.textSecondary, textAlign: 'center', paddingHorizontal: 16 },
  primaryBtn: { backgroundColor: COLORS.primary, borderRadius: 28, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  primaryBtnText: { color: COLORS.white, fontSize: 15, fontWeight: '800' },
  secondaryBtn: { backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border, borderRadius: 28, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  secondaryBtnText: { color: COLORS.navy, fontSize: 15, fontWeight: '800' },
  offerCard: { backgroundColor: COLORS.white, borderRadius: 18, padding: 16, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center', gap: 6 },
  offerCode: { fontSize: 12, fontWeight: '800', color: COLORS.primary, backgroundColor: '#FFF0DC', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12 },
  offerTitle: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary },
  tipsCard: { backgroundColor: COLORS.white, borderRadius: 20, padding: 16, borderWidth: 1, borderColor: COLORS.border, gap: 12 },
  tipRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  tipText: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },
});
