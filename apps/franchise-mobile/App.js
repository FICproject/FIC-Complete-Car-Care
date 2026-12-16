import React, { useState, useEffect } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  BackHandler,
  Modal,
  Alert,
} from 'react-native';
import { Home, Calendar, Users, Wallet, User } from 'lucide-react-native';
import { COLORS } from './src/theme/colors';
import { initPushNotifications } from './src/services/pushNotificationService';
import { FranchiseDialog } from './src/components/FranchiseDialog';
import {
  FranchiseSplashScreen,
  FranchiseLoginScreen,
  FranchiseRegisterScreen,
} from './src/screens/FranchiseSplashAndAuth';
import FranchiseDashboardScreen from './src/screens/FranchiseDashboardScreen';
import FranchiseSidebarDrawer from './src/components/FranchiseSidebarDrawer';
import FranchiseStoreScreen from './src/screens/FranchiseStoreScreen';
import {
  FranchiseEmergencyScreen,
  FranchiseVehiclesScreen,
  FranchiseCustomersScreen,
  FranchiseReportsScreen,
  FranchiseNotificationsScreen,
  FranchiseSettingsScreen,
} from './src/screens/FranchiseDedicatedScreens';
import {
  FranchiseBookingsScreen,
  FranchiseTechniciansScreen,
  FranchiseRevenueScreen,
} from './src/screens/FranchiseOperationsScreens';
import FranchiseProfileScreen from './src/screens/FranchiseProfileScreen';

const MAIN_SCREENS = ['Home', 'Bookings', 'Technicians', 'Revenue', 'Profile', 'Login'];

