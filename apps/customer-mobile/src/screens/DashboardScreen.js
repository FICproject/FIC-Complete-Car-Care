import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Image,
  ImageBackground,
  Dimensions,
  RefreshControl,
} from 'react-native';
import {
  Menu,
  Bell,
  User,
  ArrowRight,
  ChevronRight,
  Car,
} from 'lucide-react-native';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const BANNER_WIDTH = SCREEN_WIDTH - 34;

const HERO_BANNER_IMG = require('../assets/images/banners/hero-banner.jpg');
const BANNER_1_IMG = require('../assets/images/banners/banner-1.jpg');
const BANNER_2_IMG = require('../assets/images/banners/banner-2.jpg');
const BANNER_3_IMG = require('../assets/images/banners/banner-3.jpg');

const SERVICE_CATEGORIES = [
  {
    id: 'washing',
    title: 'Washing &\nDetailing',
    image: require('../assets/images/services/washing-detailing.jpg'),
    target: 'Services',
    initialCategory: 'Washing',
  },
  {
    id: 'servicing',
    title: 'Car Servicing\n& Repair',
    image: require('../assets/images/services/car-servicing.jpg'),
    target: 'Services',
    initialCategory: 'Periodic',
  },
  {
    id: 'wheel-care',
    title: 'Wheel Care &\nAlignment',
    image: require('../assets/images/services/wheel-care.jpg'),
    target: 'Services',
    initialCategory: 'Wheel Care',
  },
  {
    id: 'partner',
    title: 'Partner With\nUs',
    image: require('../assets/images/services/partner-with-us.jpg'),
    target: 'FranchiseRegistration',
  },
  {
    id: 'insurance',
    title: 'Insurance',
    image: require('../assets/images/services/insurance.jpg'),
    target: 'Insurance',
  },
  {
    id: 'ac',
    title: 'AC Service',
    image: require('../assets/images/services/ac-service.jpg'),
    target: 'Services',
    initialCategory: 'AC & Electrical',
  },
  {
    id: 'denting',
    title: 'Denting &\nPainting',
    image: require('../assets/images/services/denting-painting.jpg'),
    target: 'Services',
    initialCategory: 'Denting',
  },
  {
    id: 'roadside',
    title: 'Roadside\nAssistance',
    image: require('../assets/images/services/roadside-assistance.jpg'),
    target: 'EmergencyAssistance',
  },
  {
    id: 'batteries',
    title: 'Batteries',
    image: require('../assets/images/services/batteries.jpg'),
    target: 'Services',
    initialCategory: 'Batteries',
  },
];

