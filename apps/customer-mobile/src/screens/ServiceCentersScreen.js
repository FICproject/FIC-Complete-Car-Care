import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Modal,
  Linking,
} from 'react-native';
import {
  ChevronLeft,
  Search,
  MapPin,
  Star,
  Phone,
  Navigation,
  X,
  Crosshair,
} from 'lucide-react-native';
import { COLORS } from '../theme/colors';
import AppRefreshControl from '../components/AppRefreshControl';
import { fetchServiceCenters, fetchCenterServices } from '../services/api';

export default function ServiceCentersScreen({
  onBack,
  selectedService = null,
  onBookService,
  centers: propCenters = [],
  services: propServices = [],
}) {
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState('list'); // 'list' | 'map'
  const [openOnly, setOpenOnly] = useState(false);
  const [selectedCenter, setSelectedCenter] = useState(null);
  const [liveCenters, setLiveCenters] = useState(propCenters);
  const [refreshing, setRefreshing] = useState(false);
  const [centerServices, setCenterServices] = useState([]);

  useEffect(() => {
    setLiveCenters(propCenters);
  }, [propCenters]);

  useEffect(() => {
    let mounted = true;
    if (!propCenters || propCenters.length === 0) {
      fetchServiceCenters()
        .then((list) => {
          if (mounted) setLiveCenters(list);
        })
        .catch(() => {});
    }
    return () => {
      mounted = false;
    };
  }, [propCenters]);

  useEffect(() => {
    let mounted = true;
    if (!selectedCenter?.id) {
      setCenterServices([]);
      return;
    }
    fetchCenterServices(selectedCenter.id)
      .then((list) => {
        if (mounted) setCenterServices(list);
      })
      .catch(() => {
        if (mounted) setCenterServices([]);
      });
    return () => {
      mounted = false;
    };
  }, [selectedCenter?.id]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return liveCenters.filter((c) => {
      const matchQ =
        !q ||
        (c.name || '').toLowerCase().includes(q) ||
        (c.city || '').toLowerCase().includes(q) ||
        (c.area || '').toLowerCase().includes(q) ||
        (c.pincode || '').includes(q);
      const matchOpen = !openOnly || c.isOpen !== false;
      return matchQ && matchOpen;
    });
  }, [liveCenters, search, openOnly]);

  if (selectedCenter) {
    const centerServiceNames = selectedCenter.services || [];
    const fallbackMatched = propServices.filter(
      (s) =>
        centerServiceNames.length > 0 &&
        centerServiceNames.some(
          (n) =>
            String(s.name || '').toLowerCase().includes(String(n).toLowerCase()) ||
            String(n).toLowerCase().includes(String(s.name || '').toLowerCase())
        )
    );
    const displayServices = centerServices.length > 0 ? centerServices : fallbackMatched;

    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => setSelectedCenter(null)} style={styles.backBtn}>
            <ChevronLeft size={22} color={COLORS.textPrimary} strokeWidth={2} />
          </TouchableOpacity>
          <Text style={styles.headerTitle} numberOfLines={1}>{selectedCenter.name}</Text>
          <View style={{ width: 34 }} />
        </View>

        <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: 100 }]} showsVerticalScrollIndicator={false}>
          <View style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.cardTitle}>{selectedCenter.name}</Text>
              <View style={styles.openBadge}>
                <Text style={styles.openText}>{selectedCenter.isOpen === false ? 'Closed' : 'Open'}</Text>
              </View>
            </View>
            <Text style={styles.addressText}>{selectedCenter.address || `${selectedCenter.area}, ${selectedCenter.city}`}</Text>
            <View style={styles.metaRow}>
              <View style={styles.row}>
                <Star size={14} color={COLORS.primary} strokeWidth={2} />
                <Text style={styles.metaText}>{selectedCenter.rating || '4.8'} ({selectedCenter.reviews || 120} reviews)</Text>
              </View>
              <Text style={[styles.metaText, { color: COLORS.primary }]}>{selectedCenter.distance || '2.4 km'} away</Text>
            </View>
            <View style={{ backgroundColor: COLORS.background, padding: 12, borderRadius: 12, gap: 4 }}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: COLORS.textPrimary }}>
                Hours: {selectedCenter.hours || 'Mon - Sun: 8:00 AM - 8:00 PM'}
              </Text>
              <Text style={{ fontSize: 12, color: COLORS.textSecondary }}>
                Phone: {selectedCenter.phone || '+91 98765 43210'}
              </Text>
            </View>
            <View style={styles.actionsRow}>
              <TouchableOpacity
                style={styles.outlineBtn}
                onPress={() => Linking.openURL(`tel:${selectedCenter.phone || '+919876543210'}`)}
              >
                <Phone size={15} color={COLORS.textPrimary} strokeWidth={1.75} />
                <Text style={styles.outlineText}>Call Center</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={() =>
                  Linking.openURL(
                    `https://maps.google.com/?q=${encodeURIComponent(selectedCenter.address || selectedCenter.name || '')}`
                  )
                }
              >
                <Navigation size={15} color={COLORS.white} strokeWidth={1.75} />
                <Text style={styles.primaryText}>Get Directions</Text>
              </TouchableOpacity>
            </View>
          </View>

          <Text style={{ fontSize: 16, fontWeight: '800', color: COLORS.textPrimary, marginTop: 4 }}>Available Services</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10 }}>
            {displayServices.map((srv) => (
              <View
                key={srv.id}
                style={{
                  width: '48.4%',
                  backgroundColor: COLORS.white,
                  borderRadius: 16,
                  padding: 12,
                  borderWidth: 1,
                  borderColor: COLORS.border,
                  justifyContent: 'space-between',
                  gap: 6,
                }}
              >
                <View>
                  <Text style={{ fontSize: 10, fontWeight: '800', color: '#F97316', textTransform: 'uppercase' }}>{srv.category}</Text>
                  <Text style={{ fontSize: 13, fontWeight: '800', color: COLORS.textPrimary, marginTop: 2 }} numberOfLines={1}>{srv.name}</Text>
                  <Text style={{ fontSize: 11, color: COLORS.textSecondary, marginTop: 2 }} numberOfLines={2}>{srv.description}</Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 }}>
                  <Text style={{ fontSize: 14, fontWeight: '800', color: COLORS.textPrimary }}>₹{srv.price}</Text>
                  <TouchableOpacity
                    style={{ backgroundColor: '#F97316', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 }}
                    onPress={() => onBookService && onBookService(selectedCenter, srv)}
                  >
                    <Text style={{ color: COLORS.white, fontSize: 11, fontWeight: '800' }}>Book</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <ChevronLeft size={22} color={COLORS.textPrimary} strokeWidth={2} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Service Centers</Text>
        <View style={{ width: 34 }} />
      </View>

      <View style={styles.controls}>
        <View style={styles.searchRow}>
          <Search size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Search city, area, or PIN code..."
            placeholderTextColor={COLORS.textSecondary}
          />
          <TouchableOpacity
            onPress={() => setSearch('Indiranagar')}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
              backgroundColor: '#FFF7ED',
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderRadius: 8,
            }}
          >
            <Crosshair size={14} color="#EA580C" strokeWidth={2} />
            <Text style={{ fontSize: 12, fontWeight: '700', color: '#EA580C' }}>Near Me</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: 100 }]}
        refreshControl={
          <AppRefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchServiceCenters()
                .then((list) => {
                  if (Array.isArray(list)) setLiveCenters(list);
                })
                .catch(() => {})
                .finally(() => setRefreshing(false));
            }}
          />
        }
      >
        {filtered.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>No service centers found near your search.</Text>
          </View>
        ) : (
          filtered.map((c) => (
            <TouchableOpacity
              key={c.id}
              style={styles.card}
              onPress={() => setSelectedCenter(c)}
            >
              <View style={styles.rowBetween}>
                <Text style={styles.cardTitle}>{c.name}</Text>
                <View style={styles.openBadge}>
                  <Text style={styles.openText}>{c.isOpen === false ? 'Closed' : 'Open'}</Text>
                </View>
              </View>
              <Text style={styles.addressText}>{c.address || `${c.area}, ${c.city}`}</Text>
              <View style={styles.metaRow}>
                <View style={styles.row}>
                  <Star size={14} color={COLORS.primary} strokeWidth={2} />
                  <Text style={styles.metaText}>{c.rating || '4.8'} ({c.reviews || 120})</Text>
                </View>
                <Text style={styles.metaText}>{c.distance || '2.4 km'}</Text>
              </View>

              <View style={styles.actionsRow}>
                <TouchableOpacity
                  style={styles.outlineBtn}
                  onPress={() => Linking.openURL(`tel:${c.phone || '+919876543210'}`)}
                >
                  <Phone size={14} color={COLORS.textPrimary} strokeWidth={1.75} />
                  <Text style={styles.outlineText}>Call</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.primaryBtn}
                  onPress={() =>
                    Linking.openURL(
                      `https://maps.google.com/?q=${encodeURIComponent(c.address || c.name)}`
                    )
                  }
                >
                  <Navigation size={14} color={COLORS.white} strokeWidth={1.75} />
                  <Text style={styles.primaryText}>Directions</Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { height: 56, backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.border, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backBtn: { padding: 6 },
  headerTitle: { fontSize: 16, fontWeight: '800', color: COLORS.textPrimary },
  controls: { padding: 14, gap: 10, backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  searchRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.background, borderWidth: 1, borderColor: COLORS.border, borderRadius: 14, paddingHorizontal: 12, height: 44, gap: 8 },
  searchInput: { flex: 1, fontSize: 13, color: COLORS.textPrimary },
  filterRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  chip: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 16, borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.white },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary },
  chipTextActive: { color: COLORS.white },
  toggleRow: { flexDirection: 'row', backgroundColor: COLORS.background, borderRadius: 14, padding: 3, borderWidth: 1, borderColor: COLORS.border },
  toggleBtn: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 11 },
  toggleBtnActive: { backgroundColor: COLORS.primary },
  toggleText: { fontSize: 11, fontWeight: '700', color: COLORS.textSecondary },
  toggleTextActive: { color: COLORS.white },
  mapPlaceholder: { margin: 14, padding: 24, borderRadius: 20, backgroundColor: '#FFF3E4', borderWidth: 1, borderColor: COLORS.border, alignItems: 'center', gap: 6 },
  mapTitle: { fontSize: 14, fontWeight: '800', color: COLORS.textPrimary },
  mapSub: { fontSize: 12, color: COLORS.textSecondary, textAlign: 'center' },
  scroll: { padding: 16, gap: 12 },
  emptyBox: { padding: 24, alignItems: 'center' },
  emptyText: { fontSize: 13, color: COLORS.textSecondary },
  card: { backgroundColor: COLORS.white, borderRadius: 20, padding: 16, borderWidth: 1, borderColor: COLORS.border, gap: 8 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  cardTitle: { fontSize: 15, fontWeight: '800', color: COLORS.textPrimary, flex: 1 },
  openBadge: { backgroundColor: '#E7F6EE', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10 },
  openText: { fontSize: 11, fontWeight: '800', color: COLORS.success },
  addressText: { fontSize: 12, color: COLORS.textSecondary },
  metaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  metaText: { fontSize: 12, fontWeight: '600', color: COLORS.textPrimary },
  actionsRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
  outlineBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderWidth: 1, borderColor: COLORS.border, borderRadius: 14, paddingVertical: 9 },
  outlineText: { fontSize: 12, fontWeight: '700', color: COLORS.textPrimary },
  primaryBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: COLORS.primary, borderRadius: 14, paddingVertical: 9 },
  primaryText: { fontSize: 12, fontWeight: '800', color: COLORS.white },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: COLORS.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, gap: 10 },
});