export default function App() {
  const [screen, setScreen] = useState('Splash');
  const [history, setHistory] = useState([]);
  const [user, setUser] = useState(null);
  const [exitModalVisible, setExitModalVisible] = useState(false);
  const [logoutModalVisible, setLogoutModalVisible] = useState(false);
  const [appDialog, setAppDialog] = useState({ visible: false, title: '', message: '', type: 'info' });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notifications, setNotifications] = useState([
    { id: 'N1', title: 'New Booking #CCCP9042', desc: 'Battery Jump Start requested by Priya Nair', time: '5 mins ago', read: false, target: 'Bookings' },
    { id: 'N2', title: 'Low Stock Alert', desc: 'OEM Oil Filter stock is below 5 units', time: '1 hr ago', read: false, target: 'Inventory' },
    { id: 'N3', title: 'Payment Received', desc: '₹1,999 settled for #CCCP9040', time: '2 hrs ago', read: true, target: 'Revenue' },
  ]);
  const markAllRead = () => setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  const markRead = (id) => setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));

  const [bookings, setBookings] = useState([
    {
      id: 'CCCP9041',
      service: 'Periodic Maintenance',
      customer: 'Arun Sharma',
      vehicle: 'KA 01 AB 1234',
      technician: 'Rajesh Kumar',
      amount: '3,999',
      status: 'In Progress',
    },
    {
      id: 'CCCP9042',
      service: 'Battery Jump Start',
      customer: 'Priya Nair',
      vehicle: 'KA 05 MN 9876',
      technician: '',
      amount: '499',
      status: 'Pending',
    },
    {
      id: 'CCCP9043',
      service: 'AC Service',
      customer: 'Vikram Rao',
      vehicle: 'KA 03 CD 5544',
      technician: 'Karthik S',
      amount: '1,999',
      status: 'Completed',
    },
  ]);

  const [technicians, setTechnicians] = useState([
    { id: 't1', name: 'Rajesh Kumar', skills: 'Engine, AC & Roadside', rating: '4.9', available: true },
    { id: 't2', name: 'Karthik S', skills: 'Brakes & Electrical', rating: '4.8', available: true },
    { id: 't3', name: 'Manoj Gowda', skills: 'Detailing & Tyres', rating: '4.7', available: false },
  ]);

  const navigate = (nextScreen, resetHistory = false) => {
    if (resetHistory) {
      setHistory([]);
    } else if (screen !== nextScreen) {
      setHistory((prev) => [...prev, screen]);
    }
    setScreen(nextScreen);
  };

  const goBack = () => {
    if (history.length > 0) {
      const prev = history[history.length - 1];
      setHistory((h) => h.slice(0, -1));
      setScreen(prev);
      return true;
    }
    return false;
  };

  useEffect(() => {
    let cleanup = () => {};
    initPushNotifications((data) => {
      if (data?.screen) navigate(data.screen);
    }).then((fn) => {
      if (typeof fn === 'function') cleanup = fn;
    });
    return () => cleanup();
  }, []);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (drawerOpen) {
        setDrawerOpen(false);
        return true;
      }
      if (exitModalVisible) {
        setExitModalVisible(false);
        return true;
      }
      if (logoutModalVisible) {
        setLogoutModalVisible(false);
        return true;
      }
      if (screen === 'Splash') {
        BackHandler.exitApp();
        return true;
      }
      if (goBack()) return true;
      setExitModalVisible(true);
      return true;
    });
    return () => sub.remove();
  }, [screen, history, drawerOpen, exitModalVisible, logoutModalVisible]);

  const handleAssignTech = (bookingId) => {
    const online = technicians.find((t) => t.available);
    if (!online) {
      setAppDialog({
        visible: true,
        title: 'No Technician Online',
        message: 'Please mark a technician online first.',
        type: 'error',
      });
      return;
    }
    setBookings((prev) =>
      prev.map((b) => (b.id === bookingId ? { ...b, technician: online.name, status: 'In Progress' } : b))
    );
    setAppDialog({
      visible: true,
      title: 'Technician Assigned',
      message: `${online.name} assigned to #${bookingId}.`,
      type: 'success',
    });
  };

  if (screen === 'Splash') {
    return (
      <>
        <StatusBar barStyle="light-content" backgroundColor={COLORS.accent} />
        <FranchiseSplashScreen onContinue={() => navigate('Login', true)} />
      </>
    );
  }

  if (screen === 'Register') {
    return (
      <>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
        <FranchiseRegisterScreen
          onRegisterSuccess={() => navigate('Login', true)}
          onBackToLogin={() => goBack() || navigate('Login', true)}
        />
      </>
    );
  }

  if (screen === 'Login' || !user) {
    return (
      <>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
        <FranchiseLoginScreen
          onLogin={(u) => {
            setUser(u);
            navigate('Home', true);
          }}
          onRegisterPress={() => navigate('Register')}
        />
      </>
    );
  }

  const showBottomNav = Boolean(user) && !drawerOpen && !['Splash', 'Login', 'Register'].includes(screen);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.white} />

      <View style={{ flex: 1 }}>
        {screen === 'Home' && (
          <FranchiseDashboardScreen
            onOpenMenu={() => setDrawerOpen(true)}
            notifications={notifications}
            onMarkAllRead={markAllRead}
            onMarkRead={markRead}
            user={user}
            bookings={bookings}
            technicians={technicians}
            onNavigate={(next) => navigate(next)}
          />
        )}
        {screen === 'Bookings' && (
          <FranchiseBookingsScreen bookings={bookings} onAssignTech={handleAssignTech} />
        )}
        {screen === 'Technicians' && (
          <FranchiseTechniciansScreen
            technicians={technicians}
            onToggleTech={(id) =>
              setTechnicians((prev) => prev.map((t) => (t.id === id ? { ...t, available: !t.available } : t)))
            }
          />
        )}
        {screen === 'Revenue' && <FranchiseRevenueScreen />}
        {screen === 'Profile' && (
          <FranchiseProfileScreen user={user} onLogout={() => setLogoutModalVisible(true)} />
        )}
        {screen === 'EmergencyBookings' && <FranchiseEmergencyScreen bookings={bookings} onBack={() => navigate('Home')} />}
        {screen === 'Vehicles' && <FranchiseVehiclesScreen bookings={bookings} onBack={() => navigate('Home')} />}
        {screen === 'Customers' && <FranchiseCustomersScreen bookings={bookings} onBack={() => navigate('Home')} />}
        {screen === 'Inventory' && <FranchiseStoreScreen user={user} onBack={() => navigate('Home')} />}
        {screen === 'Reports' && <FranchiseReportsScreen bookings={bookings} onBack={() => navigate('Home')} />}
        {screen === 'Notifications' && (
          <FranchiseNotificationsScreen
            notifications={notifications}
            onMarkAllRead={markAllRead}
            onMarkRead={markRead}
            onBack={() => navigate('Home')}
          />
        )}
        {screen === 'Settings' && <FranchiseSettingsScreen onBack={() => navigate('Home')} />}
      </View>

      {showBottomNav && (
        <View style={styles.bottomNav}>
          {[
            { id: 'Home', label: 'Home', icon: Home },
            { id: 'Bookings', label: 'Bookings', icon: Calendar },
            { id: 'Technicians', label: 'Techs', icon: Users },
            { id: 'Revenue', label: 'Revenue', icon: Wallet },
            { id: 'Profile', label: 'Profile', icon: User },
          ].map((t) => {
            const Icon = t.icon;
            const active = screen === t.id;
            return (
              <TouchableOpacity
                key={t.id}
                style={[styles.navItem, active && styles.navItemActive]}
                onPress={() => navigate(t.id)}
              >
                <Icon size={19} color={active ? COLORS.white : '#64748B'} strokeWidth={1.9} />
                <Text style={[styles.navLabel, active && styles.navLabelActive]} numberOfLines={1}>
                  {t.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      <Modal visible={exitModalVisible} transparent animationType="fade" onRequestClose={() => setExitModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Exit Application?</Text>
            <Text style={styles.modalMessage}>Are you sure you want to exit the Franchise Owner App?</Text>
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setExitModalVisible(false)}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalConfirmBtn}
                onPress={() => {
                  setExitModalVisible(false);
                  BackHandler.exitApp();
                }}
              >
                <Text style={styles.modalConfirmText}>Exit</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={logoutModalVisible} transparent animationType="fade" onRequestClose={() => setLogoutModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Logout?</Text>
            <Text style={styles.modalMessage}>Are you sure you want to logout from your franchise account?</Text>
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setLogoutModalVisible(false)}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalConfirmBtn}
                onPress={() => {
                  setLogoutModalVisible(false);
                  setUser(null);
                  navigate('Login', true);
                }}
              >
                <Text style={styles.modalConfirmText}>Logout</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      <FranchiseSidebarDrawer
        visible={drawerOpen}
        user={user}
        activeScreen={screen}
        onClose={() => setDrawerOpen(false)}
        onSelectScreen={(target) => navigate(target)}
        onLogout={() => {
          setUser(null);
          navigate('Login');
        }}
      />
      <FranchiseDialog
        visible={appDialog.visible}
        title={appDialog.title}
        message={appDialog.message}
        type={appDialog.type}
        onConfirm={() => setAppDialog((d) => ({ ...d, visible: false }))}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  bottomNav: {
    position: 'absolute',
    bottom: 14,
    left: 14,
    right: 14,
    backgroundColor: COLORS.white,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 10,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    elevation: 10,
  },
  navItem: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
  navItemActive: { backgroundColor: COLORS.primary, paddingHorizontal: 14 },
  navLabel: { fontSize: 10, color: '#64748B', marginTop: 2, fontWeight: '600' },
  navLabelActive: { color: COLORS.white, fontWeight: '800' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.45)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  modalCard: { width: '100%', backgroundColor: COLORS.white, borderRadius: 24, padding: 22, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border },
  modalTitle: { fontSize: 19, fontWeight: '800', color: COLORS.textPrimary, textAlign: 'center' },
  modalMessage: { fontSize: 13, color: COLORS.textSecondary, textAlign: 'center', marginTop: 6, marginBottom: 20, lineHeight: 19 },
  modalActions: { flexDirection: 'row', gap: 12, width: '100%' },
  modalCancelBtn: { flex: 1, borderRadius: 22, paddingVertical: 12, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.background },
  modalCancelText: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary },
  modalConfirmBtn: { flex: 1, borderRadius: 22, paddingVertical: 12, alignItems: 'center', backgroundColor: COLORS.primary },
  modalConfirmText: { fontSize: 14, fontWeight: '800', color: COLORS.white },
});
