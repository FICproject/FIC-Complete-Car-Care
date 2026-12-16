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
} from 'react-native';
import { Home, Briefcase, Calendar, Wallet, User } from 'lucide-react-native';
import { COLORS } from './src/theme/colors';
import { initPushNotifications } from './src/services/pushNotificationService';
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
  const [notifications, setNotifications] = useState([
    { id: 'TN1', title: 'New Service Request Assigned', desc: '#JOB9041 • Periodic Maintenance at Indiranagar', time: '4 mins ago', read: false, target: 'Jobs' },
    { id: 'TN2', title: 'Emergency Service Request', desc: '#JOB9042 • Battery Jump Start at Koramangala', time: '18 mins ago', read: false, target: 'Jobs' },
    { id: 'TN3', title: 'Payment Received', desc: '₹1,250 credited for completed service', time: '2 hrs ago', read: true, target: 'Earnings' },
  ]);
  const markAllRead = () => setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  const markRead = (id) => setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));

  const [jobs, setJobs] = useState([
    {
      id: 'JOB9041',
      service: 'Periodic Maintenance',
      customer: 'Arun Sharma',
      vehicle: 'Hyundai Creta (KA 01 AB 1234)',
      location: 'Indiranagar, Bengaluru',
      phone: '9876543210',
      payout: '1,250',
      status: 'In Progress',
      stageIndex: 4,
    },
    {
      id: 'JOB9042',
      service: 'Battery Jump Start',
      customer: 'Priya Nair',
      vehicle: 'Maruti Swift (KA 05 MN 9876)',
      location: 'Koramangala, Bengaluru',
      phone: '9876543211',
      payout: '450',
      status: 'New',
      stageIndex: 0,
    },
    {
      id: 'JOB9043',
      service: 'AC Service',
      customer: 'Vikram Rao',
      vehicle: 'Honda City (KA 03 CD 5544)',
      location: 'HSR Layout, Bengaluru',
      phone: '9876543212',
      payout: '950',
      status: 'Completed',
      stageIndex: 8,
    },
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

  const [earnings, setEarnings] = useState([
    {
      id: 'EARN-9043',
      jobId: 'JOB9043',
      serviceType: 'AC Service',
      serviceCategory: 'AC & Electrical',
      serviceDescription: 'Complete AC gas refill, cooling coil cleaning, and compressor check.',
      workCompleted: 'AC cooling restored and cabin filter cleaned.',
      bookingDate: '12 Dec 2026',
      completionDate: '12 Dec 2026',
      dateBucket: 'This Month',
      jobStatus: 'Completed',
      customerName: 'Vikram Rao',
      customerMobile: '9876543212',
      vehicleBrand: 'Honda',
      vehicleModel: 'City',
      vehicleReg: 'KA 03 CD 5544',
      vehicleType: 'Sedan',
      customerTotalAmount: 1999,
      grossEarning: 1050,
      commissionDeduction: 100,
      otherDeductions: 0,
      netEarning: 950,
      paymentStatus: 'Paid',
      paymentDate: '13 Dec 2026',
      transactionId: 'TXN-CCCP-88412',
      paymentReference: 'IMPS-9043-HDFC',
      payoutMethod: 'Bank Transfer (HDFC •••• 4821)',
    },
  ]);

  const handleAdvanceStage = (jobId) => {
    const targetJob = jobs.find((j) => j.id === jobId);
    setJobs((prev) =>
      prev.map((j) => {
        if (j.id !== jobId) return j;
        return { ...j, stageIndex: 8, status: 'Completed' };
      })
    );
    if (targetJob) {
      setEarnings((prev) => {
        if (prev.some((e) => e.jobId === jobId)) return prev;
        const net = parseInt(String(targetJob.payout || '0').replace(/,/g, ''), 10) || 0;
        const gross = Math.round(net * 1.1);
        const commission = gross - net;
        return [
          {
            id: `EARN-${jobId}`,
            jobId,
            serviceType: targetJob.service,
            serviceCategory: 'Automotive Service',
            serviceDescription: targetJob.issueDescription || `${targetJob.service} requested by customer.`,
            workCompleted: `${targetJob.service} completed and verified.`,
            bookingDate: targetJob.bookingDateTime || 'Today',
            completionDate: 'Today',
            dateBucket: 'Today',
            jobStatus: 'Completed',
            customerName: targetJob.customer,
            customerMobile: targetJob.phone || '9876543210',
            vehicleBrand: targetJob.vehicle?.split(' ')[0] || 'Car',
            vehicleModel: targetJob.vehicle || 'Standard',
            vehicleReg: targetJob.vehicle?.match(/\(([^)]+)\)/)?.[1] || 'KA 01 AB 1234',
            vehicleType: targetJob.vehicleType || 'Car',
            customerTotalAmount: Math.round(net * 2),
            grossEarning: gross,
            commissionDeduction: commission,
            otherDeductions: 0,
            netEarning: net,
            paymentStatus: 'Pending',
            expectedPayoutDate: 'Within 24–48 hrs',
          },
          ...prev,
        ];
      });
    }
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
          onLogin={(u) => {
            setUser(u);
            navigate('Home', true);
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
            onToggleAvailable={() => setAvailable((a) => !a)}
            jobs={jobs}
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
            onBack={() => goBack() || navigate('Jobs', true)}
            onAdvanceStage={handleAdvanceStage}
          />
        )}
        {screen === 'Schedule' && (
          <TechScheduleScreen
            available={available}
            onToggleAvailable={() => setAvailable((a) => !a)}
          />
        )}
        {screen === 'Earnings' && <TechEarningsScreen earnings={earnings} />}
        {screen === 'Profile' && (
          <TechProfileScreen
            user={user}
            available={available}
            jobs={jobs}
            onUpdateUser={(updated) => setUser((prev) => ({ ...(prev || {}), ...updated }))}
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
              {screen === 'Notifications' && (
          <TechNotificationsScreen
            notifications={notifications}
            onMarkAllRead={markAllRead}
            onMarkRead={markRead}
            onSelectNotification={(n) => n.target && navigate(n.target)}
            onBack={() => navigate('Home')}
          />
        )}
      </View>
            {screen === 'Notifications' && (
          <TechNotificationsScreen
            notifications={notifications}
            onMarkAllRead={markAllRead}
            onMarkRead={markRead}
            onSelectNotification={(n) => n.target && navigate(n.target)}
            onBack={() => navigate('Home')}
          />
        )}
      </View>
          {screen === 'Notifications' && (
          <TechNotificationsScreen
            notifications={notifications}
            onMarkAllRead={markAllRead}
            onMarkRead={markRead}
            onSelectNotification={(n) => n.target && navigate(n.target)}
            onBack={() => navigate('Home')}
          />
        )}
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
                onPress={() => {
                  setLogoutModalVisible(false);
                  setUser(null);
                  navigate('Login', true);
                }}
              >
                <Text style={styles.modalConfirmText}>Logout</Text>
              </TouchableOpacity>
              {screen === 'Notifications' && (
          <TechNotificationsScreen
            notifications={notifications}
            onMarkAllRead={markAllRead}
            onMarkRead={markRead}
            onSelectNotification={(n) => n.target && navigate(n.target)}
            onBack={() => navigate('Home')}
          />
        )}
      </View>
            {screen === 'Notifications' && (
          <TechNotificationsScreen
            notifications={notifications}
            onMarkAllRead={markAllRead}
            onMarkRead={markRead}
            onSelectNotification={(n) => n.target && navigate(n.target)}
            onBack={() => navigate('Home')}
          />
        )}
      </View>
          {screen === 'Notifications' && (
          <TechNotificationsScreen
            notifications={notifications}
            onMarkAllRead={markAllRead}
            onMarkRead={markRead}
            onSelectNotification={(n) => n.target && navigate(n.target)}
            onBack={() => navigate('Home')}
          />
        )}
      </View>
      </Modal>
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
