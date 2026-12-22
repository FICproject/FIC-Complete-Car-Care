import React, { useState, useRef, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Modal, Animated } from 'react-native';
import { Building2, Bell, ShieldCheck, HelpCircle, Headphones, LogOut, ChevronRight, X } from 'lucide-react-native';
import { COLORS } from '../theme/colors';

export default function FranchiseProfileScreen({ user, onLogout }) {
  const [popup, setPopup] = useState(null);
  const scaleAnim = useRef(new Animated.Value(0.92)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (popup) {
      scaleAnim.setValue(0.92);
      opacityAnim.setValue(0);
      Animated.parallel([
        Animated.timing(opacityAnim, { toValue: 1, duration: 180, useNativeDriver: true }),
        Animated.spring(scaleAnim, { toValue: 1, friction: 7, useNativeDriver: true }),
      ]).start();
    }
  }, [popup, scaleAnim, opacityAnim]);

  const menu = [
    {
      label: 'Center Notifications',
      icon: Bell,
      action: () =>
        setPopup({
          title: 'Center Notifications',
          message: `Push notifications and booking alerts are currently active for ${user?.shopName || 'your service center'}.`,
          icon: Bell,
          showCancel: false,
        }),
    },
    {
      label: 'Service Center License',
      icon: ShieldCheck,
      action: () =>
        setPopup({
          title: 'Service Center License',
          message: `License ID: ${user?.franchiseCode || user?.franchiseId || 'Pending'}\nStatus: ${user?.kycStatus === 'verified' ? 'Active & Verified' : (user?.kycStatus || 'Pending')}\nCity: ${user?.city || '—'}`,
          icon: ShieldCheck,
          showCancel: false,
        }),
    },
    {
      label: 'Franchise Support',
      icon: HelpCircle,
      action: () =>
        setPopup({
          title: 'Franchise Support',
          message: 'Need assistance? Contact CCCP Franchise Helpdesk:\nPhone: +91 80 4567 8900\nEmail: support@cccpfranchise.in',
          icon: Headphones,
          showCancel: true,
        }),
    },
  ];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Franchise Profile</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Building2 size={28} color={COLORS.primary} strokeWidth={1.9} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{user?.shopName || user?.franchiseName || 'CCCP Service Center'}</Text>
            <Text style={styles.sub}>Owner: {user?.name || '—'}</Text>
            <Text style={styles.sub}>{user?.phone || user?.mobile ? `+91 ${user.phone || user.mobile}` : user?.email || ''}</Text>
          </View>
        </View>

        <View style={styles.menuCard}>
          {menu.map((m, idx) => {
            const Icon = m.icon;
            return (
              <TouchableOpacity
                key={m.label}
                style={[styles.menuRow, idx < menu.length - 1 && styles.divider]}
                onPress={m.action}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Icon size={18} color={COLORS.primary} strokeWidth={1.85} />
                  <Text style={styles.menuText}>{m.label}</Text>
                </View>
                <ChevronRight size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
              </TouchableOpacity>
            );
          })}
        </View>

        <TouchableOpacity style={styles.logoutBtn} onPress={onLogout}>
          <LogOut size={18} color={COLORS.emergency} strokeWidth={1.85} />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </ScrollView>

      <Modal visible={Boolean(popup)} transparent animationType="none" onRequestClose={() => setPopup(null)}>
        <View style={styles.popupOverlay}>
          <Animated.View style={[styles.popupCard, { opacity: opacityAnim, transform: [{ scale: scaleAnim }] }]}>
            <TouchableOpacity style={styles.popupCloseBtn} onPress={() => setPopup(null)} activeOpacity={0.7}>
              <X size={18} color={COLORS.textSecondary} strokeWidth={2} />
            </TouchableOpacity>

            {popup ? (
              <>
                <View style={styles.popupIconWrap}>
                  <popup.icon size={26} color="#DC2626" strokeWidth={1.75} />
                </View>
                <Text style={styles.popupTitle}>{popup.title}</Text>
                <Text style={styles.popupMessage}>{popup.message}</Text>

                <View style={styles.popupActions}>
                  {popup.showCancel ? (
                    <TouchableOpacity style={styles.popupCancelBtn} onPress={() => setPopup(null)} activeOpacity={0.8}>
                      <Text style={styles.popupCancelText}>Close</Text>
                    </TouchableOpacity>
                  ) : null}
                  <TouchableOpacity
                    style={[styles.popupOkBtn, !popup.showCancel && { flex: 1 }]}
                    onPress={() => setPopup(null)}
                    activeOpacity={0.85}
                  >
                    <Text style={styles.popupOkText}>OK</Text>
                  </TouchableOpacity>
                </View>
              </>
            ) : null}
          </Animated.View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { backgroundColor: COLORS.white, paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  headerTitle: { fontSize: 20, fontWeight: '900', color: COLORS.textPrimary },
  scroll: { padding: 16, gap: 14, paddingBottom: 100 },
  profileCard: { backgroundColor: COLORS.white, borderRadius: 20, padding: 16, borderWidth: 1, borderColor: COLORS.border, flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 54, height: 54, borderRadius: 18, backgroundColor: '#FFF7ED', borderWidth: 1.5, borderColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 16, fontWeight: '800', color: COLORS.textPrimary },
  sub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 1 },
  menuCard: { backgroundColor: COLORS.white, borderRadius: 18, borderWidth: 1, borderColor: COLORS.border },
  menuRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14 },
  divider: { borderBottomWidth: 1, borderBottomColor: COLORS.border },
  menuText: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary },
  logoutBtn: { backgroundColor: COLORS.white, borderRadius: 18, padding: 14, borderWidth: 1, borderColor: '#FECACA', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  logoutText: { fontSize: 14, fontWeight: '800', color: COLORS.emergency },
  popupOverlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.55)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  popupCard: { width: '100%', maxWidth: 360, backgroundColor: COLORS.white, borderRadius: 22, padding: 22, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border, elevation: 8, shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 12, shadowOffset: { width: 0, height: 6 } },
  popupCloseBtn: { position: 'absolute', top: 14, right: 14, padding: 4 },
  popupIconWrap: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#FEF2F2', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  popupTitle: { fontSize: 18, fontWeight: '800', color: '#DC2626', textAlign: 'center' },
  popupMessage: { fontSize: 14, color: COLORS.textPrimary, textAlign: 'center', marginTop: 8, lineHeight: 20 },
  popupActions: { flexDirection: 'row', gap: 10, marginTop: 20, width: '100%' },
  popupCancelBtn: { flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: COLORS.background, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center' },
  popupCancelText: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary },
  popupOkBtn: { flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: '#DC2626', alignItems: 'center' },
  popupOkText: { fontSize: 14, fontWeight: '800', color: COLORS.white },
});
