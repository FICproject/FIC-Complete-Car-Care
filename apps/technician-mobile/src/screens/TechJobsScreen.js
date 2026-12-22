import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, TextInput, Linking, PermissionsAndroid, Platform, Image, Modal, ActivityIndicator } from 'react-native';
import { ChevronLeft, Search, MapPin, Phone, CheckCircle2, Car, Wrench, Wallet, User, Navigation, Briefcase, Camera, RotateCcw } from 'lucide-react-native';
import { launchCamera } from 'react-native-image-picker';
import Geolocation from '@react-native-community/geolocation';
import { COLORS } from '../theme/colors';
import { TechDialog, TechToast } from '../components/TechDialog';

const JOB_STAGES = [
  'Assigned',
  'Accepted',
  'En Route',
  'Arrived',
  'Inspection',
  'In Progress',
  'Quality Check',
  'Completed',
  'Delivered',
];

export function TechJobsScreen({ jobs, onOpenJob }) {
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');

  const filtered = jobs.filter((j) => {
    const matchTab =
      filter === 'All' ||
      (filter === 'New'
        ? j.status === 'New' || j.status === 'Assigned' || j.status === 'Accepted'
        : j.status === filter);
    const q = search.trim().toLowerCase();
    const matchQ = !q || j.id.toLowerCase().includes(q) || j.service.toLowerCase().includes(q) || j.customer.toLowerCase().includes(q);
    return matchTab && matchQ;
  });

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Jobs</Text>
      </View>

      <View style={styles.filterBox}>
        <View style={styles.searchRow}>
          <Search size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Search job ID, service, customer..."
            placeholderTextColor={COLORS.textSecondary}
          />
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {['All', 'New', 'In Progress', 'Completed'].map((tab) => {
            const active = filter === tab;
            return (
              <TouchableOpacity
                key={tab}
                onPress={() => setFilter(tab)}
                style={[styles.tabChip, active && styles.tabChipActive]}
              >
                <Text style={[styles.tabText, active && styles.tabTextActive]}>{tab}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {filtered.length === 0 ? (
          <View style={styles.card}>
            <Text style={styles.jobSub}>No jobs found in this category.</Text>
          </View>
        ) : null}
        {filtered.map((job) => (
          <View key={job.id} style={styles.card}>
            <View style={styles.cardTop}>
              <View style={{ flex: 1 }}>
                <Text style={styles.jobId}>#{job.id} • {job.service}</Text>
                <Text style={styles.jobSub}>{job.customer} • {job.vehicle}</Text>
              </View>
              <Text style={styles.payout}>₹{job.payout}</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <MapPin size={13} color={COLORS.textSecondary} strokeWidth={1.75} />
              <Text style={styles.addr}>{job.location}</Text>
            </View>
            <View style={styles.cardBottom}>
              <Text style={styles.stageText}>Stage: {JOB_STAGES[job.stageIndex || 0]}</Text>
              <TouchableOpacity style={styles.openBtn} onPress={() => onOpenJob(job)}>
                <Text style={styles.openBtnText}>Open Job</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

function DetailRow({ label, value }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value || '—'}</Text>
    </View>
  );
}

export function TechJobDetailsScreen({ job, user, onBack, onAcceptJob, onStartJob, onAdvanceStage }) {
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMsg, setToastMsg] = useState('Job completed successfully!');
  const [verification, setVerification] = useState(null);
  const [capturing, setCapturing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [accepting, setAccepting] = useState(false);
  const [errorDialog, setErrorDialog] = useState({ visible: false, title: '', message: '' });

  if (!job) return null;

  const isCompleted = job.status === 'Completed';
  const isNewAssigned = job.status === 'New' || job.status === 'Assigned';
  const canComplete = job.status === 'Accepted' || job.status === 'In Progress';

  const openDirections = () => {
    const hasCoords = Number.isFinite(job.lat) && Number.isFinite(job.lng);
    const addr = job.fullAddress || (job.location !== 'Location pending' ? job.location : '');
    if (!hasCoords && !addr) {
      setErrorDialog({
        visible: true,
        title: 'Location Unavailable',
        message: 'No GPS coordinates or verified address are available for this job yet.',
      });
      return;
    }
    const dest = hasCoords ? `${job.lat},${job.lng}` : encodeURIComponent(addr);
    const url = `https://www.google.com/maps/dir/?api=1&destination=${dest}`;
    Linking.openURL(url).catch(() => {
      Linking.openURL(`geo:0,0?q=${dest}`).catch(() => {});
    });
  };

  const handleAccept = async () => {
    if (accepting || !onAcceptJob) return;
    setAccepting(true);
    try {
      await onAcceptJob(job.id);
      setToastMsg('Job accepted successfully!');
      setToastVisible(true);
      setTimeout(() => setToastVisible(false), 2500);
    } catch (err) {
      setErrorDialog({
        visible: true,
        title: 'Accept Failed',
        message: err?.message || 'Unable to accept this job. Please try again.',
      });
    } finally {
      setAccepting(false);
    }
  };

  const startGpsCameraVerification = async () => {
    if (capturing || submitting) return;
    setCapturing(true);
    try {
      if (Platform.OS === 'android') {
        const grants = await PermissionsAndroid.requestMultiple([
          PermissionsAndroid.PERMISSIONS.CAMERA,
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        ]);
        if (
          grants[PermissionsAndroid.PERMISSIONS.CAMERA] !== PermissionsAndroid.RESULTS.GRANTED ||
          grants[PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION] !== PermissionsAndroid.RESULTS.GRANTED
        ) {
          setErrorDialog({
            visible: true,
            title: 'Permissions Required',
            message: 'Camera and GPS Location permissions are mandatory to complete a job.',
          });
          setCapturing(false);
          return;
        }
      }

      const getPos = (highAccuracy, timeout) =>
        new Promise((resolve, reject) => {
          Geolocation.getCurrentPosition(
            (pos) => resolve(pos.coords),
            (err) => reject(err),
            { enableHighAccuracy: highAccuracy, timeout, maximumAge: 60000 }
          );
        });

      const coords = await getPos(true, 6000)
        .catch(() => getPos(false, 10000))
        .catch(() => null);

      if (!coords || typeof coords.latitude !== 'number' || typeof coords.longitude !== 'number') {
        setErrorDialog({
          visible: true,
          title: 'GPS Location Required',
          message: 'Unable to fetch live GPS coordinates. Please enable GPS/Location and try again.',
        });
        setCapturing(false);
        return;
      }

      let address = `${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}`;
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${coords.latitude}&lon=${coords.longitude}`,
          { headers: { 'User-Agent': 'CCCPTechApp/1.0' } }
        );
        const geo = await res.json();
        if (geo?.display_name) address = geo.display_name;
      } catch {
        // Keep coordinate fallback
      }

      const camRes = await launchCamera({
        mediaType: 'photo',
        cameraType: 'back',
        quality: 0.7,
        maxWidth: 1280,
        maxHeight: 1280,
        includeBase64: true,
        saveToPhotos: false,
      });

      if (camRes?.didCancel || !camRes?.assets?.length) {
        setCapturing(false);
        return;
      }

      const photo = camRes.assets[0];
      setVerification({
        photoUri: photo.uri,
        photoBase64: photo.base64 || '',
        photoType: photo.type || 'image/jpeg',
        latitude: coords.latitude.toFixed(6),
        longitude: coords.longitude.toFixed(6),
        address,
        timestamp: new Date().toLocaleString(),
        bookingId: job.id,
        technicianId: user?.employeeCode || user?._id || '—',
        franchiseId: job.franchiseId || user?.franchiseId || '—',
      });
    } finally {
      setCapturing(false);
    }
  };

  const handleSubmitVerification = async () => {
    if (!verification || submitting) return;
    setSubmitting(true);
    try {
      if (onAdvanceStage) await onAdvanceStage(job.id, verification);
      setVerification(null);
      setToastMsg('Job completed successfully!');
      setToastVisible(true);
      setTimeout(() => setToastVisible(false), 2500);
    } catch (err) {
      setErrorDialog({
        visible: true,
        title: 'Completion Failed',
        message: err?.message || 'Unable to submit completion verification. Please try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.detailHeader}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <ChevronLeft size={22} color={COLORS.textPrimary} strokeWidth={2} />
        </TouchableOpacity>
        <Text style={styles.detailTitle}>Job #{job.id}</Text>
        <View style={{ width: 34 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* 1. Job Information */}
        <View style={styles.card}>
          <View style={styles.sectionHeaderRow}>
            <Briefcase size={16} color={COLORS.primary} strokeWidth={1.75} />
            <Text style={styles.sectionTitle}>Job Information</Text>
          </View>
          <DetailRow label="Job ID" value={`#${job.id}`} />
          <DetailRow label="Booking Date & Time" value={job.bookingDateTime || 'Today, 10:30 AM'} />
          <DetailRow label="Service Type" value={job.serviceType || 'Standard / Doorstep'} />
          <DetailRow label="Job Priority" value={job.priority || 'Normal'} />
          <DetailRow label="Job Status" value={job.status} />
        </View>

        {/* 2. Customer Details */}
        <View style={styles.card}>
          <View style={styles.sectionHeaderRow}>
            <User size={16} color={COLORS.primary} strokeWidth={1.75} />
            <Text style={styles.sectionTitle}>Customer Details</Text>
          </View>
          <DetailRow label="Customer Name" value={job.customer} />
          <DetailRow label="Mobile Number" value={job.phone ? `+91 ${job.phone}` : '—'} />
          {job.phone ? (
            <TouchableOpacity
              style={styles.callBtn}
              onPress={() => Linking.openURL(`tel:${job.phone}`)}
            >
              <Phone size={16} color={COLORS.primary} strokeWidth={1.75} />
              <Text style={styles.callBtnText}>Call Customer</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {/* 3. Vehicle Details */}
        <View style={styles.card}>
          <View style={styles.sectionHeaderRow}>
            <Car size={16} color={COLORS.primary} strokeWidth={1.75} />
            <Text style={styles.sectionTitle}>Vehicle Details</Text>
          </View>
          <DetailRow label="Vehicle" value={job.vehicle} />
          <DetailRow label="Vehicle Type" value={job.vehicleType || 'Car / SUV'} />
          <DetailRow label="Fuel Type" value={job.fuelType || 'Petrol'} />
        </View>

        {/* 4. Service Details */}
        <View style={styles.card}>
          <View style={styles.sectionHeaderRow}>
            <Wrench size={16} color={COLORS.primary} strokeWidth={1.75} />
            <Text style={styles.sectionTitle}>Service Details</Text>
          </View>
          <DetailRow label="Requested Service" value={job.service} />
          <DetailRow label="Issue Description" value={job.issueDescription || 'Routine checkup and service'} />
          <DetailRow label="Requirements" value={job.requirements || 'Standard toolkit & consumables'} />
          <DetailRow label="Instructions" value={job.instructions || 'Call upon arrival'} />
        </View>

        {/* 5. Location Details */}
        <View style={styles.card}>
          <View style={styles.sectionHeaderRow}>
            <MapPin size={16} color={COLORS.primary} strokeWidth={1.75} />
            <Text style={styles.sectionTitle}>Location Details</Text>
          </View>
          <DetailRow label="Address" value={job.fullAddress || job.location} />
          <DetailRow label="Landmark" value={job.landmark} />
          <DetailRow label="City" value={job.city} />
          <DetailRow label="District" value={job.district} />
          <DetailRow label="State" value={job.state} />
          <DetailRow label="PIN Code" value={job.pincode} />
          <TouchableOpacity style={styles.directionsBtn} onPress={openDirections}>
            <Navigation size={16} color={COLORS.white} strokeWidth={1.75} />
            <Text style={styles.directionsBtnText}>Get Directions</Text>
          </TouchableOpacity>
        </View>

        {/* 6. Payout Details */}
        <View style={styles.card}>
          <View style={styles.sectionHeaderRow}>
            <Wallet size={16} color={COLORS.primary} strokeWidth={1.75} />
            <Text style={styles.sectionTitle}>Payout Details</Text>
          </View>
          <View style={styles.payoutRow}>
            <Text style={styles.detailLabel}>Technician Payout</Text>
            <Text style={styles.payout}>₹{job.payout}</Text>
          </View>
        </View>

        {/* 7. Simple Completion Workflow */}
        {isCompleted ? (
          <View style={styles.completedBanner}>
            <CheckCircle2 size={20} color={COLORS.success} strokeWidth={2} />
            <Text style={styles.completedText}>Job Completed</Text>
          </View>
        ) : isNewAssigned ? (
          <TouchableOpacity
            style={[styles.primaryBtn, accepting && { opacity: 0.7 }]}
            disabled={accepting}
            onPress={handleAccept}
          >
            <Text style={styles.primaryBtnText}>
              {accepting ? 'Accepting...' : 'Accept Job'}
            </Text>
          </TouchableOpacity>
        ) : canComplete ? (
          <View style={{ gap: 10 }}>
            {!job.isEmergency && job.status === 'Accepted' && onStartJob ? (
              <TouchableOpacity
                style={styles.directionsBtn}
                onPress={async () => {
                  try {
                    await onStartJob(job.id);
                    setToastMsg('Job marked as In Progress.');
                    setToastVisible(true);
                    setTimeout(() => setToastVisible(false), 2500);
                  } catch (err) {
                    setErrorDialog({
                      visible: true,
                      title: 'Start Failed',
                      message: err?.message || 'Unable to start this job.',
                    });
                  }
                }}
              >
                <Wrench size={16} color={COLORS.white} strokeWidth={1.75} />
                <Text style={styles.directionsBtnText}>Start Service</Text>
              </TouchableOpacity>
            ) : null}
            <TouchableOpacity
              style={[styles.primaryBtn, capturing && { opacity: 0.7 }]}
              disabled={capturing}
              onPress={startGpsCameraVerification}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                {capturing ? (
                  <ActivityIndicator size="small" color={COLORS.white} />
                ) : (
                  <Camera size={18} color={COLORS.white} strokeWidth={1.75} />
                )}
                <Text style={styles.primaryBtnText}>
                  {capturing ? 'Opening GPS Camera...' : 'Mark as Complete'}
                </Text>
              </View>
            </TouchableOpacity>
          </View>
        ) : null}
      </ScrollView>

      {/* GPS Camera Verification Preview Modal */}
      <Modal
        visible={Boolean(verification)}
        transparent
        animationType="slide"
        onRequestClose={() => !submitting && setVerification(null)}
      >
        <View style={styles.verifyOverlay}>
          <View style={styles.verifyCard}>
            <Text style={styles.verifyTitle}>GPS Camera Verification</Text>
            {verification ? (
              <>
                <View style={styles.photoWrap}>
                  <Image source={{ uri: verification.photoUri }} style={styles.verifyPhoto} resizeMode="cover" />
                  <View style={styles.photoOverlay}>
                    <Text style={styles.overlayText} numberOfLines={2}>{verification.address}</Text>
                    <Text style={styles.overlaySub}>
                      GPS: {verification.latitude}, {verification.longitude} • {verification.timestamp}
                    </Text>
                  </View>
                </View>

                <DetailRow label="Booking ID" value={`#${verification.bookingId}`} />
                <DetailRow label="Technician ID" value={verification.technicianId} />
                <DetailRow label="Franchise ID" value={verification.franchiseId} />

                <View style={styles.verifyActions}>
                  <TouchableOpacity
                    style={styles.retakeBtn}
                    disabled={submitting}
                    onPress={startGpsCameraVerification}
                  >
                    <RotateCcw size={16} color={COLORS.textPrimary} strokeWidth={1.75} />
                    <Text style={styles.retakeText}>Retake</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.submitBtn, submitting && { opacity: 0.7 }]}
                    disabled={submitting}
                    onPress={handleSubmitVerification}
                  >
                    <Text style={styles.submitText}>
                      {submitting ? 'Submitting...' : 'Submit Verification'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </>
            ) : null}
          </View>
        </View>
      </Modal>

      <TechDialog
        visible={errorDialog.visible}
        title={errorDialog.title}
        message={errorDialog.message}
        type="error"
        onConfirm={() => setErrorDialog({ visible: false, title: '', message: '' })}
      />

      <TechToast visible={toastVisible} message={toastMsg} type="success" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { backgroundColor: COLORS.white, paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  headerTitle: { fontSize: 20, fontWeight: '900', color: COLORS.textPrimary },
  filterBox: { backgroundColor: COLORS.white, padding: 12, borderBottomWidth: 1, borderBottomColor: COLORS.border, gap: 10 },
  searchRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.background, borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, paddingHorizontal: 12, height: 42, gap: 8 },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.textPrimary },
  tabChip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 16, backgroundColor: COLORS.background },
  tabChipActive: { backgroundColor: COLORS.primary },
  tabText: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary },
  tabTextActive: { color: COLORS.white },
  scroll: { padding: 16, gap: 12, paddingBottom: 100 },
  card: { backgroundColor: COLORS.white, borderRadius: 18, padding: 14, borderWidth: 1, borderColor: COLORS.border, gap: 8 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  jobId: { fontSize: 15, fontWeight: '800', color: COLORS.textPrimary },
  jobSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  payout: { fontSize: 15, fontWeight: '900', color: COLORS.primary },
  addr: { fontSize: 12, color: COLORS.textSecondary },
  cardBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4, borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: 10 },
  stageText: { fontSize: 12, fontWeight: '700', color: COLORS.accent },
  openBtn: { backgroundColor: COLORS.primary, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 7 },
  openBtnText: { color: COLORS.white, fontSize: 12, fontWeight: '800' },
  detailHeader: { height: 56, backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.border, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backBtn: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  detailTitle: { fontSize: 17, fontWeight: '800', color: COLORS.textPrimary },
  callBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderWidth: 1, borderColor: COLORS.primary, borderRadius: 12, paddingVertical: 10, marginTop: 6 },
  callBtnText: { color: COLORS.primary, fontSize: 13, fontWeight: '800' },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: COLORS.textPrimary },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: '#F1F5F9', gap: 12 },
  detailLabel: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '600' },
  detailValue: { fontSize: 13, color: COLORS.textPrimary, fontWeight: '700', flex: 1, textAlign: 'right' },
  directionsBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: COLORS.secondary, borderRadius: 12, paddingVertical: 11, marginTop: 6 },
  directionsBtnText: { color: COLORS.white, fontSize: 13, fontWeight: '800' },
  payoutRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 4 },
  completedBanner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#ECFDF5', borderWidth: 1, borderColor: '#A7F3D0', borderRadius: 16, paddingVertical: 14 },
  completedText: { fontSize: 15, fontWeight: '800', color: COLORS.success },
  verifyOverlay: { flex: 1, backgroundColor: 'rgba(0, 17, 47, 0.65)', justifyContent: 'center', padding: 18 },
  verifyCard: { backgroundColor: COLORS.white, borderRadius: 20, padding: 16, borderWidth: 1, borderColor: COLORS.border, gap: 8 },
  verifyTitle: { fontSize: 17, fontWeight: '800', color: COLORS.textPrimary, marginBottom: 4 },
  photoWrap: { width: '100%', height: 220, borderRadius: 14, overflow: 'hidden', position: 'relative', backgroundColor: '#0F172A' },
  verifyPhoto: { width: '100%', height: '100%' },
  photoOverlay: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(0, 17, 47, 0.78)', padding: 10 },
  overlayText: { color: COLORS.white, fontSize: 11, fontWeight: '700' },
  overlaySub: { color: '#CBD5E1', fontSize: 10, marginTop: 2 },
  verifyActions: { flexDirection: 'row', gap: 10, marginTop: 8 },
  retakeBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: COLORS.background, borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, paddingVertical: 12 },
  retakeText: { fontSize: 13, fontWeight: '700', color: COLORS.textPrimary },
  submitBtn: { flex: 1.5, backgroundColor: COLORS.primary, borderRadius: 12, paddingVertical: 12, alignItems: 'center', justifyContent: 'center' },
  submitText: { color: COLORS.white, fontSize: 13, fontWeight: '800' },
  stageRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 3 },
  stageLabel: { fontSize: 13, color: COLORS.textSecondary },
  stageLabelDone: { color: COLORS.textPrimary, fontWeight: '700' },
  primaryBtn: { backgroundColor: COLORS.primary, borderRadius: 24, paddingVertical: 14, alignItems: 'center' },
  primaryBtnText: { color: COLORS.white, fontSize: 14, fontWeight: '800' },
});
