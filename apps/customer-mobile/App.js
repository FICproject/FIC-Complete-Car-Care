import React, { useState, useEffect } from 'react';
import { SafeAreaView, View, Text, TouchableOpacity, StyleSheet, StatusBar, BackHandler, Modal, Image, PermissionsAndroid, Platform } from 'react-native';
import { Home, Wrench, MapPin, Calendar, User } from 'lucide-react-native';
import { COLORS } from './src/theme/colors';
import {
  SplashScreen,
  LoginScreen,
  RegisterScreen,
  ForgotPasswordScreen,
  OtpVerificationScreen,
  ResetPasswordScreen,
} from './src/screens/SplashAndAuthScreens';
import DashboardScreen from './src/screens/DashboardScreen';
import { TowingServiceScreen, LiveTrackingScreen, ServiceRequestScreen } from './src/screens/ServiceAndTrackingScreens';
import { MyBookingsScreen, NotificationsScreen } from './src/screens/BookingsAndNotificationsScreens';
import ServiceCentersScreen from './src/screens/ServiceCentersScreen';
import {
  ProfileScreen,
  HelpSupportScreen,
  OffersRewardsScreen,
  SafetyTipsScreen,
} from './src/screens/ProfileAndSupportScreens';

export default function App() {
  const [screen, setScreen] = useState('Splash');
  const [history, setHistory] = useState([]);
  const [user, setUser] = useState(null);
  const [resetContact, setResetContact] = useState('');
  const [exitModalVisible, setExitModalVisible] = useState(false);
  const [logoutModalVisible, setLogoutModalVisible] = useState(false);

  const MAIN_SCREENS = ['Home', 'ServiceRequest', 'ServiceCenters', 'Bookings', 'Profile', 'Login'];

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
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (screen === 'Splash') {
        BackHandler.exitApp();
        return true;
      }
      if (MAIN_SCREENS.includes(screen)) {
        setExitModalVisible(true);
        return true;
      }
      if (goBack()) {
        return true;
      }
      setExitModalVisible(true);
      return true;
    });
    if (Platform.OS === 'android' && Platform.Version >= 33) {
      PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS).catch(() => {});
    }
    return () => subscription.remove();
  }, [screen, history]);

  const [bookings, setBookings] = useState([
    {
      id: 'CCCP12345',
      service: 'Towing Service',
      date: 'Dec 09, 2026',
      time: '10:30 AM',
      eta: 'On the Way • ETA 12 min',
      status: 'Active',
    },
    {
      id: 'CCCP12344',
      service: 'Fuel Delivery',
      date: 'Dec 08, 2026',
      time: '04:25 PM',
      eta: 'Delivered',
      status: 'Completed',
    },
  ]);

  const [notifications, setNotifications] = useState([
    { id: 'n1', type: 'emergency', title: 'Emergency Assistance', message: 'Nearby technician is on the way.', time: '2 min ago', read: false },
    { id: 'n2', type: 'booking', title: 'Booking Confirmed', message: 'Your booking #CCCP12345 has been confirmed.', time: '1 hour ago', read: false },
    { id: 'n3', type: 'done', title: 'Service Completed', message: 'Your service has been completed successfully.', time: '1 day ago', read: true },
    { id: 'n4', type: 'offer', title: 'Special Offer', message: 'Get 20% off on next service!', time: '2 days ago', read: true },
  ]);

  if (screen === 'Splash') {
    return (
      <>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
        <SplashScreen onContinue={() => setScreen('Login')} />
      </>
    );
  }

  if (screen === 'Register') {
    return (
      <>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
        <RegisterScreen
          onRegisterSuccess={() => navigate('Login', true)}
          onLoginPress={() => goBack() || navigate('Login', true)}
        />
      </>
    );
  }

  if (screen === 'ForgotPassword') {
    return (
      <>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
        <ForgotPasswordScreen
          onSendOtp={(contact) => {
            setResetContact(contact);
            navigate('OtpVerify');
          }}
          onBackToLogin={() => navigate('Login', true)}
        />
      </>
    );
  }

  if (screen === 'OtpVerify') {
    return (
      <>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
        <OtpVerificationScreen
          contact={resetContact}
          onVerifyOtp={() => navigate('ResetPassword')}
          onBackToLogin={() => navigate('Login', true)}
        />
      </>
    );
  }

  if (screen === 'ResetPassword') {
    return (
      <>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
        <ResetPasswordScreen
          onResetSuccess={() => navigate('Login', true)}
          onBackToLogin={() => navigate('Login', true)}
        />
      </>
    );
  }

  if (screen === 'Login' || !user) {
    return (
      <>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
        <LoginScreen
          onLogin={(u) => {
            setUser(u);
            navigate('Home', true);
          }}
          onRegisterPress={() => navigate('Register')}
          onForgotPasswordPress={() => navigate('ForgotPassword')}
        />
      </>
    );
  }

  const unreadCount = notifications.filter((n) => !n.read).length;
  const activeBooking = bookings.find((b) => b.status === 'Active');
  const showBottomNav = ['Home', 'ServiceRequest', 'ServiceCenters', 'Bookings', 'Profile'].includes(screen);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.white} />

      <View style={{ flex: 1 }}>
        {screen === 'Home' && (
          <DashboardScreen
            user={user}
            unreadCount={unreadCount}
            activeBooking={activeBooking}
            onNavigate={(next) => navigate(next)}
          />
        )}
        {screen === 'TowingService' && (
          <TowingServiceScreen
            onBack={() => goBack() || navigate('Home', true)}
            onRequestTowing={() => navigate('ServiceRequest')}
          />
        )}
        {screen === 'ServiceRequest' && (
          <ServiceRequestScreen
            onBack={() => goBack() || navigate('Home', true)}
            onConfirm={(serviceName) => {
              const newId = `CCCP${Math.floor(10000 + Math.random() * 90000)}`;
              setBookings((prev) => [
                { id: newId, service: serviceName, date: 'Today', time: 'Now', eta: 'On the Way • ETA 15 min', status: 'Active' },
                ...prev,
              ]);
              navigate('LiveTracking');
            }}
          />
        )}
        {screen === 'LiveTracking' && (
          <LiveTrackingScreen onBack={() => goBack() || navigate('Home', true)} />
        )}
        {screen === 'Bookings' && (
          <MyBookingsScreen
            bookings={bookings}
            onBack={() => navigate('Home', true)}
            onTrack={() => navigate('LiveTracking')}
          />
        )}
        {screen === 'ServiceCenters' && (
          <ServiceCentersScreen onBack={() => navigate('Home', true)} />
        )}
        {screen === 'Notifications' && (
          <NotificationsScreen
            notifications={notifications}
            onBack={() => goBack() || navigate('Home', true)}
            onMarkRead={(id) =>
              setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)))
            }
          />
        )}
        {screen === 'Profile' && (
          <ProfileScreen
            user={user}
            onBack={() => navigate('Home', true)}
            onNavigate={(next) => navigate(next)}
            onLogout={() => setLogoutModalVisible(true)}
          />
        )}
        {screen === 'HelpSupport' && <HelpSupportScreen onBack={() => goBack() || navigate('Home', true)} />}
        {screen === 'OffersRewards' && <OffersRewardsScreen onBack={() => goBack() || navigate('Home', true)} />}
        {screen === 'SafetyTips' && <SafetyTipsScreen onBack={() => goBack() || navigate('Home', true)} />}
      </View>

      {showBottomNav && (
        <View style={styles.bottomNav}>
          {[
            { id: 'Home', label: 'Home', icon: Home },
            { id: 'ServiceRequest', label: 'Service', icon: Wrench },
            { id: 'ServiceCenters', label: 'Service Centers', icon: MapPin },
            { id: 'Bookings', label: 'Bookings', icon: Calendar },
            { id: 'Profile', label: 'Profile', icon: User },
          ].map((t) => {
            const Icon = t.icon;
            const active = screen === t.id;
            return (
              <TouchableOpacity key={t.id} style={styles.navItem} onPress={() => navigate(t.id, true)}>
                <Icon size={20} color={active ? COLORS.primary : COLORS.textSecondary} strokeWidth={1.75} />
                <Text style={[styles.navLabel, active && styles.navLabelActive]}>{t.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      <Modal visible={exitModalVisible} transparent animationType="fade" onRequestClose={() => setExitModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Image source={{ uri: 'cccp_logo' }} style={styles.modalLogo} />
            <Text style={styles.modalTitle}>Exit CCCP App?</Text>
            <Text style={styles.modalMessage}>Are you sure you want to exit the application?</Text>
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
                <Text style={styles.modalConfirmText}>Exit App</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={logoutModalVisible} transparent animationType="fade" onRequestClose={() => setLogoutModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Image source={{ uri: 'cccp_logo' }} style={styles.modalLogo} />
            <Text style={styles.modalTitle}>Logout?</Text>
            <Text style={styles.modalMessage}>Are you sure you want to logout from your CCCP account?</Text>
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  bottomNav: { height: 62, backgroundColor: COLORS.white, borderTopWidth: 1, borderTopColor: COLORS.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around' },
  navItem: { alignItems: 'center', justifyContent: 'center' },
  navLabel: { fontSize: 10, color: COLORS.textSecondary, marginTop: 3, fontWeight: '600' },
  navLabelActive: { color: COLORS.primary, fontWeight: '800' },
  navBadge: { position: 'absolute', top: -4, right: -8, backgroundColor: COLORS.emergency, borderRadius: 8, minWidth: 15, height: 15, alignItems: 'center', justifyContent: 'center' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(27, 45, 79, 0.45)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  modalCard: { width: '100%', backgroundColor: COLORS.card, borderRadius: 24, padding: 22, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border },
  modalLogo: { width: 52, height: 52, resizeMode: 'contain', marginBottom: 10 },
  modalTitle: { fontSize: 19, fontWeight: '800', color: COLORS.navy, textAlign: 'center' },
  modalMessage: { fontSize: 13, color: COLORS.textSecondary, textAlign: 'center', marginTop: 6, marginBottom: 20, lineHeight: 19 },
  modalActions: { flexDirection: 'row', gap: 12, width: '100%' },
  modalCancelBtn: { flex: 1, borderRadius: 22, paddingVertical: 12, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.background },
  modalCancelText: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary },
  modalConfirmBtn: { flex: 1, borderRadius: 22, paddingVertical: 12, alignItems: 'center', backgroundColor: COLORS.primary },
  modalConfirmText: { fontSize: 14, fontWeight: '800', color: COLORS.white },
  navBadgeText: { color: COLORS.white, fontSize: 9, fontWeight: '800' },
});
