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
  AppState,
} from 'react-native';
import { Home, Briefcase, Calendar, Wallet, User } from 'lucide-react-native';
import { COLORS } from './src/theme/colors';
import {
  initPushNotifications,
  syncPushTokenWithBackend,
  unregisterDeviceToken,
} from './src/services/pushNotificationService';
import { resolveNotificationTarget } from './src/shared';
import {
  loadStoredSession,
  saveStoredSession,
  clearStoredSession,
  setOnUnauthorized,
  normalizeUser,
  getProfileApi,
  updateProfileApi,
  changePasswordApi,
  toggleAvailabilityApi,
  fetchBookingsApi,
  fetchEmergencyBookingsApi,
  acceptBookingApi,
  startBookingApi,
  completeBookingApi,
  acceptEmergencyApi,
  completeEmergencyApi,
  fetchEarningsApi,
  fetchNotificationsApi,
  markNotificationReadApi,
  markAllNotificationsReadApi,
} from './src/services/api';
import { realtimeClient } from './src/services/realtime';
import { EVENT_GROUPS } from './src/shared';
import {
  TechSplashScreen,
  TechLoginScreen,
  TechRegisterScreen,
} from './src/screens/TechSplashAndAuth';
import TechDashboardScreen from './src/screens/TechDashboardScreen';
import TechNotificationsScreen from './src/screens/TechNotificationsScreen';
import { TechJobsScreen, TechJobDetailsScreen } from './src/screens/TechJobsScreen';
import {
  TechScheduleScreen,
  TechEarningsScreen,
} from './src/screens/TechScheduleAndEarningsScreen';
import TechProfileScreen from './src/screens/TechProfileScreen';

const MAIN_SCREENS = ['Home', 'Jobs', 'Schedule', 'Earnings', 'Profile', 'Login'];

