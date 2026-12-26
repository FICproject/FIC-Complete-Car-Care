import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { ChevronLeft, Crown, CheckCircle2, Droplets } from 'lucide-react-native';
import { fetchMembershipPlans, purchaseMembershipApi } from '../services/api';
import { realtimeClient } from '../services/realtime';
import AppRefreshControl from '../components/AppRefreshControl';

export default function MembershipPlansScreen({
  myMemberships = [],
  onBack,
  onPurchased,
}) {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [purchasingId, setPurchasingId] = useState('');

  const loadPlans = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchMembershipPlans();
      setPlans(Array.isArray(list) ? list : []);
    } catch {
      setPlans([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPlans();
    const unsub = realtimeClient?.on?.('membership_plans_updated', () => {
      loadPlans();
    });
    return () => {
      if (typeof unsub === 'function') unsub();
    };
  }, [loadPlans]);

  const activeSub = (myMemberships || []).find(
    (m) => String(m.status || '').toLowerCase() === 'active'
  );

  const handleSelectPlan = async (plan) => {
    const planId = plan._id || plan.id;
    if (!planId || purchasingId) return;
    setPurchasingId(planId);
    try {
      await purchaseMembershipApi({ planId, paymentMethod: 'online' });
      Alert.alert('Membership Activated', `${plan.name} membership is now active!`);
      if (onPurchased) await onPurchased();
    } catch (err) {
      Alert.alert('Purchase Failed', err?.message || 'Unable to activate membership.');
    } finally {
      setPurchasingId('');
    }
  };

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <ChevronLeft size={22} color="#1E293B" strokeWidth={2} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Membership Plans</Text>
        <View style={{ width: 34 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={<AppRefreshControl refreshing={loading} onRefresh={loadPlans} />}
      >
        <Text style={styles.subtitle}>
          Save on regular exterior &amp; interior car washes across all participating CCCP hubs.
        </Text>

        {activeSub && (
          <View style={styles.activeBanner}>
            <View style={styles.activeBannerTop}>
              <Crown size={18} color="#FF6B00" />
              <Text style={styles.activeBannerTitle}>
                Active: {activeSub.planName || activeSub.planId?.name || 'Membership'}
              </Text>
            </View>
            <Text style={styles.activeBannerMeta}>
              Remaining: {activeSub.remainingExterior ?? activeSub.exteriorWashes ?? 0} Exterior •{' '}
              {activeSub.remainingInterior ?? activeSub.interiorCleanings ?? 0} Interior
            </Text>
            {activeSub.expiresAt && (
              <Text style={styles.activeBannerExp}>
                Expires: {new Date(activeSub.expiresAt).toLocaleDateString('en-IN')}
              </Text>
            )}
          </View>
        )}

        {loading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color="#FF6B00" />
            <Text style={styles.loadingText}>Loading membership plans...</Text>
          </View>
        ) : plans.length === 0 ? (
          <View style={styles.emptyCard}>
            <Droplets size={36} color="#FF6B00" />
            <Text style={styles.emptyTitle}>No Active Membership Plans</Text>
            <Text style={styles.emptySub}>
              Check back soon for new Car Wash Membership plans.
            </Text>
          </View>
        ) : (
          plans.map((plan) => {
            const id = plan._id || plan.id;
            const popular = Boolean(plan.isPopular || plan.isHighlighted);
            const busy = purchasingId === id;
            return (
              <View
                key={id}
                style={[styles.planCard, popular && styles.planCardPopular]}
              >
                <View style={styles.planTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.planName}>{plan.name}</Text>
                    <Text style={styles.planDuration}>
                      {plan.durationLabel || `${plan.durationMonths || 1} Month(s)`}
                    </Text>
                  </View>
                  {popular && (
                    <View style={styles.popularBadge}>
                      <Text style={styles.popularText}>Popular</Text>
                    </View>
                  )}
                </View>

                <Text style={styles.planPrice}>
                  ₹{Number(plan.price || 0).toLocaleString('en-IN')}
                </Text>

                <View style={styles.benefitsRow}>
                  <CheckCircle2 size={15} color="#FF6B00" />
                  <Text style={styles.benefitText}>
                    {plan.exteriorWashes || 0} Exterior Washes &amp; {plan.interiorCleanings || 0} Interior Cleanings
                  </Text>
                </View>
                {plan.description ? (
                  <Text style={styles.planDesc}>{plan.description}</Text>
                ) : null}

                <TouchableOpacity
                  style={[styles.selectBtn, busy && { opacity: 0.6 }]}
                  disabled={busy}
                  onPress={() => handleSelectPlan(plan)}
                >
                  {busy ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <Text style={styles.selectBtnText}>Select {plan.name} Plan</Text>
                  )}
                </TouchableOpacity>
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FAF7F2' },
  header: {
    height: 56,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#EFECE6',
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 17, fontWeight: '800', color: '#1E293B' },
  scroll: { padding: 16, paddingBottom: 110, gap: 14 },
  subtitle: { fontSize: 12.5, color: '#64748B', lineHeight: 18 },
  activeBanner: {
    backgroundColor: '#FFF3E8',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#FDBA74',
    padding: 14,
    gap: 4,
  },
  activeBannerTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  activeBannerTitle: { fontSize: 14, fontWeight: '800', color: '#1E293B' },
  activeBannerMeta: { fontSize: 12, fontWeight: '700', color: '#FF6B00' },
  activeBannerExp: { fontSize: 11, color: '#64748B' },
  centerBox: { paddingVertical: 40, alignItems: 'center', gap: 10 },
  loadingText: { fontSize: 12, color: '#64748B' },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#EFECE6',
    padding: 24,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: { fontSize: 15, fontWeight: '800', color: '#1E293B' },
  emptySub: { fontSize: 12, color: '#64748B', textAlign: 'center' },
  planCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#EFECE6',
    padding: 16,
    gap: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  planCardPopular: { borderColor: '#FF6B00', borderWidth: 1.5 },
  planTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  planName: { fontSize: 16, fontWeight: '800', color: '#1E293B' },
  planDuration: { fontSize: 12, color: '#64748B', marginTop: 2 },
  popularBadge: {
    backgroundColor: '#FFF3E8',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  popularText: { fontSize: 11, fontWeight: '800', color: '#FF6B00' },
  planPrice: { fontSize: 22, fontWeight: '900', color: '#FF6B00' },
  benefitsRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  benefitText: { fontSize: 12.5, fontWeight: '600', color: '#1E293B', flex: 1 },
  planDesc: { fontSize: 12, color: '#64748B', lineHeight: 17 },
  selectBtn: {
    marginTop: 4,
    backgroundColor: '#FF6B00',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  selectBtnText: { color: '#FFFFFF', fontSize: 13.5, fontWeight: '800' },
});
