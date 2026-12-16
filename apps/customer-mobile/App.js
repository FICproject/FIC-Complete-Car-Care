import React, { useState, useEffect } from 'react';
import { SafeAreaView, View, Text, TouchableOpacity, StyleSheet, StatusBar, BackHandler, Modal, Image, PermissionsAndroid, Platform } from 'react-native';
import { Home, Wrench, Car, Calendar, User } from 'lucide-react-native';
import { COLORS } from './src/theme/colors';
import { ThemeProvider, useTheme } from './src/theme/ThemeContext';
import { initPushNotifications } from './src/services/pushNotificationService';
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
import SettingsScreen from './src/screens/SettingsScreen';
import PaymentHistoryScreen from './src/screens/PaymentHistoryScreen';
import EmergencyAssistanceScreen from './src/screens/EmergencyAssistanceScreen';
import {
  ProfileScreen,
  EditProfileScreen,
  HelpSupportScreen,
  OffersRewardsScreen,
  SafetyTipsScreen,
} from './src/screens/ProfileAndSupportScreens';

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
  const [selectedServiceForBooking, setSelectedServiceForBooking] = useState(null);
  const [selectedServiceForCenters, setSelectedServiceForCenters] = useState(null);
  const [selectedCenterForBooking, setSelectedCenterForBooking] = useState(null);
  const [editingPolicy, setEditingPolicy] = useState(null);
  const [selectedPolicy, setSelectedPolicy] = useState(null);
  const [insurancePolicies, setInsurancePolicies] = useState([
    {
      id: 'ins-1',
      vehicleId: 'v1',
      vehicleReg: 'KA 01 AB 1234',
      vehicleModel: 'Hyundai Creta SX',
      provider: 'CCCP Protect',
      policyNumber: 'POL-2026-7890',
      insuranceType: 'Comprehensive',
      startDate: '2026-01-01',
      expiryDate: '2027-01-01',
      premium: '12500',
    },
  ]);
  const [vehicles, setVehicles] = useState([
    {
      id: 'v1',
      reg: 'KA 01 AB 1234',
      brand: 'Hyundai',
      model: 'Creta SX',
      type: 'SUV',
      fuel: 'Petrol',
      year: '2023',
      color: 'Polar White',
      isDefault: true,
    },
    {
      id: 'v2',
      reg: 'KA 05 MN 9876',
      brand: 'Maruti',
      model: 'Swift ZXI',
      type: 'Hatchback',
      fuel: 'Petrol',
      year: '2021',
      color: 'Metallic Silver',
      isDefault: false,
    },
  ]);

  const MAIN_SCREENS = ['Home', 'Services', 'MyVehicle', 'Bookings', 'Profile', 'Login'];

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
    if (Platform.OS === 'android' && Platform.Version >= 33) {
      PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS).catch(() => {});
    }
    const insuranceStatus =
    insurancePolicies.length > 0
      ? getInsuranceStatusInfo(insurancePolicies[0].expiryDate).status
      : 'Not Available';

  const handleNotificationPress = (n) => {
    setNotifications((prev) => prev.map((item) => (item.id === n.id ? { ...item, read: true } : item)));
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

  return () => subscription.remove();
  }, [screen, history, drawerOpen]);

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
    const insuranceStatus =
    insurancePolicies.length > 0
      ? getInsuranceStatusInfo(insurancePolicies[0].expiryDate).status
      : 'Not Available';

  const handleNotificationPress = (n) => {
    setNotifications((prev) => prev.map((item) => (item.id === n.id ? { ...item, read: true } : item)));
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

  return (
      <>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
        <SplashScreen onContinue={() => setScreen('Login')} />
      </>
    );
  }

  if (screen === 'Register') {
    const insuranceStatus =
    insurancePolicies.length > 0
      ? getInsuranceStatusInfo(insurancePolicies[0].expiryDate).status
      : 'Not Available';

  const handleNotificationPress = (n) => {
    setNotifications((prev) => prev.map((item) => (item.id === n.id ? { ...item, read: true } : item)));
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
    const insuranceStatus =
    insurancePolicies.length > 0
      ? getInsuranceStatusInfo(insurancePolicies[0].expiryDate).status
      : 'Not Available';

  const handleNotificationPress = (n) => {
    setNotifications((prev) => prev.map((item) => (item.id === n.id ? { ...item, read: true } : item)));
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
    const insuranceStatus =
    insurancePolicies.length > 0
      ? getInsuranceStatusInfo(insurancePolicies[0].expiryDate).status
      : 'Not Available';

  const handleNotificationPress = (n) => {
    setNotifications((prev) => prev.map((item) => (item.id === n.id ? { ...item, read: true } : item)));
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
    const insuranceStatus =
    insurancePolicies.length > 0
      ? getInsuranceStatusInfo(insurancePolicies[0].expiryDate).status
      : 'Not Available';

  const handleNotificationPress = (n) => {
    setNotifications((prev) => prev.map((item) => (item.id === n.id ? { ...item, read: true } : item)));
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
    const insuranceStatus =
    insurancePolicies.length > 0
      ? getInsuranceStatusInfo(insurancePolicies[0].expiryDate).status
      : 'Not Available';

  const handleNotificationPress = (n) => {
    setNotifications((prev) => prev.map((item) => (item.id === n.id ? { ...item, read: true } : item)));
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
  const showBottomNav = Boolean(user) && !drawerOpen && !['Splash', 'Login', 'Register', 'ForgotPassword', 'OtpVerify', 'ResetPassword'].includes(screen);

  const insuranceStatus =
    insurancePolicies.length > 0
      ? getInsuranceStatusInfo(insurancePolicies[0].expiryDate).status
      : 'Not Available';

  const handleNotificationPress = (n) => {
    setNotifications((prev) => prev.map((item) => (item.id === n.id ? { ...item, read: true } : item)));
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
            insuranceCount={insurancePolicies.length}
            openEmergencyTick={openEmergencyTick}
            onNavigate={(next) => navigate(next === 'OffersRewards' ? 'Insurance' : next)}
            onOpenMenu={() => setDrawerOpen(true)}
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
            initialService={selectedServiceForBooking}
            initialCenter={selectedCenterForBooking}
            onAddVehicle={(v) => setVehicles((prev) => [v, ...prev])}
            onBack={() => goBack() || navigate('Home', true)}
            onConfirm={(booking) => {
              setBookings((prev) => [
                {
                  id: booking.id,
                  service: booking.serviceName,
                  date: booking.date,
                  time: booking.time,
                  eta: `Confirmed • ${booking.centerName || 'Service Center'}`,
                  status: 'Active',
                },
                ...prev,
              ]);
            }}
            onViewBookings={() => navigate('Bookings', true)}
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
            onBookAgain={() => navigate('Services')}
            onCancelBooking={(bookingId) =>
              setBookings((prev) =>
                prev.map((b) =>
                  b.id === bookingId ? { ...b, status: 'Cancelled', bookingStatus: 'Cancelled' } : b
                )
              )
            }
            onPayBalance={(bookingId, method, txnId) =>
              setBookings((prev) =>
                prev.map((b) =>
                  b.id === bookingId
                    ? { ...b, paymentStatus: 'Fully Paid', remainingAmount: 0, balanceMethod: method, balanceTxnId: txnId }
                    : b
                )
              )
            }
          />
        )}
        {screen === 'ServiceCenters' && (
          <ServiceCentersScreen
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
            onDeleteVehicle={(id) =>
              setVehicles((prev) => {
                const next = prev.filter((item) => item.id !== id);
                if (next.length > 0 && !next.some((item) => item.isDefault)) {
                  next[0] = { ...next[0], isDefault: true };
                }
                return next;
              })
            }
            onSetDefault={(id) =>
              setVehicles((prev) =>
                prev.map((item) => ({ ...item, isDefault: item.id === id }))
              )
            }
          />
        )}
        {screen === 'AddVehicle' && (
          <AddVehicleScreen
            initialVehicle={editingVehicle}
            onBack={() => goBack() || navigate('MyVehicle', true)}
            onSave={(saved) => {
              setVehicles((prev) => {
                const exists = prev.some((item) => item.id === saved.id);
                if (exists) {
                  return prev.map((item) => (item.id === saved.id ? saved : item));
                }
                return [{ ...saved, isDefault: prev.length === 0 }, ...prev];
              });
              setEditingVehicle(null);
              goBack() || navigate('MyVehicle', true);
            }}
          />
        )}
        {screen === 'Notifications' && (
          <NotificationsScreen
            notifications={notifications}
            onBack={() => goBack() || navigate('Home', true)}
            onMarkRead={(id) =>
              setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)))
            }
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
          />
        )}
        {screen === 'AddInsurance' && (
          <AddInsuranceScreen
            vehicles={vehicles}
            initialPolicy={editingPolicy}
            onBack={() => goBack() || navigate('Insurance')}
            onSave={(saved) => {
              setInsurancePolicies((prev) => {
                const exists = prev.some((item) => item.id === saved.id);
                return exists ? prev.map((item) => (item.id === saved.id ? saved : item)) : [saved, ...prev];
              });
              setEditingPolicy(null);
              goBack() || navigate('Insurance');
            }}
          />
        )}
        {screen === 'InsuranceDetails' && (
          <InsuranceDetailsScreen
            policy={selectedPolicy}
            onBack={() => goBack() || navigate('Insurance')}
            onEdit={(p) => {
              setEditingPolicy(p);
              navigate('AddInsurance');
            }}
            onDelete={(id) => {
              setInsurancePolicies((prev) => prev.filter((item) => item.id !== id));
              goBack() || navigate('Insurance');
            }}
          />
        )}
        {screen === 'Profile' && (
          <ProfileScreen
            user={user}
            vehicles={vehicles}
            bookings={bookings}
            onBack={() => navigate('Home', true)}
            onNavigate={(next) => navigate(next)}
            onEditProfile={() => navigate('EditProfile')}
            onLogout={() => setLogoutModalVisible(true)}
          />
        )}
        {screen === 'EditProfile' && (
          <EditProfileScreen
            user={user}
            onBack={() => goBack() || navigate('Profile', true)}
            onSave={(updatedUser) => {
              setUser(updatedUser);
              goBack() || navigate('Profile', true);
            }}
          />
        )}
        {screen === 'HelpSupport' && <HelpSupportScreen onBack={() => goBack() || navigate('Home', true)} />}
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
          />
        )}
        {screen === 'OffersRewards' && <OffersRewardsScreen onBack={() => goBack() || navigate('Home', true)} />}
        {screen === 'SafetyTips' && <SafetyTipsScreen onBack={() => goBack() || navigate('Home', true)} />}
      </View>

      {showBottomNav && (
        <View style={[styles.bottomNav, { backgroundColor: theme.card, borderColor: theme.border }]}>
          {[
            { id: 'Home', label: 'Home', icon: Home },
            { id: 'Services', label: 'Service', icon: Wrench },
            { id: 'MyVehicle', label: 'My Vehicle', icon: Car },
            { id: 'Bookings', label: 'Bookings', icon: Calendar },
            { id: 'Profile', label: 'Profile', icon: User },
          ].map((t) => {
            const Icon = t.icon;
            const active = screen === t.id;
            const insuranceStatus =
    insurancePolicies.length > 0
      ? getInsuranceStatusInfo(insurancePolicies[0].expiryDate).status
      : 'Not Available';

  const handleNotificationPress = (n) => {
    setNotifications((prev) => prev.map((item) => (item.id === n.id ? { ...item, read: true } : item)));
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

  return (
              <TouchableOpacity
                key={t.id}
                style={[styles.navItem, active && styles.navItemActive]}
                onPress={() => navigate(t.id, true)}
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
    bottom: 14,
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
