import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  ScrollView,
  Image,
  TouchableWithoutFeedback,
  Dimensions,
} from 'react-native';
import {
  Home,
  Wrench,
  Car,
  Calendar,
  ShieldCheck,
  Crown,
  User,
  Settings,
  LogOut,
  X,
  Headphones,
  Bell,
  Navigation,
  CreditCard,
  Siren,
  MapPin,
  Wallet,
  CalendarCheck,
  LayoutDashboard,
} from 'lucide-react-native';
import { COLORS } from '../theme/colors';
import { useTheme } from '../theme/ThemeContext';

const DRAWER_WIDTH = Math.min(300, Math.round(Dimensions.get('window').width * 0.8));

const SCROLL_MENU_ITEMS = [
  { id: 'Home', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'Services', label: 'Services', icon: Wrench },
  { id: 'ServiceCenters', label: 'Service Centers', icon: MapPin },
  { id: 'EmergencyAssistance', label: 'Emergency Assistance', icon: Siren, isEmergency: true },
  { id: 'Bookings', label: 'Bookings', icon: CalendarCheck },
  { id: 'MyVehicle', label: 'My Vehicles', icon: Car },
  { id: 'Insurance', label: 'Insurance', icon: ShieldCheck },
  { id: 'MembershipPlans', label: 'Membership Plans', icon: Crown },
  { id: 'Notifications', label: 'Notifications', icon: Bell },
  { id: 'PaymentHistory', label: 'Payment History', icon: Wallet },
  { id: 'HelpSupport', label: 'Help & Support', icon: Headphones },
  { id: 'Profile', label: 'Profile', icon: User },
  { id: 'Settings', label: 'Settings', icon: Settings },
];

export default function SidebarDrawer({
  visible,
  user,
  activeScreen,
  onClose,
  onSelectScreen,
  onLogout,
}) {
  const slideAnim = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
  const { theme } = useTheme();

  useEffect(() => {
    Animated.timing(slideAnim, {
      toValue: visible ? 0 : -DRAWER_WIDTH,
      duration: 240,
      useNativeDriver: true,
    }).start();
  }, [visible, slideAnim]);

  if (!visible) return null;

  return (
    <View style={styles.overlayWrap}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.backdrop} />
      </TouchableWithoutFeedback>

      <Animated.View
        style={[
          styles.drawer,
          { width: DRAWER_WIDTH, backgroundColor: theme.card, transform: [{ translateX: slideAnim }] },
        ]}
      >
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <View style={styles.brandRow}>
              <Image source={{ uri: 'cccp_logo' }} style={styles.logo} />
              <View>
                <Text style={styles.brandName}>CCCP</Text>
                <Text style={styles.brandTag}>Care • Connect • Assist</Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <X size={20} color={COLORS.textSecondary} strokeWidth={2} />
            </TouchableOpacity>
          </View>

          <View style={styles.profileBox}>
            <View style={styles.avatar}>
              <User size={22} color={COLORS.navy} strokeWidth={1.75} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.userName}>{user?.name || 'Customer'}</Text>
              <Text style={styles.userMobile}>{user?.mobile || '+91 98765 43210'}</Text>
            </View>
          </View>
        </View>

        <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.menuList} showsVerticalScrollIndicator={false}>
          {SCROLL_MENU_ITEMS.map((item) => {
            const Icon = item.icon;
            const targetScreen = item.target || item.id;
            const isActive = activeScreen === targetScreen;

            if (item.isEmergency) {
              return (
                <TouchableOpacity
                  key={item.id}
                  style={styles.emergencyItem}
                  onPress={() => {
                    onClose();
                    onSelectScreen(targetScreen);
                  }}
                >
                  <Icon size={20} color={COLORS.white} strokeWidth={2} />
                  <Text style={styles.emergencyText}>{item.label}</Text>
                </TouchableOpacity>
              );
            }

            return (
              <TouchableOpacity
                key={item.id}
                style={[styles.menuItem, isActive && styles.menuItemActive]}
                onPress={() => {
                  onClose();
                  onSelectScreen(targetScreen);
                }}
              >
                <Icon
                  size={19}
                  color={isActive ? COLORS.primary : COLORS.textSecondary}
                  strokeWidth={1.75}
                />
                <Text style={[styles.menuText, isActive && styles.menuTextActive]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View style={styles.logoutFooter}>
          <TouchableOpacity
            style={styles.logoutBtn}
            onPress={() => {
              onClose();
              onLogout();
            }}
          >
            <LogOut size={19} color={COLORS.emergency} strokeWidth={1.75} />
            <Text style={[styles.menuText, { color: COLORS.emergency, fontWeight: '700' }]}>
              Logout
            </Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlayWrap: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 100,
    flexDirection: 'row',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(27, 45, 79, 0.45)',
  },
  drawer: {
    height: '100%',
    backgroundColor: COLORS.white,
    borderRightWidth: 1,
    borderRightColor: COLORS.border,
    elevation: 16,
  },
  header: {
    backgroundColor: COLORS.background,
    paddingTop: 18,
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logo: { width: 34, height: 34, resizeMode: 'contain' },
  brandName: { fontSize: 17, fontWeight: '900', color: COLORS.navy, lineHeight: 19 },
  brandTag: { fontSize: 9, fontWeight: '700', color: COLORS.navy },
  closeBtn: { padding: 4 },
  profileBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.white,
    padding: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFF0DC',
    borderWidth: 1,
    borderColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userName: { fontSize: 14, fontWeight: '800', color: COLORS.textPrimary },
  userMobile: { fontSize: 11, color: COLORS.textSecondary, marginTop: 1 },
  menuList: { padding: 12, gap: 6, paddingBottom: 28 },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 12,
  },
  menuItemActive: {
    backgroundColor: '#FFF5E8',
  },
  menuText: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },
  menuTextActive: { color: COLORS.primary, fontWeight: '800' },
  emergencyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: COLORS.emergency,
    marginVertical: 4,
  },
  emergencyText: { fontSize: 14, fontWeight: '800', color: COLORS.white },
  logoutFooter: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: COLORS.white,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 12,
  },
});
