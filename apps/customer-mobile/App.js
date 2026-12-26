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
  Image,
  PermissionsAndroid,
  Platform,
  AppState,
} from 'react-native';
import { Home, Calendar, Car, User } from 'lucide-react-native';
import { COLORS } from './src/theme/colors';
import { ThemeProvider, useTheme } from './src/theme/ThemeContext';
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
  loginApi,
  registerApi,
  getCurrentUserApi,
  updateProfileApi,
  changePasswordApi,
  fetchServices,
  fetchServiceCenters,
  fetchVehiclesApi,
  addVehicleApi,
  updateVehicleApi,
  deleteVehicleApi,
  fetchBookingsApi,
  payRemainingApi,
  cancelBookingApi,
  createEmergencyApi,
  fetchInsuranceLeadsApi,
  createInsuranceLeadApi,
  payInsuranceLeadApi,
  fetchNotificationsApi,
  markNotificationReadApi,
  fetchMyMemberships,
} from './src/services/api';
import { realtimeClient } from './src/services/realtime';
import {
  EVENT_GROUPS,
  REALTIME_EVENTS,
  buildInsuranceLeadPayload,
} from './src/shared';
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
import { MyVehicleScreen, AddVehicleScreen } from './src/screens/MyVehicleScreens';
import { ServicesCatalogScreen, ServiceDetailsScreen } from './src/screens/ServicesCatalogScreens';
import {
  InsuranceDashboardScreen,
  AddInsuranceScreen,
  InsuranceDetailsScreen,
  getInsuranceStatusInfo,
} from './src/screens/InsuranceScreens';
import SidebarDrawer from './src/components/SidebarDrawer';
import CustomAlertModal from './src/components/CustomAlertModal';
import SettingsScreen from './src/screens/SettingsScreen';
import PaymentHistoryScreen from './src/screens/PaymentHistoryScreen';
import EmergencyAssistanceScreen from './src/screens/EmergencyAssistanceScreen';
import FranchiseRegistrationScreen from './src/screens/FranchiseRegistrationScreen';
import MembershipPlansScreen from './src/screens/MembershipPlansScreen';
import {
  ProfileScreen,
  EditProfileScreen,
  HelpSupportScreen,
  OffersRewardsScreen,
  SafetyTipsScreen,
} from './src/screens/ProfileAndSupportScreens';
import { LiveChatScreen } from './src/screens/LiveChatScreen';

const MAIN_SCREENS = ['Home', 'Bookings', 'MyVehicle', 'Profile', 'Login'];

function normalizeUserPayload(raw) {
  if (!raw) return null;
  const id = String(raw._id || raw.id || '');
  return {
    ...raw,
    id,
    _id: id,
    name: raw.name || 'Customer',
    email: raw.email || '',
    phone: raw.phone || raw.mobile || '',
    mobile: raw.mobile || raw.phone || '',
    pinCode: raw.pinCode || raw.pincode || '',
    pincode: raw.pincode || raw.pinCode || '',
  };
}

