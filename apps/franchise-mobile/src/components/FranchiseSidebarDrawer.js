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
  LayoutGrid,
  Calendar,
  AlertTriangle,
  Car,
  Users,
  Wrench,
  Package,
  ShoppingBag,
  Wallet,
  BarChart2,
  Bell,
  User,
  Settings,
  LogOut,
  X,
} from 'lucide-react-native';

const DRAWER_WIDTH = Math.min(280, Math.round(Dimensions.get('window').width * 0.78));

const MENU_ITEMS = [
  { id: 'Home', label: 'Dashboard', icon: LayoutGrid, target: 'Home' },
  { id: 'Bookings', label: 'Bookings & Jobs', icon: Calendar, target: 'Bookings' },
  { id: 'EmergencyBookings', label: 'Emergency Bookings', icon: AlertTriangle, target: 'EmergencyBookings' },
  { id: 'Vehicles', label: 'Vehicles', icon: Car, target: 'Vehicles' },
  { id: 'Customers', label: 'Customers', icon: Users, target: 'Customers' },
  { id: 'Technicians', label: 'Technicians', icon: Wrench, target: 'Technicians' },
  { id: 'ServiceManagement', label: 'Service Management', icon: Wrench, target: 'ServiceManagement' },
  { id: 'Inventory', label: 'Franchise Store', icon: ShoppingBag, target: 'Inventory' },
  { id: 'Finance', label: 'Finance', icon: Wallet, target: 'Revenue' },
  { id: 'Reports', label: 'Reports & Analytics', icon: BarChart2, target: 'Reports' },
  { id: 'Notifications', label: 'Notifications', icon: Bell, target: 'Notifications' },
  { id: 'Profile', label: 'Profile', icon: User, target: 'Profile' },
  { id: 'Settings', label: 'Settings', icon: Settings, target: 'Settings' },
];

export default function FranchiseSidebarDrawer({
  visible,
  user,
  unreadCount = 0,
  activeScreen,
  onClose,
  onSelectScreen,
  onLogout,
}) {
  const slideAnim = useRef(new Animated.Value(-DRAWER_WIDTH)).current;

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
          { width: DRAWER_WIDTH, transform: [{ translateX: slideAnim }] },
        ]}
      >
        {/* Top Brand Header */}
        <View style={styles.header}>
          <View style={styles.brandRow}>
            <Image source={{ uri: 'franchise_app_logo' }} style={styles.logo} />
            <View style={{ flex: 1 }}>
              <Text style={styles.brandName} numberOfLines={1}>
                {user?.shopName || user?.franchiseName || 'CCCP Service Center'}
              </Text>
              <Text style={styles.brandCity}>{user?.city || ''}</Text>
            </View>
          </View>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <X size={18} color="#64748B" strokeWidth={2} />
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionLabel}>NAVIGATION</Text>

        <ScrollView style={styles.menuScroll} contentContainerStyle={styles.menuContent} showsVerticalScrollIndicator={false}>
          {MENU_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeScreen === item.id || (item.id === 'Home' && activeScreen === 'Home');
            return (
              <TouchableOpacity
                key={item.id}
                style={[styles.menuItem, isActive && styles.menuItemActive]}
                onPress={() => {
                  onClose();
                  onSelectScreen(item.target);
                }}
              >
                <View style={styles.menuLeft}>
                  <Icon
                    size={18}
                    color={isActive ? '#FFFFFF' : '#334155'}
                    strokeWidth={1.75}
                  />
                  <Text style={[styles.menuText, isActive && styles.menuTextActive]}>
                    {item.label}
                  </Text>
                </View>
                {item.id === 'Notifications' && unreadCount > 0 ? (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{unreadCount}</Text>
                  </View>
                ) : null}
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Bottom Pinned Logout */}
        <View style={styles.footer}>
          <TouchableOpacity
            style={styles.logoutBtn}
            onPress={() => {
              onClose();
              onLogout();
            }}
          >
            <LogOut size={18} color="#FFFFFF" strokeWidth={2} />
            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlayWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 100,
    flexDirection: 'row',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.48)',
  },
  drawer: {
    height: '100%',
    backgroundColor: '#FFFFFF',
    borderRightWidth: 1,
    borderRightColor: '#E2E8F0',
    elevation: 16,
  },
  header: {
    paddingHorizontal: 14,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  logo: { width: 38, height: 38, borderRadius: 19 },
  brandName: { fontSize: 14, fontWeight: '800', color: '#1A2332' },
  brandCity: { fontSize: 12, fontWeight: '700', color: '#EA580C', marginTop: 1 },
  closeBtn: { padding: 4 },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 1,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 6,
  },
  menuScroll: { flex: 1 },
  menuContent: { paddingHorizontal: 12, gap: 4, paddingBottom: 12 },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
  },
  menuItemActive: {
    backgroundColor: '#EA580C',
  },
  menuLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  menuText: { fontSize: 14, fontWeight: '600', color: '#334155' },
  menuTextActive: { color: '#FFFFFF', fontWeight: '700' },
  badge: {
    backgroundColor: '#FFF7ED',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  badgeText: { fontSize: 11, fontWeight: '700', color: '#EA580C' },
  footer: {
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  logoutBtn: {
    backgroundColor: '#DC2626',
    borderRadius: 12,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  logoutText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
});