export default function DashboardScreen({
  user,
  unreadCount = 0,
  vehicles = [],
  onNavigate,
  onOpenMenu,
  onRefresh,
}) {
  const [activeBanner, setActiveBanner] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const bannerScrollRef = useRef(null);

  const firstName = user?.name ? String(user.name).trim().split(' ')[0] : 'Customer';
  const primaryVehicle = vehicles && vehicles.length > 0 ? vehicles[0] : null;
  const regNo = primaryVehicle?.regNumber || primaryVehicle?.registrationNumber || '';

  const banners = [
    {
      id: 'book',
      title: `Hello, ${firstName}`,
      subtitle: "Drive Safe, We're Here to Help!",
      cta: 'Book Your Service',
      target: 'ServiceRequest',
      image: BANNER_1_IMG,
    },
    {
      id: 'emergency',
      title: 'Roadside Assistance',
      subtitle: '24/7 Towing, Battery & Puncture Help',
      cta: 'Get Help Now',
      target: 'EmergencyAssistance',
      image: BANNER_2_IMG,
    },
    {
      id: 'membership',
      title: 'Membership Plans',
      subtitle: 'Save on Regular Car Washes',
      cta: 'View Plans',
      target: 'MembershipPlans',
      image: BANNER_3_IMG,
    },
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveBanner((prev) => {
        const next = (prev + 1) % banners.length;
        bannerScrollRef.current?.scrollTo({ x: next * BANNER_WIDTH, animated: true });
        return next;
      });
    }, 4500);
    return () => clearInterval(timer);
  }, [banners.length]);

  const handleRefresh = async () => {
    if (!onRefresh) return;
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <View style={styles.root}>
      {/* A. Top Navigation Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            onPress={onOpenMenu}
            style={styles.menuBtn}
            accessibilityLabel="Open menu"
          >
            <Menu size={24} color="#252525" strokeWidth={2} />
          </TouchableOpacity>

          <View style={styles.brandCenter}>
            <Image source={{ uri: 'cccp_logo' }} style={styles.brandLogo} />
            <View>
              <Text style={styles.brandName}>CCCP</Text>
              <Text style={styles.brandTagline}>Care • Connect • Assist</Text>
            </View>
          </View>
        </View>

            <View style={styles.headerRight}>
              <TouchableOpacity
                onPress={() => onNavigate('Notifications')}
                style={styles.bellBtn}
                accessibilityLabel="Notifications"
              >
                <Bell size={22} color="#252525" strokeWidth={1.9} />
                {unreadCount > 0 && (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => onNavigate('Profile')}
                style={styles.profileBtn}
                accessibilityLabel="Profile"
              >
                <User size={18} color="#252525" strokeWidth={1.9} />
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                colors={['#F97316']}
                tintColor="#F97316"
              />
            }
          >
            {/* B. Promotional Banner Carousel */}
            <View style={styles.bannerWrapper}>
              <ScrollView
                ref={bannerScrollRef}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onMomentumScrollEnd={(e) => {
                  const idx = Math.round(e.nativeEvent.contentOffset.x / BANNER_WIDTH);
                  setActiveBanner(idx);
                }}
              >
                {banners.map((b) => (
                  <View key={b.id} style={[styles.bannerCard, { width: BANNER_WIDTH }]}>
                    <Image source={b.image} style={styles.bannerBgImage} resizeMode="cover" />
                    <View style={styles.bannerOverlay}>
                      <Text style={styles.bannerTitle} numberOfLines={1}>
                        {b.title}
                      </Text>
                      <Text style={styles.bannerSubtitle} numberOfLines={2}>
                        {b.subtitle}
                      </Text>
                      <TouchableOpacity
                        style={styles.bannerCta}
                        onPress={() => onNavigate(b.target)}
                        activeOpacity={0.85}
                      >
                        <Text style={styles.bannerCtaText}>{b.cta}</Text>
                        <ArrowRight size={15} color="#FFFFFF" strokeWidth={2.2} />
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </ScrollView>

              <View style={styles.dotsRow}>
                {banners.map((b, idx) => (
                  <View
                    key={b.id}
                    style={[
                      styles.dot,
                      activeBanner === idx ? styles.dotActive : styles.dotInactive,
                    ]}
                  />
                ))}
              </View>
            </View>

            {/* C. 3-Column Service Categories Grid */}
            <View style={styles.grid}>
              {SERVICE_CATEGORIES.map((cat) => (
                <TouchableOpacity
                  key={cat.id}
                  style={styles.catCard}
                  activeOpacity={0.85}
                  onPress={() => onNavigate(cat.target, cat.initialCategory ? { initialCategory: cat.initialCategory } : undefined)}
                >
                  <Text style={styles.catTitle} numberOfLines={2}>
                    {cat.title}
                  </Text>
                  <View style={styles.catBottom}>
                    <Image
                      source={cat.image}
                      style={styles.catImage}
                      resizeMode="contain"
                    />
                    <View style={styles.catArrowCircle}>
                      <ChevronRight size={12} color="#F97316" strokeWidth={2.5} />
                    </View>
                  </View>
                </TouchableOpacity>
              ))}
            </View>

            {/* E. Vehicle Challan Promotional Card */}
            <ImageBackground
              source={HERO_BANNER_IMG}
              style={styles.challanCard}
              imageStyle={styles.challanBgImage}
              resizeMode="cover"
            >
              <View style={styles.challanLeft}>
                <View style={styles.plateBadge}>
                  <Text style={styles.plateInd}>IND</Text>
                  <Text style={styles.plateNumber} numberOfLines={1}>
                    {regNo || 'ADD VEHICLE'}
                  </Text>
                </View>
              </View>

              <View style={styles.challanRight}>
                <Text style={styles.challanTitle} numberOfLines={1}>
                  {regNo ? `${regNo} Challan` : 'Vehicle Challans'}
                </Text>
                <Text style={styles.challanSub} numberOfLines={2}>
                  {regNo
                    ? 'Settle now to avoid heavy fines'
                    : 'Add your vehicle to track challans & services'}
                </Text>
                <TouchableOpacity
                  style={styles.challanBtn}
                  activeOpacity={0.85}
                  onPress={() => onNavigate('MyVehicle')}
                >
                  <Text style={styles.challanBtnText}>
                    {regNo ? 'Pay Now' : 'My Vehicles'}
                  </Text>
                  <ArrowRight size={14} color="#FFFFFF" strokeWidth={2.2} />
                </TouchableOpacity>
              </View>
            </ImageBackground>
          </ScrollView>
        </View>
        );
}

        const styles = StyleSheet.create({
          root: {
          flex: 1,
        backgroundColor: '#FFFDF9',
  },
        header: {
          flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 12,
        backgroundColor: '#FFFDF9',
        borderBottomWidth: 1,
        borderBottomColor: '#F3EDE4',
  },
        headerLeft: {
          flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-start',
        gap: 10,
  },
        menuBtn: {
          padding: 4,
  },
        brandCenter: {
          flexDirection: 'row',
        alignItems: 'center',
        gap: 9,
  },
        brandLogo: {
          width: 34,
        height: 34,
        borderRadius: 8,
        resizeMode: 'contain',
  },
        brandName: {
          fontSize: 16,
        fontWeight: '800',
        color: '#252525',
        letterSpacing: 0.4,
  },
        brandTagline: {
          fontSize: 10,
        color: '#777777',
        fontWeight: '500',
  },
        headerRight: {
          flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
  },
        bellBtn: {
          position: 'relative',
        padding: 4,
  },
        badge: {
          position: 'absolute',
        top: 0,
        right: 0,
        minWidth: 16,
        height: 16,
        borderRadius: 8,
        backgroundColor: '#EF4444',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 3,
  },
        badgeText: {
          color: '#FFFFFF',
        fontSize: 9,
        fontWeight: '800',
  },
        profileBtn: {
          width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: '#FFF3E6',
        borderWidth: 1,
        borderColor: '#FDBA74',
        alignItems: 'center',
        justifyContent: 'center',
  },
        scroll: {
          flex: 1,
  },
        scrollContent: {
          paddingHorizontal: 16,
        paddingTop: 14,
        paddingBottom: 100,
        gap: 16,
  },
        bannerWrapper: {
          position: 'relative',
        borderRadius: 18,
        overflow: 'hidden',
        backgroundColor: '#FFF3E0',
        borderWidth: 1,
        borderColor: '#FDE6C4',
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: {width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 6,
  },
        bannerCard: {
          height: 164,
        position: 'relative',
        justifyContent: 'center',
  },
        bannerBgImage: {
          ...StyleSheet.absoluteFillObject,
          width: '100%',
        height: '100%',
  },
        bannerOverlay: {
          paddingHorizontal: 18,
        paddingVertical: 16,
        maxWidth: '68%',
  },
        bannerTitle: {
          fontSize: 20,
        fontWeight: '800',
        color: '#252525',
  },
        bannerSubtitle: {
          fontSize: 12,
        color: '#555555',
        marginTop: 4,
        fontWeight: '500',
  },
        bannerCta: {
          marginTop: 14,
        alignSelf: 'flex-start',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: '#F97316',
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 20,
  },
        bannerCtaText: {
          color: '#FFFFFF',
        fontSize: 12,
        fontWeight: '700',
  },
        dotsRow: {
          position: 'absolute',
        bottom: 10,
        alignSelf: 'center',
        flexDirection: 'row',
        gap: 6,
  },
        dot: {
          height: 6,
        borderRadius: 3,
  },
        dotActive: {
          width: 16,
        backgroundColor: '#F97316',
  },
        dotInactive: {
          width: 6,
        backgroundColor: '#D1D5DB',
  },
        grid: {
          flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        rowGap: 10,
  },
        catCard: {
          width: '31.5%',
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        borderWidth: 1,
        borderColor: '#F1ECE4',
        padding: 10,
        height: 118,
        justifyContent: 'space-between',
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: {width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
  },
        catTitle: {
          fontSize: 11.5,
        fontWeight: '700',
        color: '#252525',
        lineHeight: 15,
  },
        catBottom: {
          flexDirection: 'row',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
  },
        catImage: {
          width: '74%',
          height: 70,
        },
        catArrowCircle: {
          position: 'absolute',
          bottom: 0,
          right: 0,
          width: 20,
          height: 20,
          borderRadius: 10,
          borderWidth: 1.2,
          borderColor: '#F97316',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#FFF7ED',
        },
        challanCard: {
          flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#FFF5E6',
        borderRadius: 18,
        borderWidth: 1,
        borderColor: '#FDE0B6',
        padding: 14,
        minHeight: 118,
        overflow: 'hidden',
        gap: 12,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: {width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
  },
        challanBgImage: {
          borderRadius: 18,
  },
        challanLeft: {
          alignSelf: 'flex-start',
        width: 110,
  },
        plateBadge: {
          flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#1E293B',
        borderRadius: 6,
        paddingHorizontal: 8,
        paddingVertical: 4,
        gap: 5,
  },
        plateInd: {
          color: '#93C5FD',
        fontSize: 8,
        fontWeight: '800',
  },
        plateNumber: {
          color: '#FFFFFF',
        fontSize: 10,
        fontWeight: '800',
        letterSpacing: 0.5,
  },
        challanCarBox: {
          width: 80,
        height: 48,
        alignItems: 'center',
        justifyContent: 'center',
  },
        challanRight: {
          flex: 1,
        alignItems: 'flex-end',
  },
        challanTitle: {
          fontSize: 14,
        fontWeight: '800',
        color: '#252525',
  },
        challanSub: {
          fontSize: 11,
        color: '#777777',
        marginTop: 2,
        textAlign: 'right',
  },
        challanBtn: {
          marginTop: 10,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        backgroundColor: '#F97316',
        paddingHorizontal: 14,
        paddingVertical: 7,
        borderRadius: 18,
  },
        challanBtnText: {
          color: '#FFFFFF',
        fontSize: 12,
        fontWeight: '700',
  },
});
