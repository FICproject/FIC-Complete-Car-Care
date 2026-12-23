import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  BackHandler,
  Modal,
  TextInput,
  AppState,
} from 'react-native';
import { Home, Calendar, Users, Wallet, User } from 'lucide-react-native';
import { COLORS } from './src/theme/colors';
import {
  initPushNotifications,
  syncPushTokenWithBackend,
  unregisterDeviceToken,
} from './src/services/pushNotificationService';
import {
  setOnUnauthorized,
  loadStoredSession,
  fetchProfileApi,
  buildMobileUser,
  logoutFranchiseApi,
  fetchDashboardApi,
  fetchBookingsApi,
  fetchTechniciansApi,
  fetchEmergencyBookingsApi,
  fetchInventoryApi,
  fetchSettlementsApi,
  fetchReportsApi,
  fetchNotificationsApi,
  acceptBookingApi,
  rejectBookingApi,
  assignTechnicianApi,
  updateTechnicianApi,
  updateEmergencyStatusApi,
  markNotificationReadApi,
  markAllNotificationsReadApi,
} from './src/services/api';
import { franchiseRealtime } from './src/services/realtime';
import { FranchiseDialog } from './src/components/FranchiseDialog';
import {
  FranchiseSplashScreen,
  FranchiseLoginScreen,
  FranchiseRegisterScreen,
} from './src/screens/FranchiseSplashAndAuth';
import FranchiseDashboardScreen from './src/screens/FranchiseDashboardScreen';
import FranchiseSidebarDrawer from './src/components/FranchiseSidebarDrawer';
import FranchiseStoreScreen from './src/screens/FranchiseStoreScreen';
import ServiceManagementScreen from './src/screens/ServiceManagementScreen';
import {
  FranchiseEmergencyScreen,
  FranchiseVehiclesScreen,
  FranchiseCustomersScreen,
  FranchiseInventoryScreen,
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

const LIVE_SYNC_EVENTS = [
  'booking:created',
  'booking:updated',
  'booking:accepted',
  'booking:rejected',
  'booking:cancelled',
  'job:assigned',
  'job:accepted',
  'job:started',
  'job:updated',
  'job:completed',
  'job:status_changed',
  'emergency:created',
  'emergency:assigned',
  'emergency:updated',
  'service:updated',
  'inventory:updated',
  'order:created',
  'order:updated',
  'payment:completed',
  'payout:updated',
  'franchise:updated',
  'technician:updated',
  'notification:created',
];

export default function App() {
  const [screen, setScreen] = useState('Splash');
  const [history, setHistory] = useState([]);
  const [user, setUser] = useState(null);
  const [exitModalVisible, setExitModalVisible] = useState(false);
  const [logoutModalVisible, setLogoutModalVisible] = useState(false);
  const [rejectModal, setRejectModal] = useState({ visible: false, bookingId: '', code: '', reason: '' });
  const [appDialog, setAppDialog] = useState({ visible: false, title: '', message: '', type: 'info' });
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [notifications, setNotifications] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [emergencies, setEmergencies] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [settlements, setSettlements] = useState([]);
  const [dashboardKpis, setDashboardKpis] = useState(null);
  const [reports, setReports] = useState(null);

  const refreshTimerRef = useRef(null);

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

  const clearSessionState = useCallback(() => {
    franchiseRealtime.disconnect();
    setUser(null);
    setNotifications([]);
    setBookings([]);
    setTechnicians([]);
    setEmergencies([]);
    setInventory([]);
    setSettlements([]);
    setDashboardKpis(null);
    setReports(null);
  }, []);

  const refreshLiveData = useCallback(async () => {
    const [
      dashRes,
      bkRes,
      techRes,
      emgRes,
      invRes,
      settleRes,
      repRes,
      notifRes,
    ] = await Promise.allSettled([
      fetchDashboardApi(),
      fetchBookingsApi(),
      fetchTechniciansApi(),
      fetchEmergencyBookingsApi(),
      fetchInventoryApi(),
      fetchSettlementsApi(),
      fetchReportsApi(),
      fetchNotificationsApi(),
    ]);

    if (dashRes.status === 'fulfilled' && dashRes.value?.kpis) {
      setDashboardKpis(dashRes.value.kpis);
    }
    if (bkRes.status === 'fulfilled') {
      setBookings(Array.isArray(bkRes.value) ? bkRes.value : []);
    }
    if (techRes.status === 'fulfilled') {
      setTechnicians(Array.isArray(techRes.value) ? techRes.value : []);
    }
    if (emgRes.status === 'fulfilled') {
      setEmergencies(Array.isArray(emgRes.value) ? emgRes.value : []);
    }
    if (invRes.status === 'fulfilled') {
      setInventory(Array.isArray(invRes.value) ? invRes.value : []);
    }
    if (settleRes.status === 'fulfilled') {
      setSettlements(Array.isArray(settleRes.value) ? settleRes.value : []);
    }
    if (repRes.status === 'fulfilled' && repRes.value) {
      setReports(repRes.value);
    }
    if (notifRes.status === 'fulfilled' && notifRes.value) {
      setNotifications(Array.isArray(notifRes.value.items) ? notifRes.value.items : []);
    }
  }, []);

  const scheduleRefresh = useCallback(() => {
    if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
    refreshTimerRef.current = setTimeout(() => {
      refreshLiveData();
    }, 250);
  }, [refreshLiveData]);

  useEffect(() => {
    setOnUnauthorized(() => {
      logoutFranchiseApi().catch(() => {});
      clearSessionState();
      setHistory([]);
      setScreen('Login');
    });
    return () => setOnUnauthorized(null);
  }, [clearSessionState]);

  useEffect(() => {
    let active = true;
    loadStoredSession()
      .then(async (session) => {
        if (!active || !session?.token) return;
        try {
          const profileData = await fetchProfileApi();
          const u = profileData?.user || session.user;
          const fr = profileData?.franchise || session.franchise;
          if (!u || u.role !== 'franchise_owner') return;
          const kyc = fr?.kycStatus || u?.kycStatus || 'verified';
          if (kyc !== 'verified') return;
          if (!active) return;
          setUser(buildMobileUser(u, fr, session.token));
          setHistory([]);
          setScreen('Home');
        } catch {
          await logoutFranchiseApi().catch(() => {});
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!user?.token) {
      franchiseRealtime.disconnect();
      return undefined;
    }

    refreshLiveData();
    franchiseRealtime.connect(user.token);
    const unsubs = LIVE_SYNC_EVENTS.map((evt) => franchiseRealtime.subscribe(evt, scheduleRefresh));
    const unsubResync = franchiseRealtime.onResync(scheduleRefresh);
    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        franchiseRealtime.connect(user.token);
        scheduleRefresh();
      }
    });

    return () => {
      if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
      unsubs.forEach((fn) => fn());
      unsubResync();
      appStateSub.remove();
    };
  }, [user?.token, refreshLiveData, scheduleRefresh]);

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
    if (user?.token) {
      syncPushTokenWithBackend();
    }
  }, [user?.token]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (drawerOpen) {
        setDrawerOpen(false);
        return true;
      }
      if (rejectModal.visible) {
        setRejectModal({ visible: false, bookingId: '', code: '', reason: '' });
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
  }, [screen, history, drawerOpen, rejectModal.visible, exitModalVisible, logoutModalVisible]);

  const markAllRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    try {
      await markAllNotificationsReadApi();
    } catch {
      refreshLiveData();
    }
  };

  const markRead = async (id) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    try {
      await markNotificationReadApi(id);
    } catch {
      refreshLiveData();
    }
  };

  const handleAcceptBooking = async (bookingId, displayCode) => {
    try {
      await acceptBookingApi(bookingId);
      setAppDialog({
        visible: true,
        title: 'Booking Accepted',
        message: `Booking #${displayCode || bookingId} is now confirmed.`,
        type: 'success',
      });
      await refreshLiveData();
    } catch (err) {
      setAppDialog({
        visible: true,
        title: 'Accept Failed',
        message: err?.message || 'Could not accept booking.',
        type: 'error',
      });
    }
  };

  const openRejectModal = (bookingId, displayCode) => {
    setRejectModal({ visible: true, bookingId, code: displayCode || bookingId, reason: '' });
  };

  const confirmRejectBooking = async () => {
    const trimmed = rejectModal.reason.trim();
    if (trimmed.length < 3) {
      setAppDialog({
        visible: true,
        title: 'Reason Required',
        message: 'Please provide a rejection reason (at least 3 characters).',
        type: 'error',
      });
      return;
    }
    const { bookingId, code } = rejectModal;
    setRejectModal({ visible: false, bookingId: '', code: '', reason: '' });
    try {
      await rejectBookingApi(bookingId, trimmed);
      setAppDialog({
        visible: true,
        title: 'Booking Rejected',
        message: `Booking #${code} has been cancelled and the customer was notified.`,
        type: 'info',
      });
      await refreshLiveData();
    } catch (err) {
      setAppDialog({
        visible: true,
        title: 'Reject Failed',
        message: err?.message || 'Could not reject booking.',
        type: 'error',
      });
    }
  };

  const handleAssignTech = async (bookingId, displayCode) => {
    const online = technicians.find((t) => t.isActive && t.available);
    if (!online) {
      setAppDialog({
        visible: true,
        title: 'No Technician Online',
        message: 'Please mark an active technician online first.',
        type: 'error',
      });
      return;
    }
    try {
      await assignTechnicianApi(bookingId, online.id);
      setAppDialog({
        visible: true,
        title: 'Technician Assigned',
        message: `${online.name} assigned to #${displayCode || bookingId}.`,
        type: 'success',
      });
      await refreshLiveData();
    } catch (err) {
      setAppDialog({
        visible: true,
        title: 'Assignment Failed',
        message: err?.message || 'Could not assign technician.',
        type: 'error',
      });
    }
  };

  const handleToggleTech = async (techId, nextOnDuty) => {
    try {
      await updateTechnicianApi(techId, { isOnDuty: nextOnDuty });
      await refreshLiveData();
    } catch (err) {
      setAppDialog({
        visible: true,
        title: 'Update Failed',
        message: err?.message || 'Could not update technician status.',
        type: 'error',
      });
    }
  };

  const handleAssignEmergency = async (ticketId, displayCode) => {
    const online = technicians.find((t) => t.isActive && t.available);
    if (!online) {
      setAppDialog({
        visible: true,
        title: 'No Technician Online',
        message: 'Please mark an active technician online first.',
        type: 'error',
      });
      return;
    }
    try {
      await updateEmergencyStatusApi(ticketId, {
        status: 'assigned',
        assignedTechId: online.id,
        assignedTechName: online.name,
      });
      setAppDialog({
        visible: true,
        title: 'Emergency Assigned',
        message: `${online.name} dispatched to emergency #${displayCode || ticketId}.`,
        type: 'success',
      });
      await refreshLiveData();
    } catch (err) {
      setAppDialog({
        visible: true,
        title: 'Dispatch Failed',
        message: err?.message || 'Could not assign emergency ticket.',
        type: 'error',
      });
    }
  };

  const handleLogout = async () => {
    setLogoutModalVisible(false);
    await unregisterDeviceToken();
    await logoutFranchiseApi().catch(() => {});
    clearSessionState();
    navigate('Login', true);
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

  const unreadCount = notifications.filter((n) => !n.read).length;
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
            dashboardKpis={dashboardKpis}
            onNavigate={(next) => navigate(next)}
          />
        )}
        {screen === 'Bookings' && (
          <FranchiseBookingsScreen
            bookings={bookings}
            onAcceptBooking={handleAcceptBooking}
            onRejectBooking={openRejectModal}
            onAssignTech={handleAssignTech}
          />
        )}
        {screen === 'Technicians' && (
          <FranchiseTechniciansScreen
            technicians={technicians}
            onToggleTech={handleToggleTech}
          />
        )}
        {screen === 'Revenue' && (
          <FranchiseRevenueScreen
            dashboardKpis={dashboardKpis}
            bookings={bookings}
            settlements={settlements}
          />
        )}
        {screen === 'Profile' && (
          <FranchiseProfileScreen user={user} onLogout={() => setLogoutModalVisible(true)} />
        )}
        {screen === 'EmergencyBookings' && (
          <FranchiseEmergencyScreen
            emergencies={emergencies}
            technicians={technicians}
            onAssignEmergency={handleAssignEmergency}
            onBack={() => navigate('Home')}
          />
        )}
        {screen === 'Vehicles' && <FranchiseVehiclesScreen bookings={bookings} onBack={() => navigate('Home')} />}
        {screen === 'Customers' && <FranchiseCustomersScreen bookings={bookings} onBack={() => navigate('Home')} />}
        {screen === 'Inventory' && <FranchiseStoreScreen user={user} onBack={() => navigate('Home')} />}
        {screen === 'CenterInventory' && <FranchiseInventoryScreen inventory={inventory} onBack={() => navigate('Home')} />}
        {screen === 'ServiceManagement' && (
          <ServiceManagementScreen token={user?.token} onBack={() => navigate('Home')} />
        )}
        {screen === 'Reports' && (
          <FranchiseReportsScreen bookings={bookings} reports={reports} onBack={() => navigate('Home')} />
        )}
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

      <Modal
        visible={rejectModal.visible}
        transparent
        animationType="fade"
        onRequestClose={() => setRejectModal({ visible: false, bookingId: '', code: '', reason: '' })}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Reject Booking #{rejectModal.code}</Text>
            <Text style={styles.modalMessage}>Enter a clear reason to share with the customer.</Text>
            <TextInput
              style={styles.rejectInput}
              value={rejectModal.reason}
              onChangeText={(txt) => setRejectModal((m) => ({ ...m, reason: txt }))}
              placeholder="e.g. Bay unavailable for selected slot"
              placeholderTextColor={COLORS.textSecondary}
              multiline
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setRejectModal({ visible: false, bookingId: '', code: '', reason: '' })}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalConfirmBtn} onPress={confirmRejectBooking}>
                <Text style={styles.modalConfirmText}>Reject</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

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
              <TouchableOpacity style={styles.modalConfirmBtn} onPress={handleLogout}>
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
        unreadCount={unreadCount}
        onClose={() => setDrawerOpen(false)}
        onSelectScreen={(target) => navigate(target)}
        onLogout={handleLogout}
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
  rejectInput: { width: '100%', minHeight: 72, backgroundColor: COLORS.background, borderWidth: 1, borderColor: COLORS.border, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10, fontSize: 13, color: COLORS.textPrimary, textAlignVertical: 'top', marginBottom: 16 },
  modalActions: { flexDirection: 'row', gap: 12, width: '100%' },
  modalCancelBtn: { flex: 1, borderRadius: 22, paddingVertical: 12, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.background },
  modalCancelText: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary },
  modalConfirmBtn: { flex: 1, borderRadius: 22, paddingVertical: 12, alignItems: 'center', backgroundColor: COLORS.primary },
  modalConfirmText: { fontSize: 14, fontWeight: '800', color: COLORS.white },
});