function AppContent() {
  const { theme } = useTheme();
  const [screen, setScreen] = useState('Splash');
  const [history, setHistory] = useState([]);
  const [user, setUser] = useState(null);
  const [resetContact, setResetContact] = useState('');
  const [exitModalVisible, setExitModalVisible] = useState(false);
  const [logoutModalVisible, setLogoutModalVisible] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [openEmergencyTick, setOpenEmergencyTick] = useState(0);
  const [editingVehicle, setEditingVehicle] = useState(null);
  const [selectedServiceForDetails, setSelectedServiceForDetails] = useState(null);
  const [servicesInitialCategory, setServicesInitialCategory] = useState('All');
  const [selectedServiceForBooking, setSelectedServiceForBooking] = useState(null);
  const [selectedServiceForCenters, setSelectedServiceForCenters] = useState(null);
  const [selectedCenterForBooking, setSelectedCenterForBooking] = useState(null);
  const [editingPolicy, setEditingPolicy] = useState(null);
  const [selectedPolicy, setSelectedPolicy] = useState(null);
  const [alertState, setAlertState] = useState({ visible: false, title: '', message: '' });

  const [services, setServices] = useState([]);
  const [centers, setCenters] = useState([]);
  const [insurancePolicies, setInsurancePolicies] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [myMemberships, setMyMemberships] = useState([]);

  const userRef = useRef(user);
  useEffect(() => {
    userRef.current = user;
  }, [user]);

  const navigate = useCallback(
    (nextScreen, resetHistory = false) => {
      if (resetHistory) {
        setHistory([]);
      } else if (screen !== nextScreen) {
        setHistory((prev) => [...prev, screen]);
      }
      setScreen(nextScreen);
    },
    [screen]
  );

  const goBack = useCallback(() => {
    if (history.length > 0) {
      const prev = history[history.length - 1];
      setHistory((h) => h.slice(0, -1));
      setScreen(prev);
      return true;
    }
    return false;
  }, [history]);

  const refreshPublicData = useCallback(async () => {
    const [srvs, ctrs] = await Promise.allSettled([fetchServices(), fetchServiceCenters()]);
    if (srvs.status === 'fulfilled') setServices(srvs.value);
    if (ctrs.status === 'fulfilled') setCenters(ctrs.value);
  }, []);

  const refreshCustomerData = useCallback(async () => {
    const [vRes, bRes, iRes, nRes, mRes] = await Promise.allSettled([
      fetchVehiclesApi(),
      fetchBookingsApi(),
      fetchInsuranceLeadsApi(),
      fetchNotificationsApi(),
      fetchMyMemberships(),
    ]);
    if (vRes.status === 'fulfilled') setVehicles(vRes.value);
    if (bRes.status === 'fulfilled') setBookings(bRes.value);
    if (iRes.status === 'fulfilled') setInsurancePolicies(iRes.value);
    if (nRes.status === 'fulfilled') setNotifications(nRes.value);
    if (mRes.status === 'fulfilled') setMyMemberships(mRes.value);
  }, []);

  const refreshAll = useCallback(async () => {
    await refreshPublicData();
    if (userRef.current) {
      await refreshCustomerData();
    }
  }, [refreshPublicData, refreshCustomerData]);

  const handleLogout = useCallback(async () => {
    await unregisterDeviceToken();
    await clearStoredSession();
    realtimeClient.disconnect();
    setUser(null);
    setVehicles([]);
    setBookings([]);
    setInsurancePolicies([]);
    setNotifications([]);
    setMyMemberships([]);
    setScreen('Login');
    setHistory([]);
  }, []);

  // Unauthorized session handler
  useEffect(() => {
    setOnUnauthorized(() => {
      if (userRef.current) {
        handleLogout();
      }
    });
    return () => setOnUnauthorized(null);
  }, [handleLogout]);

  // Restore session & load initial live catalog
  useEffect(() => {
    let mounted = true;
    refreshPublicData();
    loadStoredSession().then(async ({ token, user: storedUser }) => {
      if (!mounted) return;
      if (token) {
        try {
          const meRes = await getCurrentUserApi();
          const me = normalizeUserPayload(meRes?.data?.user || meRes?.data || storedUser);
          if (mounted && me) {
            setUser(me);
            userRef.current = me;
            await saveStoredSession(token, me);
            realtimeClient.connect(token);
            refreshCustomerData();
          }
        } catch {
          await clearStoredSession();
        }
      } else {
        realtimeClient.connect(null);
      }
    });
    return () => {
      mounted = false;
    };
  }, [refreshPublicData, refreshCustomerData]);

  // Real-time WebSocket event subscriptions (synced with Customer Website via shared-core)
  useEffect(() => {
    const refreshForEvent = (ev) => {
      if (ev === REALTIME_EVENTS.SERVICE_UPDATED) {
        fetchServices().then(setServices).catch(() => {});
        return;
      }
      if (ev === REALTIME_EVENTS.CENTER_UPDATED) {
        fetchServiceCenters().then(setCenters).catch(() => {});
        return;
      }
      if (ev === REALTIME_EVENTS.MEMBERSHIP_PLAN_UPDATED) {
        fetchMyMemberships().then(setMyMemberships).catch(() => {});
        return;
      }
      if (!userRef.current) return;
      if (ev === REALTIME_EVENTS.VEHICLE_UPDATED) {
        fetchVehiclesApi().then(setVehicles).catch(() => {});
      } else if (ev === REALTIME_EVENTS.INSURANCE_UPDATED) {
        fetchInsuranceLeadsApi().then(setInsurancePolicies).catch(() => {});
      } else if (ev === REALTIME_EVENTS.MEMBERSHIP_UPDATED) {
        fetchMyMemberships().then(setMyMemberships).catch(() => {});
      } else if (
        ev === REALTIME_EVENTS.EMERGENCY_CREATED ||
        ev === REALTIME_EVENTS.EMERGENCY_UPDATED ||
        ev === REALTIME_EVENTS.NOTIFICATION_CREATED
      ) {
        fetchNotificationsApi().then(setNotifications).catch(() => {});
      } else {
        fetchBookingsApi().then(setBookings).catch(() => {});
      }
    };

    const unsubs = [
      ...EVENT_GROUPS.customer.map((ev) => realtimeClient.subscribe(ev, () => refreshForEvent(ev))),
      realtimeClient.onResync(() => {
        refreshAll();
      }),
    ];
    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [refreshAll]);

  // Foreground resync when returning to app
  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        refreshAll();
        if (userRef.current && !realtimeClient.connected) {
          realtimeClient.reconnect();
        }
      }
    });
    return () => sub.remove();
  }, [refreshAll]);

  useEffect(() => {
    let cleanup = () => {};
    initPushNotifications((data) => {
      const target = resolveNotificationTarget(data, 'customer');
      if (target?.screen) navigate(target.screen);
    }).then((fn) => {
      if (typeof fn === 'function') cleanup = fn;
    });
    return () => cleanup();
  }, [navigate]);

  useEffect(() => {
    if (user) {
      syncPushTokenWithBackend();
    }
  }, [user]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (drawerOpen) {
        setDrawerOpen(false);
        return true;
      }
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
    if (screen !== 'Splash' && Platform.OS === 'android' && Platform.Version >= 33) {
      PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS).catch(() => {});
    }
    return () => subscription.remove();
  }, [screen, history, drawerOpen, goBack]);

  const handleLoginSubmit = async ({ identifier, mobile, password }) => {
    const res = await loginApi(identifier || mobile, password);
    const token = res?.data?.token || res?.token;
    const rawUser = res?.data?.user || res?.user;
    if (!token || !rawUser) {
      throw new Error(res?.message || 'Login failed. Please check your credentials.');
    }
    const normalized = normalizeUserPayload(rawUser);
    await saveStoredSession(token, normalized);
    setUser(normalized);
    userRef.current = normalized;
    realtimeClient.updateToken(token);
    refreshAll().catch(() => {});
    navigate('Home', true);
  };

  const handleRegisterSubmit = async (payload) => {
    const res = await registerApi(payload);
    const token = res?.data?.token || res?.token;
    const rawUser = res?.data?.user || res?.user;
    if (token && rawUser) {
      const normalized = normalizeUserPayload(rawUser);
      await saveStoredSession(token, normalized);
      setUser(normalized);
      userRef.current = normalized;
      realtimeClient.updateToken(token);
      refreshAll().catch(() => {});
      navigate('Home', true);
      return;
    }
    navigate('Login', true);
  };

  const handleSaveVehicle = async (saved) => {
    const exists = saved?.id && vehicles.some((item) => item.id === saved.id || item._id === saved.id);
    if (exists) {
      await updateVehicleApi(saved._id || saved.id, saved);
    } else {
      await addVehicleApi(saved);
    }
    const updated = await fetchVehiclesApi();
    setVehicles(updated);
    return updated.find((v) => v.reg === String(saved.reg || '').toUpperCase()) || updated[0] || saved;
  };

  const handleDeleteVehicle = async (id) => {
    try {
      await deleteVehicleApi(id);
      const updated = await fetchVehiclesApi();
      setVehicles(updated);
    } catch (err) {
      setAlertState({ visible: true, title: 'Delete Failed', message: err?.message || 'Unable to delete vehicle.' });
    }
  };

  const handleSetDefaultVehicle = async (id) => {
    try {
      await updateVehicleApi(id, { isDefault: true });
      const updated = await fetchVehiclesApi();
      setVehicles(updated);
    } catch (err) {
      setAlertState({ visible: true, title: 'Update Failed', message: err?.message || 'Unable to set default vehicle.' });
    }
  };

  const handlePayBalance = async (bookingId, method, txnId) => {
    const res = await payRemainingApi(bookingId, {
      paymentMethod: method,
      transactionId: txnId,
    });
    if (!res?.success) {
      throw new Error(res?.message || 'Payment verification failed.');
    }
    const updated = await fetchBookingsApi();
    setBookings(updated);
  };

  const handleCancelBooking = async (bookingId) => {
    const res = await cancelBookingApi(bookingId, 'Cancelled by customer');
    if (!res?.success) {
      throw new Error(res?.message || 'Unable to cancel booking.');
    }
    const updated = await fetchBookingsApi();
    setBookings(updated);
  };

  const handleUpdateProfile = async (updatedUser) => {
    const res = await updateProfileApi(updatedUser);
    const nextUser = normalizeUserPayload(res?.data?.user || res?.data || updatedUser);
    setUser(nextUser);
    userRef.current = nextUser;
    const { token } = await loadStoredSession();
    if (token) {
      await saveStoredSession(token, nextUser);
    }
  };

  const handleChangePassword = async (currentPassword, newPassword) => {
    const res = await changePasswordApi(currentPassword, newPassword);
    if (!res?.success) {
      throw new Error(res?.message || 'Unable to update password.');
    }
  };

  const handleSaveInsurance = async (policyData) => {
    const payload = buildInsuranceLeadPayload({
      ...policyData,
      customerName: policyData.customerName || user?.name || '',
      customerPhone: policyData.customerPhone || user?.phone || user?.mobile || '',
      vehicleRegNo: policyData.vehicleRegNo || policyData.vehicleReg || '',
      source: policyData.source || 'Customer Mobile App',
    });
    const res = await createInsuranceLeadApi(payload);
    if (!res?.success) {
      throw new Error(res?.message || 'Unable to submit insurance request.');
    }
    const updated = await fetchInsuranceLeadsApi();
    setInsurancePolicies(updated);
  };

  const handlePayInsurance = async (leadId, paymentMethod) => {
    const res = await payInsuranceLeadApi(leadId, { paymentMethod });
    if (!res?.success) {
      throw new Error(res?.message || 'Unable to process insurance payment.');
    }
    const updated = await fetchInsuranceLeadsApi();
    setInsurancePolicies(updated);
    const refreshed = updated.find((item) => item.id === String(leadId) || item._id === String(leadId));
    if (refreshed) {
      setSelectedPolicy(refreshed);
    }
  };

  const handleMarkNotificationRead = async (id) => {
    setNotifications((prev) => prev.map((item) => (item.id === id ? { ...item, read: true } : item)));
    try {
      await markNotificationReadApi(id);
    } catch {
      // ignore transient network failure; next sync will reconcile
    }
  };

  const handleNotificationPress = (n) => {
    handleMarkNotificationRead(n.id);
    if (n.type === 'emergency') {
      navigate('LiveTracking');
    } else if (n.type === 'booking' || n.type === 'done') {
      navigate('Bookings', true);
    } else if (n.type === 'insurance') {
      navigate('Insurance');
    } else if (n.type === 'vehicle') {
      navigate('MyVehicle', true);
    } else if (n.type === 'offer') {
      navigate('OffersRewards');
    } else if (n.type === 'profile') {
      navigate('Profile', true);
    } else {
      navigate('HelpSupport');
    }
  };

  const insuranceStatus =
    insurancePolicies.length > 0
      ? getInsuranceStatusInfo(insurancePolicies[0].expiryDate).status
      : 'Not Available';
  void insuranceStatus;
  void myMemberships;

  if (screen === 'Splash') {
    return (
      <>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
        <SplashScreen onContinue={() => setScreen(user ? 'Home' : 'Login')} />
      </>
    );
  }

  if (screen === 'Register') {
    return (
      <>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
        <RegisterScreen
          onRegisterSuccess={handleRegisterSubmit}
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
          onLogin={handleLoginSubmit}
          onRegisterPress={() => navigate('Register')}
          onForgotPasswordPress={() => navigate('ForgotPassword')}
        />
      </>
    );
  }

  const unreadCount = notifications.filter((n) => !n.read).length;
  const activeBooking = bookings.find((b) => b.status === 'Active');
  const showBottomNav =
    Boolean(user) &&
    !drawerOpen &&
    !['Splash', 'Login', 'Register', 'ForgotPassword', 'OtpVerify', 'ResetPassword'].includes(screen);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.white} />

      <View style={{ flex: 1 }}>
        {screen === 'Home' && (
          <DashboardScreen
            user={user}
            unreadCount={unreadCount}
            activeBooking={activeBooking}
            bookings={bookings}
            vehicles={vehicles}
            centers={centers}
            insuranceCount={insurancePolicies.length}
            openEmergencyTick={openEmergencyTick}
            onNavigate={(next, params) => {
              if (next === 'Services') {
                setServicesInitialCategory(params?.initialCategory || 'All');
              }
              navigate(next);
            }}
            onOpenMenu={() => setDrawerOpen(true)}
            onRefresh={refreshAll}
          />
        )}
        {screen === 'TowingService' && (
          <TowingServiceScreen
            onBack={() => goBack() || navigate('Home', true)}
            onRequestTowing={() => navigate('ServiceRequest')}
          />
        )}
        {screen === 'Services' && (
          <ServicesCatalogScreen
            services={services}
            initialCategory={servicesInitialCategory}
            onBack={() => navigate('Home', true)}
            onViewDetails={(srv) => {
              setSelectedServiceForDetails(srv);
              navigate('ServiceDetails');
            }}
            onFindCenters={(srv) => {
              setSelectedServiceForCenters(srv);
              navigate('ServiceCenters');
            }}
            onBookNow={(srv) => {
              setSelectedServiceForBooking(srv);
              navigate('ServiceRequest');
            }}
          />
        )}
        {screen === 'ServiceDetails' && (
          <ServiceDetailsScreen
            service={selectedServiceForDetails}
            onBack={() => goBack() || navigate('Services', true)}
            onFindCenters={(srv) => {
              setSelectedServiceForCenters(srv);
              navigate('ServiceCenters');
            }}
            onBookNow={(srv) => {
              setSelectedServiceForBooking(srv);
              navigate('ServiceRequest');
            }}
          />
        )}
        {screen === 'ServiceRequest' && (
          <ServiceRequestScreen
            vehicles={vehicles}
            services={services}
            centers={centers}
            initialService={selectedServiceForBooking}
            initialCenter={selectedCenterForBooking}
            onAddVehicle={handleSaveVehicle}
            onBack={() => goBack() || navigate('Home', true)}
            onConfirm={async () => {
              const updated = await fetchBookingsApi().catch(() => null);
              if (updated) setBookings(updated);
            }}
            onViewBookings={() => navigate('Bookings', true)}
          />
        )}
        {screen === 'LiveTracking' && (
          <LiveTrackingScreen
            activeBooking={activeBooking}
            onBack={() => goBack() || navigate('Home', true)}
          />
        )}
        {screen === 'Bookings' && (
          <MyBookingsScreen
            bookings={bookings}
            onBack={() => navigate('Home', true)}
            onTrack={() => navigate('LiveTracking')}
            onBookAgain={() => navigate('Services')}
            onCancelBooking={handleCancelBooking}
            onPayBalance={handlePayBalance}
          />
        )}
        {screen === 'ServiceCenters' && (
          <ServiceCentersScreen
            centers={centers}
            services={services}
            selectedService={selectedServiceForCenters}
            onBack={() => goBack() || navigate('Home', true)}
            onBookService={(center, srv) => {
              setSelectedCenterForBooking(center);
              if (srv) setSelectedServiceForBooking(srv);
              navigate('ServiceRequest');
            }}
          />
        )}
        {screen === 'MyVehicle' && (
          <MyVehicleScreen
            vehicles={vehicles}
            onBack={() => navigate('Home', true)}
            onAddPress={() => {
              setEditingVehicle(null);
              navigate('AddVehicle');
            }}
            onEditPress={(v) => {
              setEditingVehicle(v);
              navigate('AddVehicle');
            }}
            onDeleteVehicle={handleDeleteVehicle}
            onSetDefault={handleSetDefaultVehicle}
          />
        )}
        {screen === 'AddVehicle' && (
          <AddVehicleScreen
            initialVehicle={editingVehicle}
            onBack={() => goBack() || navigate('MyVehicle', true)}
            onSave={async (saved) => {
              await handleSaveVehicle(saved);
              setEditingVehicle(null);
              goBack() || navigate('MyVehicle', true);
            }}
          />
        )}
        {screen === 'Notifications' && (
          <NotificationsScreen
            notifications={notifications}
            onBack={() => goBack() || navigate('Home', true)}
            onMarkRead={handleMarkNotificationRead}
            onNotificationPress={handleNotificationPress}
          />
        )}
        {screen === 'Insurance' && (
          <InsuranceDashboardScreen
            policies={insurancePolicies}
            onBack={() => goBack() || navigate('Home', true)}
            onAddPress={() => {
              setEditingPolicy(null);
              navigate('AddInsurance');
            }}
            onViewDetails={(p) => {
              setSelectedPolicy(p);
              navigate('InsuranceDetails');
            }}
            onPayNow={handlePayInsurance}
            onRefresh={refreshCustomerData}
          />
        )}
        {screen === 'AddInsurance' && (
          <AddInsuranceScreen
            user={user}
            vehicles={vehicles}
            initialPolicy={editingPolicy}
            onBack={() => goBack() || navigate('Insurance')}
            onSave={async (saved) => {
              await handleSaveInsurance(saved);
              setEditingPolicy(null);
              setAlertState({
                visible: true,
                title: 'Request Submitted',
                message: 'Your car insurance request has been sent to our Insurance Supervisor.',
              });
              goBack() || navigate('Insurance');
            }}
          />
        )}
        {screen === 'InsuranceDetails' && (
          <InsuranceDetailsScreen
            policy={selectedPolicy}
            onBack={() => goBack() || navigate('Insurance')}
            onPayNow={handlePayInsurance}
          />
        )}
        {screen === 'Profile' && (
          <ProfileScreen
            user={user}
            vehicles={vehicles}
            bookings={bookings}
            onBack={() => navigate('Home', true)}
            onNavigate={(next, params) => {
              if (next === 'Services') {
                setServicesInitialCategory(params?.initialCategory || 'All');
              }
              navigate(next);
            }}
            onEditProfile={() => navigate('EditProfile')}
            onChangePassword={handleChangePassword}
            onLogout={() => setLogoutModalVisible(true)}
          />
        )}
        {screen === 'EditProfile' && (
          <EditProfileScreen
            user={user}
            onBack={() => goBack() || navigate('Profile', true)}
            onSave={async (updatedUser) => {
              await handleUpdateProfile(updatedUser);
              goBack() || navigate('Profile', true);
            }}
          />
        )}
        {screen === 'HelpSupport' && <HelpSupportScreen onBack={() => goBack() || navigate('Home', true)} onOpenLiveChat={() => navigate('LiveChat')} />}
        {screen === 'LiveChat' && <LiveChatScreen user={user} onBack={() => goBack() || navigate('HelpSupport', true)} />}
        {screen === 'FranchiseRegistration' && <FranchiseRegistrationScreen onBack={() => goBack() || navigate('Home', true)} />}
        {screen === 'MembershipPlans' && (
          <MembershipPlansScreen
            myMemberships={myMemberships}
            onBack={() => goBack() || navigate('Home', true)}
            onPurchased={refreshCustomerData}
          />
        )}
        {screen === 'Settings' && (
          <SettingsScreen
            onBack={() => goBack() || navigate('Home', true)}
            onNavigate={(s) => navigate(s)}
            onEditProfile={() => navigate('EditProfile')}
            onLogout={() => setLogoutModalVisible(true)}
          />
        )}
        {screen === 'PaymentHistory' && (
          <PaymentHistoryScreen
            bookings={bookings}
            onBack={() => goBack() || navigate('Home', true)}
          />
        )}
        {screen === 'EmergencyAssistance' && (
          <EmergencyAssistanceScreen
            user={user}
            vehicles={vehicles}
            onBack={() => goBack() || navigate('Home', true)}
            onTrack={() => navigate('LiveTracking')}
            onSubmitEmergency={async (payload) => {
              const res = await createEmergencyApi(payload);
              fetchNotificationsApi().then(setNotifications).catch(() => {});
              return res?.data || res;
            }}
          />
        )}
        {screen === 'OffersRewards' && <OffersRewardsScreen onBack={() => goBack() || navigate('Home', true)} />}
        {screen === 'SafetyTips' && <SafetyTipsScreen onBack={() => goBack() || navigate('Home', true)} />}
      </View>

      {showBottomNav && (
        <View style={[styles.bottomNav, { backgroundColor: '#FFFFFF', borderColor: '#F1ECE4' }]}>
          {[
            { id: 'Home', label: 'Home', icon: Home },
            { id: 'Bookings', label: 'Bookings', icon: Calendar },
            { id: 'MyVehicle', label: 'My Vehicles', icon: Car },
            { id: 'Profile', label: 'Profile', icon: User },
          ].map((t) => {
            const Icon = t.icon;
            const active = screen === t.id;
            return (
              <TouchableOpacity
                key={t.id}
                style={styles.navItem}
                onPress={() => navigate(t.id, true)}
              >
                <Icon size={20} color={active ? '#F97316' : '#4B5563'} strokeWidth={2} />
                <Text
                  style={[
                    styles.navLabel,
                    { color: active ? '#F97316' : '#4B5563', fontWeight: active ? '700' : '600' },
                  ]}
                  numberOfLines={1}
                >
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
                  handleLogout();
                }}
              >
                <Text style={styles.modalConfirmText}>Logout</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      <SidebarDrawer
        visible={drawerOpen}
        user={user}
        activeScreen={screen}
        onClose={() => setDrawerOpen(false)}
        onSelectScreen={(target) => {
          if (target === 'EmergencyAssistance') {
            navigate('EmergencyAssistance');
            return;
          }
          if (MAIN_SCREENS.includes(target)) {
            navigate(target, true);
          } else {
            navigate(target);
          }
        }}
        onLogout={() => setLogoutModalVisible(true)}
      />
      <CustomAlertModal
        visible={alertState.visible}
        title={alertState.title}
        message={alertState.message}
        onClose={() => setAlertState({ visible: false, title: '', message: '' })}
      />
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  bottomNav: {
    position: 'absolute',
    bottom: 10,
    left: 14,
    right: 14,
    backgroundColor: COLORS.white,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E5E7EB',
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
    fontWeight: '500',
    textAlign: 'center',
  },
  navItem: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
  navItemActive: { backgroundColor: '#F97316', paddingHorizontal: 14 },
  navLabel: { fontSize: 10, color: '#64748B', marginTop: 2, fontWeight: '600' },
  navLabelActive: { color: COLORS.white, fontWeight: '800' },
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
