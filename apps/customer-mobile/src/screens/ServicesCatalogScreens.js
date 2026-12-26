import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  TextInput,
  Image,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
import {
  ChevronLeft,
  Search,
  Clock,
  CheckCircle2,
  ShieldCheck,
  Wrench,
} from 'lucide-react-native';
import { COLORS } from '../theme/colors';
import { fetchServices } from '../services/api';

const CATEGORIES = [
  'All',
  'Periodic',
  'Engine',
  'AC & Electrical',
  'Brakes & Suspension',
  'Wheels & Tyres',
  'Detailing',
  'Body & Paint',
];

const ACCENT_ORANGE = '#F97316';

export function ServicesCatalogScreen({ services: propServices = null, initialCategory = 'All', onBack, onViewDetails, onBookNow }) {
  const [services, setServices] = useState(Array.isArray(propServices) ? propServices : []);
  const [loading, setLoading] = useState(!Array.isArray(propServices) || propServices.length === 0);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState(initialCategory || 'All');

  useEffect(() => {
    setActiveCategory(initialCategory || 'All');
  }, [initialCategory]);

  useEffect(() => {
    if (Array.isArray(propServices)) {
      setServices(propServices);
      setLoading(false);
    }
  }, [propServices]);

  useEffect(() => {
    let mounted = true;
    fetchServices()
      .then((data) => {
        if (mounted) {
          setServices(data);
          setLoading(false);
        }
      })
      .catch(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const filtered = services.filter((s) => {
    const matchesCat = activeCategory === 'All' || s.category === activeCategory;
    const matchesSearch =
      !search.trim() ||
      s.name.toLowerCase().includes(search.trim().toLowerCase()) ||
      s.description.toLowerCase().includes(search.trim().toLowerCase());
    return matchesCat && matchesSearch;
  });

  return (
    <View style={styles.container}>
      <View style={[styles.topHeader, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 12, backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.border }]}>
        <TouchableOpacity onPress={onBack} style={{ width: 34, height: 34, alignItems: 'center', justifyContent: 'center' }}>
          <ChevronLeft size={22} color="#1A1A1A" strokeWidth={2} />
        </TouchableOpacity>
        <Text style={[styles.pageTitle, { fontSize: 18, fontWeight: '700', color: '#1A1A1A' }]}>Our Car Care Services</Text>
        <View style={{ width: 34 }} />
      </View>

      <View style={styles.filterBox}>
        <View style={styles.searchRow}>
          <Search size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Search services..."
            placeholderTextColor={COLORS.textSecondary}
          />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.catScroll}
        >
          {CATEGORIES.map((cat) => {
            const active = activeCategory === cat;
            return (
              <TouchableOpacity
                key={cat}
                onPress={() => setActiveCategory(cat)}
                style={[styles.catChip, active && styles.catChipActive]}
              >
                <Text style={[styles.catText, active && styles.catTextActive]}>
                  {cat}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={ACCENT_ORANGE} />
          <Text style={styles.loadingText}>Loading services...</Text>
        </View>
      ) : filtered.length === 0 ? (
        <View style={styles.centerBox}>
          <Wrench size={40} color={COLORS.textSecondary} strokeWidth={1.5} />
          <Text style={styles.emptyTitle}>No services found</Text>
          <Text style={styles.emptySub}>Try another search term or category filter.</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.gridScroll} showsVerticalScrollIndicator={false}>
          <View style={styles.gridWrap}>
            {filtered.map((srv) => (
              <TouchableOpacity
                key={srv.id}
                activeOpacity={0.85}
                onPress={() => onViewDetails(srv)}
                style={styles.card}
              >
                <Image
                  source={{ uri: srv.image }}
                  style={styles.cardImage}
                  resizeMode="cover"
                />
                <View style={styles.cardBody}>
                  <View>
                    <Text style={styles.cardCat} numberOfLines={1}>{srv.category}</Text>
                    <Text style={styles.cardTitle} numberOfLines={1}>{srv.name}</Text>
                    <Text style={styles.cardDesc} numberOfLines={2}>
                      {srv.description}
                    </Text>
                  </View>
                  <Text style={styles.cardPrice}>
                    ₹{Number(srv.price || 0).toLocaleString('en-IN')}
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.bookBtn}
                  activeOpacity={0.85}
                  onPress={(e) => {
                    e.stopPropagation();
                    onBookNow(srv);
                  }}
                >
                  <Text style={styles.bookBtnText}>Book</Text>
                </TouchableOpacity>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      )}
    </View>
  );
}

export function ServiceDetailsScreen({ service, onBack, onBookNow, onFindCenters }) {
  if (!service) return null;

  return (
    <View style={styles.container}>
      <View style={styles.detailHeader}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <ChevronLeft size={22} color={COLORS.textPrimary} strokeWidth={2} />
        </TouchableOpacity>
        <Text style={styles.detailHeaderTitle}>Service Details</Text>
        <View style={{ width: 34 }} />
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 100 }}>
        <Image
          source={{ uri: service.image }}
          style={styles.detailImage}
          resizeMode="cover"
        />

        <View style={styles.detailContent}>
          <Text style={styles.cardCat}>{service.category}</Text>
          <Text style={styles.detailTitle}>{service.name}</Text>

          <View style={styles.detailMetaRow}>
            <Text style={styles.detailPrice}>
              ₹{Number(service.price).toLocaleString('en-IN')}
            </Text>
            {service.duration ? (
              <View style={styles.durationBadge}>
                <Clock size={14} color={COLORS.textSecondary} strokeWidth={1.75} />
                <Text style={styles.durationText}>{service.duration}</Text>
              </View>
            ) : null}
          </View>

          <Text style={styles.detailDesc}>{service.description}</Text>

          {Array.isArray(service.inclusions) && service.inclusions.length > 0 && (
            <View style={styles.infoCard}>
              <Text style={styles.infoCardTitle}>What&apos;s Included</Text>
              {service.inclusions.map((item) => (
                <View key={item} style={styles.infoRow}>
                  <CheckCircle2 size={16} color={COLORS.success} strokeWidth={2} />
                  <Text style={styles.infoRowText}>{item}</Text>
                </View>
              ))}
            </View>
          )}

          {Array.isArray(service.benefits) && service.benefits.length > 0 && (
            <View style={styles.infoCard}>
              <Text style={styles.infoCardTitle}>Key Benefits</Text>
              {service.benefits.map((b) => (
                <View key={b} style={styles.infoRow}>
                  <ShieldCheck size={16} color={ACCENT_ORANGE} strokeWidth={2} />
                  <Text style={styles.infoRowText}>{b}</Text>
                </View>
              ))}
            </View>
          )}

          {onFindCenters && (
            <TouchableOpacity
              style={styles.detailFindBtn}
              onPress={() => onFindCenters(service)}
            >
              <Text style={styles.detailFindBtnText}>Find Service Centers</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={styles.detailBookBtn}
            onPress={() => onBookNow(service)}
          >
            <Text style={styles.detailBookBtnText}>
              Book Now • ₹{Number(service.price).toLocaleString('en-IN')}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  topHeader: {
    backgroundColor: COLORS.white,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  pageTitle: { fontSize: 22, fontWeight: '900', color: '#171717' },
  filterBox: {
    backgroundColor: COLORS.white,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    gap: 10,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 42,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, color: '#171717' },
  catScroll: { gap: 8, paddingRight: 8 },
  catChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
  },
  catChipActive: { backgroundColor: ACCENT_ORANGE },
  catText: { fontSize: 12, fontWeight: '700', color: '#4B5563' },
  catTextActive: { color: COLORS.white },
  centerBox: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 8 },
  loadingText: { fontSize: 13, color: COLORS.textSecondary },
  emptyTitle: { fontSize: 16, fontWeight: '800', color: '#171717' },
  emptySub: { fontSize: 12, color: COLORS.textSecondary, textAlign: 'center' },
  gridScroll: { padding: 12, paddingBottom: 100 },
  gridWrap: { gap: 0 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 12,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  cardImage: { width: 96, height: 96, borderRadius: 12, backgroundColor: '#E5E7EB' },
  cardBody: { flex: 1, marginHorizontal: 12, justifyContent: 'space-between', minHeight: 96 },
  cardCat: { fontSize: 10, fontWeight: '800', color: ACCENT_ORANGE, textTransform: 'uppercase' },
  cardTitle: { fontSize: 13, fontWeight: '800', color: '#171717', marginTop: 2 },
  cardDesc: { fontSize: 11, color: '#6B7280', marginTop: 3, lineHeight: 15 },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  cardPrice: { fontSize: 14, fontWeight: '900', color: '#171717' },
  cardActions: { flexDirection: 'row', gap: 8 },
  viewBtn: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  viewBtnText: { fontSize: 12, fontWeight: '700', color: '#374151' },
  bookBtn: {
    backgroundColor: ACCENT_ORANGE,
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    alignSelf: 'flex-end',
  },
  bookBtnText: { fontSize: 12, fontWeight: '800', color: COLORS.white },
  findCenterBtn: {
    borderWidth: 1,
    borderColor: ACCENT_ORANGE,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  findCenterBtnText: { fontSize: 12, fontWeight: '700', color: ACCENT_ORANGE },
  detailFindBtn: {
    borderWidth: 1.5,
    borderColor: ACCENT_ORANGE,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 8,
  },
  detailFindBtnText: { color: ACCENT_ORANGE, fontSize: 15, fontWeight: '800' },
  detailHeader: {
    height: 56,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  detailHeaderTitle: { fontSize: 17, fontWeight: '800', color: '#171717' },
  detailImage: { width: '100%', height: 220, backgroundColor: '#E5E7EB' },
  detailContent: { padding: 16, gap: 10 },
  detailTitle: { fontSize: 22, fontWeight: '900', color: '#171717' },
  detailMetaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  detailPrice: { fontSize: 22, fontWeight: '900', color: ACCENT_ORANGE },
  durationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.white,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  durationText: { fontSize: 12, fontWeight: '700', color: '#4B5563' },
  detailDesc: { fontSize: 14, color: '#4B5563', lineHeight: 20 },
  infoCard: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    gap: 8,
    marginTop: 4,
  },
  infoCardTitle: { fontSize: 15, fontWeight: '800', color: '#171717' },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  infoRowText: { fontSize: 13, color: '#374151', flex: 1 },
  detailBookBtn: {
    backgroundColor: ACCENT_ORANGE,
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 8,
  },
  detailBookBtnText: { color: COLORS.white, fontSize: 15, fontWeight: '800' },
});
