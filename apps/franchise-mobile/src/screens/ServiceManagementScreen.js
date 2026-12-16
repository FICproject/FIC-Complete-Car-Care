import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  TextInput,
  Modal,
  Switch,
  Alert,
  ActivityIndicator,
  StyleSheet,
  ScrollView,
  SafeAreaView,
} from 'react-native';

const API_BASE = 'http://10.0.2.2:5000/api/v1';

export default function ServiceManagementScreen({ token, onBack }) {
  const [services, setServices] = useState([]);
  const [masterCatalog, setMasterCatalog] = useState([]);
  const [stats, setStats] = useState({ total: 0, active: 0, pending: 0, inactive: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const [modalVisible, setModalVisible] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    masterServiceId: '',
    serviceName: '',
    category: 'Periodic Maintenance',
    description: '',
    price: '',
    vehicleType: 'Four Wheeler',
    estimatedDuration: '90 mins',
    availability: true,
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [frRes, mRes] = await Promise.all([
        fetch(`${API_BASE}/services/franchise`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        }),
        fetch(`${API_BASE}/services/master`),
      ]);
      const frJson = await frRes.json().catch(() => null);
      const mJson = await mRes.json().catch(() => null);
      if (frRes.ok && frJson?.success) {
        setServices(frJson.data?.services || []);
        setStats(frJson.data?.stats || { total: 0, active: 0, pending: 0, inactive: 0 });
      }
      if (mRes.ok && mJson?.success) {
        setMasterCatalog(mJson.data || []);
      }
    } catch {
      Alert.alert('Error', 'Unable to load services from server.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openAdd = () => {
    setEditing(null);
    setForm({
      masterServiceId: '',
      serviceName: '',
      category: 'Periodic Maintenance',
      description: '',
      price: '',
      vehicleType: 'Four Wheeler',
      estimatedDuration: '90 mins',
      availability: true,
    });
    setModalVisible(true);
  };

  const openEdit = (srv) => {
    setEditing(srv);
    setForm({
      masterServiceId: srv.masterServiceId || '',
      serviceName: srv.serviceName,
      category: srv.category,
      description: srv.description || '',
      price: String(srv.price),
      vehicleType: srv.vehicleType || 'Four Wheeler',
      estimatedDuration: srv.estimatedDuration || '90 mins',
      availability: Boolean(srv.availability),
    });
    setModalVisible(true);
  };

  const handleSave = async (isDraft = false) => {
    if (!form.serviceName.trim() || !form.price) {
      Alert.alert('Validation', 'Service name and price are required.');
      return;
    }
    setSaving(true);
    try {
      const url = editing ? `${API_BASE}/services/franchise/${editing._id}` : `${API_BASE}/services/franchise`;
      const res = await fetch(url, {
        method: editing ? 'PATCH' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          ...form,
          price: Number(form.price),
          isDraft,
          resubmit: !isDraft && editing && (editing.approvalStatus === 'Rejected' || editing.approvalStatus === 'Draft'),
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        Alert.alert('Error', json?.message || 'Failed to save service');
        return;
      }
      setModalVisible(false);
      await loadData();
    } catch {
      Alert.alert('Error', 'Network error while saving service.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (srv) => {
    Alert.alert('Delete Service', `Remove "${srv.serviceName}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await fetch(`${API_BASE}/services/franchise/${srv._id}`, {
            method: 'DELETE',
            headers: token ? { Authorization: `Bearer ${token}` } : {},
          });
          await loadData();
        },
      },
    ]);
  };

  const toggleAvailability = async (srv) => {
    await fetch(`${API_BASE}/services/franchise/${srv._id}/availability`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ availability: !srv.availability }),
    });
    await loadData();
  };

  const filtered = services.filter((s) => {
    const matchesSearch = !search || s.serviceName.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = filter === 'All' || s.approvalStatus === filter;
    return matchesSearch && matchesFilter;
  });

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Service Management</Text>
        <TouchableOpacity style={styles.addBtn} onPress={openAdd}>
          <Text style={styles.addBtnText}>+ Add Service</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statCard}><Text style={styles.statLabel}>Total</Text><Text style={styles.statVal}>{stats.total}</Text></View>
        <View style={styles.statCard}><Text style={styles.statLabel}>Active</Text><Text style={[styles.statVal, { color: '#059669' }]}>{stats.active}</Text></View>
        <View style={styles.statCard}><Text style={styles.statLabel}>Pending</Text><Text style={[styles.statVal, { color: '#D97706' }]}>{stats.pending}</Text></View>
        <View style={styles.statCard}><Text style={styles.statLabel}>Inactive</Text><Text style={[styles.statVal, { color: '#64748B' }]}>{stats.inactive}</Text></View>
      </View>

      <TextInput
        style={styles.searchInput}
        value={search}
        onChangeText={setSearch}
        placeholder="Search services..."
      />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterRow}>
        {['All', 'Approved', 'Pending', 'Rejected', 'Draft'].map((f) => (
          <TouchableOpacity
            key={f}
            onPress={() => setFilter(f)}
            style={[styles.filterChip, filter === f && styles.filterChipActive]}
          >
            <Text style={[styles.filterText, filter === f && styles.filterTextActive]}>{f}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {loading ? (
        <ActivityIndicator size="large" color="#2563EB" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item._id}
          ListEmptyComponent={<Text style={styles.emptyText}>No services found. Tap + Add Service to get started.</Text>}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.cardTop}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.catText}>{item.category}</Text>
                  <Text style={styles.nameText}>{item.serviceName}</Text>
                </View>
                <View style={styles.badge}><Text style={styles.badgeText}>{item.approvalStatus}</Text></View>
              </View>
              <Text style={styles.metaText}>₹{item.price} • {item.estimatedDuration} • {item.vehicleType}</Text>
              {item.approvalStatus === 'Rejected' && item.rejectionReason ? (
                <Text style={styles.rejectText}>Reason: {item.rejectionReason}</Text>
              ) : null}
              <View style={styles.cardActions}>
                <TouchableOpacity onPress={() => toggleAvailability(item)} style={styles.actionBtn}>
                  <Text style={styles.actionText}>{item.availability ? 'Available' : 'Unavailable'}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => openEdit(item)} style={styles.actionBtn}>
                  <Text style={styles.actionText}>Edit</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => handleDelete(item)} style={styles.actionBtn}>
                  <Text style={[styles.actionText, { color: '#DC2626' }]}>Delete</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      )}

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <ScrollView style={styles.modalCard}>
            <Text style={styles.modalTitle}>{editing ? 'Edit Service' : 'Add Service'}</Text>
            <TextInput style={styles.input} placeholder="Service Name" value={form.serviceName} onChangeText={(v) => setForm((p) => ({ ...p, serviceName: v }))} />
            <TextInput style={styles.input} placeholder="Category" value={form.category} onChangeText={(v) => setForm((p) => ({ ...p, category: v }))} />
            <TextInput style={styles.input} placeholder="Price (₹)" keyboardType="numeric" value={form.price} onChangeText={(v) => setForm((p) => ({ ...p, price: v }))} />
            <TextInput style={styles.input} placeholder="Estimated Duration (e.g. 90 mins)" value={form.estimatedDuration} onChangeText={(v) => setForm((p) => ({ ...p, estimatedDuration: v }))} />
            <TextInput style={styles.input} placeholder="Description" multiline value={form.description} onChangeText={(v) => setForm((p) => ({ ...p, description: v }))} />
            <View style={styles.switchRow}>
              <Text style={styles.metaText}>Available for Booking</Text>
              <Switch value={form.availability} onValueChange={(v) => setForm((p) => ({ ...p, availability: v }))} />
            </View>
            <View style={styles.modalBtns}>
              <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.cancelBtn}><Text>Cancel</Text></TouchableOpacity>
              <TouchableOpacity onPress={() => handleSave(true)} style={styles.draftBtn}><Text>Save Draft</Text></TouchableOpacity>
              <TouchableOpacity disabled={saving} onPress={() => handleSave(false)} style={styles.submitBtn}>
                <Text style={{ color: '#FFF', fontWeight: '600' }}>{saving ? 'Saving...' : 'Submit'}</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC', padding: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  title: { fontSize: 20, fontWeight: '700', color: '#0F172A' },
  addBtn: { backgroundColor: '#2563EB', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  addBtnText: { color: '#FFFFFF', fontWeight: '600', fontSize: 13 },
  statsRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  statCard: { flex: 1, backgroundColor: '#FFF', padding: 10, borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0' },
  statLabel: { fontSize: 11, color: '#64748B' },
  statVal: { fontSize: 18, fontWeight: '700', color: '#0F172A', marginTop: 2 },
  searchInput: { backgroundColor: '#FFF', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, marginBottom: 10 },
  filterRow: { maxHeight: 40, marginBottom: 10 },
  filterChip: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20, backgroundColor: '#E2E8F0', marginRight: 8 },
  filterChipActive: { backgroundColor: '#2563EB' },
  filterText: { fontSize: 12, color: '#334155', fontWeight: '600' },
  filterTextActive: { color: '#FFFFFF' },
  card: { backgroundColor: '#FFF', borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: '#E2E8F0' },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  catText: { fontSize: 11, color: '#2563EB', fontWeight: '600' },
  nameText: { fontSize: 15, fontWeight: '700', color: '#0F172A', marginTop: 2 },
  badge: { backgroundColor: '#F1F5F9', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12 },
  badgeText: { fontSize: 11, fontWeight: '600', color: '#334155' },
  metaText: { fontSize: 12, color: '#475569', marginTop: 6 },
  rejectText: { fontSize: 12, color: '#DC2626', marginTop: 4 },
  cardActions: { flexDirection: 'row', gap: 10, marginTop: 10, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#F1F5F9' },
  actionBtn: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0' },
  actionText: { fontSize: 12, fontWeight: '600', color: '#0F172A' },
  emptyText: { textAlign: 'center', color: '#64748B', marginTop: 40, fontSize: 14 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 16 },
  modalCard: { backgroundColor: '#FFF', borderRadius: 16, padding: 16, maxHeight: '85%' },
  modalTitle: { fontSize: 18, fontWeight: '700', color: '#0F172A', marginBottom: 12 },
  input: { borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 10, padding: 10, marginBottom: 10, fontSize: 14 },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 8 },
  modalBtns: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 12 },
  cancelBtn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10, borderWidth: 1, borderColor: '#CBD5E1' },
  draftBtn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10, backgroundColor: '#F1F5F9' },
  submitBtn: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10, backgroundColor: '#2563EB' },
});