export default function App() {
  const [screen, setScreen] = useState('Splash');
  const [history, setHistory] = useState([]);
  const [user, setUser] = useState(null);
  const [available, setAvailable] = useState(true);
  const [selectedJobId, setSelectedJobId] = useState(null);
  const [exitModalVisible, setExitModalVisible] = useState(false);
  const [logoutModalVisible, setLogoutModalVisible] = useState(false);
  const [authMessage, setAuthMessage] = useState('');
  const [notifications, setNotifications] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [earnings, setEarnings] = useState([]);
  const [earningsSummary, setEarningsSummary] = useState({
    totalEarned: 0,
    paidAmount: 0,
    pendingAmount: 0,
    completedJobsCount: 0,
    referralTotal: 0,
  });
  const syncInFlightRef = useRef(false);

  const syncAllData = useCallback(async () => {
    if (syncInFlightRef.current) return;
    syncInFlightRef.current = true;
    try {
      const [bookingsRes, emergenciesRes, earningsRes, notifRes] = await Promise.allSettled([
        fetchBookingsApi(),
        fetchEmergencyBookingsApi(),
        fetchEarningsApi(),
        fetchNotificationsApi(),
      ]);

      const mergedJobs = [];
      if (bookingsRes.status === 'fulfilled') mergedJobs.push(...bookingsRes.value);
      if (emergenciesRes.status === 'fulfilled') mergedJobs.push(...emergenciesRes.value);
      if (bookingsRes.status === 'fulfilled' || emergenciesRes.status === 'fulfilled') {
        setJobs(mergedJobs);
      }

      if (earningsRes.status === 'fulfilled') {
        setEarnings(earningsRes.value.items || []);
        setEarningsSummary(earningsRes.value.summary || {
          totalEarned: 0,
          paidAmount: 0,
          pendingAmount: 0,
          completedJobsCount: 0,
          referralTotal: 0,
        });
      }

      if (notifRes.status === 'fulfilled') {
        setNotifications(notifRes.value || []);
      }
    } finally {
      syncInFlightRef.current = false;
    }
  }, []);

  const markAllRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    try {
      await markAllNotificationsReadApi();
    } catch {
      syncAllData();
    }
  };

  const markRead = async (id) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    try {
      await markNotificationReadApi(id);
    } catch {
      syncAllData();
    }
  };

  useEffect(() => {
    setOnUnauthorized((msg) => {
      realtimeClient.disconnect();
      clearStoredSession().catch(() => {});
      setUser(null);
      setJobs([]);
      setEarnings([]);
      setNotifications([]);
      setAuthMessage(msg || 'Your session expired. Please sign in again.');
      setHistory([]);
      setScreen('Login');
    });
    return () => setOnUnauthorized(null);
  }, []);

  useEffect(() => {
    let mounted = true;
    loadStoredSession().then(async ({ token, user: storedUser }) => {
      if (!mounted || !token) return;
      try {
        const res = await getProfileApi();
        const freshUser = normalizeUser(res?.data?.user || storedUser);
        if (!mounted || !freshUser) return;
        setUser(freshUser);
        setAvailable(freshUser.isOnDuty !== false);
        await saveStoredSession(token, freshUser);
        realtimeClient.connect(token);
        await syncAllData();
      } catch {
        if (mounted) {
          await clearStoredSession();
          setUser(null);
        }
      }
    });
    return () => {
      mounted = false;
    };
  }, [syncAllData]);

  useEffect(() => {
    if (!user) return undefined;
    const unsubs = EVENT_GROUPS.technician.map((evt) => realtimeClient.subscribe(evt, () => syncAllData()));
    unsubs.push(
      realtimeClient.subscribe('technician:updated', (payload) => {
        if (!payload) return;
        const normalized = normalizeUser(payload);
        if (normalized && String(normalized._id) === String(user._id || user.id)) {
          setUser((prev) => ({ ...(prev || {}), ...normalized }));
          if (payload.isOnDuty !== undefined) setAvailable(Boolean(payload.isOnDuty));
        }
      })
    );
    unsubs.push(realtimeClient.onResync(() => syncAllData()));

    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        realtimeClient.connect();
        syncAllData();
      }
    });

    return () => {
      unsubs.forEach((fn) => fn());
      appStateSub.remove();
    };
  }, [user, syncAllData]);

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
      const target = resolveNotificationTarget(data, 'technician');
      if (target?.screen) navigate(target.screen);
    }).then((fn) => {
      if (typeof fn === 'function') cleanup = fn;
    });
    return () => cleanup();
  }, []);

  useEffect(() => {
    if (user) {
      syncPushTokenWithBackend();
    }
  }, [user]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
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
  }, [screen, history, exitModalVisible, logoutModalVisible]);

  const handleOpenJob = (job) => {
    setSelectedJobId(job.id);
    navigate('JobDetails');
  };

  const handleToggleAvailable = async () => {
    const next = !available;
    setAvailable(next);
    try {
      await toggleAvailabilityApi(next);
      setUser((prev) => (prev ? { ...prev, isOnDuty: next } : prev));
    } catch {
      setAvailable(!next);
    }
  };

  const handleAcceptJob = async (jobId) => {
    const targetJob = jobs.find((j) => j.id === jobId || j._id === jobId);
    if (!targetJob) throw new Error('Job not found.');
    const backendId = targetJob._id || targetJob.id;
    if (targetJob.isEmergency) {
      await acceptEmergencyApi(backendId);
    } else {
      await acceptBookingApi(backendId);
    }
    await syncAllData();
  };

  const handleStartJob = async (jobId) => {
    const targetJob = jobs.find((j) => j.id === jobId || j._id === jobId);
    if (!targetJob || targetJob.isEmergency) return;
    await startBookingApi(targetJob._id || targetJob.id);
    await syncAllData();
  };

  const handleAdvanceStage = async (jobId, verification) => {
    const targetJob = jobs.find((j) => j.id === jobId || j._id === jobId);
    if (!targetJob) throw new Error('Job not found.');
    const backendId = targetJob._id || targetJob.id;
    const photoList = verification?.photoBase64
      ? [`data:${verification.photoType || 'image/jpeg'};base64,${verification.photoBase64}`]
      : verification?.photoUri
      ? [verification.photoUri]
      : [];
    const payload = {
      latitude: Number(verification?.latitude),
      longitude: Number(verification?.longitude),
      address: verification?.address || '',
      capturedAt: new Date().toISOString(),
      completionNotes: verification?.notes || 'Completed and verified via mobile GPS camera.',
      completionPhotos: photoList,
    };
    if (targetJob.isEmergency) {
      await completeEmergencyApi(backendId, payload);
    } else {
      await completeBookingApi(backendId, payload);
    }
    await syncAllData();
  };

  const handleUpdateUser = async (updated) => {
    const res = await updateProfileApi(updated);
    const fresh = normalizeUser(res?.data?.user || { ...(user || {}), ...updated });
    setUser(fresh);
    const { token } = await loadStoredSession();
    if (token) await saveStoredSession(token, fresh);
    return fresh;
  };

  const handleChangePassword = async (currentPassword, newPassword) => {
    await changePasswordApi(currentPassword, newPassword);
  };

  if (screen === 'Splash') {
    return (
      <>
        <StatusBar barStyle="light-content" backgroundColor="#07152E" />
        <TechSplashScreen onContinue={() => navigate('Login', true)} />
      </>
    );
  }

  if (screen === 'Register') {
    return (
      <>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
        <TechRegisterScreen
          onRegisterSuccess={() => navigate('Login', true)}
          onBackToLogin={() => goBack() || navigate('Login', true)}
        />
      </>
    );
  }

  if (screen === 'Login' || !user) {
    return (
      <>
        <StatusBar barStyle="light-content" backgroundColor="#07152E" />
        <TechLoginScreen
          initialError={authMessage}
          onLogin={async (u, token) => {
            setAuthMessage('');
            const normalized = normalizeUser(u);
            setUser(normalized);
            setAvailable(normalized?.isOnDuty !== false);
            if (token) {
              await saveStoredSession(token, normalized);
              realtimeClient.connect(token);
            }
            navigate('Home', true);
            await syncAllData();
          }}
          onRegisterPress={() => navigate('Register')}
        />
      </>
    );
  }

  const showBottomNav = Boolean(user) && !['Splash', 'Login', 'Register'].includes(screen);
  const activeJob = jobs.find((j) => j.id === selectedJobId);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.white} />

      <View style={{ flex: 1 }}>
        {screen === 'Home' && (
          <TechDashboardScreen
            notifications={notifications}
            onMarkAllRead={markAllRead}
            onMarkRead={markRead}
            user={user}
            available={available}
            onToggleAvailable={handleToggleAvailable}
            jobs={jobs}
            earnings={earnings}
            earningsSummary={earningsSummary}
            onOpenJob={handleOpenJob}
            onNavigate={(next) => navigate(next)}
          />
        )}
        {screen === 'Jobs' && (
          <TechJobsScreen jobs={jobs} onOpenJob={handleOpenJob} />
        )}
        {screen === 'JobDetails' && (
          <TechJobDetailsScreen
            job={activeJob}
            user={user}
            onBack={() => goBack() || navigate('Jobs', true)}
            onAcceptJob={handleAcceptJob}
            onStartJob={handleStartJob}
            onAdvanceStage={handleAdvanceStage}
          />
        )}
        {screen === 'Schedule' && (
          <TechScheduleScreen
            jobs={jobs}
            available={available}
            onToggleAvailable={handleToggleAvailable}
          />
        )}
        {screen === 'Earnings' && <TechEarningsScreen earnings={earnings} />}
        {screen === 'Profile' && (
          <TechProfileScreen
            user={user}
            available={available}
            jobs={jobs}
            onUpdateUser={handleUpdateUser}
            onChangePassword={handleChangePassword}
            onNavigate={(next) => navigate(next)}
            onLogout={() => setLogoutModalVisible(true)}
          />
        )}
        {screen === 'Notifications' && (
          <TechNotificationsScreen
            notifications={notifications}
            onMarkAllRead={markAllRead}
            onMarkRead={markRead}
            onSelectNotification={(n) => n.target && navigate(n.target)}
            onBack={() => goBack() || navigate('Home', true)}
          />
        )}
      </View>

      {showBottomNav && (
        <View style={styles.bottomNav}>
          {[
            { id: 'Home', label: 'Home', icon: Home },
            { id: 'Jobs', label: 'Jobs', icon: Briefcase },
            { id: 'Schedule', label: 'Schedule', icon: Calendar },
            { id: 'Earnings', label: 'Earnings', icon: Wallet },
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
            <Text style={styles.modalMessage}>Are you sure you want to exit the CCCP Technician App?</Text>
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
            <Text style={styles.modalMessage}>Are you sure you want to logout from your technician account?</Text>
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setLogoutModalVisible(false)}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalConfirmBtn}
                onPress={async () => {
                  setLogoutModalVisible(false);
                  await unregisterDeviceToken();
                  realtimeClient.disconnect();
                  await clearStoredSession();
                  setUser(null);
                  setJobs([]);
                  setEarnings([]);
                  setNotifications([]);
                  setAuthMessage('');
                  navigate('Login', true);
                }}
              >
                <Text style={styles.modalConfirmText}>Logout</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      <View style={styles.copyrightFooter}>
        <Text style={styles.copyrightText}>
          © Copyright reserved to Forge India Connect Pvt. Ltd.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  bottomNav: {
    position: 'absolute',
    bottom: 28,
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
  copyrightFooter: {
    paddingVertical: 4,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copyrightText: {
    fontSize: 10,
    color: '#64748B',
    fontWeight: '500',
    textAlign: 'center',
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
