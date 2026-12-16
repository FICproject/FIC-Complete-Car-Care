import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Modal,
  TextInput,
  Switch,
  BackHandler,
} from 'react-native';
import {
  User,
  Edit3,
  Phone,
  Mail,
  Briefcase,
  MapPin,
  Wrench,
  FileText,
  CheckCircle2,
  Clock,
  XCircle,
  Upload,
  Building2,
  Landmark,
  AlertTriangle,
  Lock,
  Bell,
  Globe,
  Shield,
  HelpCircle,
  LogOut,
  ChevronRight,
  Star,
  X,
  ChevronLeft,
} from 'lucide-react-native';
import { COLORS } from '../theme/colors';
import { TechDialog, TechToast } from '../components/TechDialog';

const INITIAL_DOCS = [
  { id: 'aadhaar', name: 'Aadhaar Card', status: 'Verified', updated: '12 Jan 2025' },
  { id: 'pan', name: 'PAN Card', status: 'Verified', updated: '12 Jan 2025' },
  { id: 'dl', name: 'Driving Licence', status: 'Verified', updated: '14 Jan 2025' },
  { id: 'exp', name: 'Experience Certificate', status: 'Pending', updated: 'Pending Review' },
  { id: 'tech', name: 'Technical Certificates', status: 'Verified', updated: '18 Jan 2025' },
];

const SKILLS = [
  'Engine Repair',
  'Battery Service',
  'Brake Repair',
  'Car AC Service',
  'Oil Change',
  'General Car Service',
];

function InfoRow({ label, value }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

function SectionHeader({ icon: Icon, title }) {
  return (
    <View style={styles.sectionHeader}>
      <View style={styles.sectionIconBox}>
        <Icon size={16} color={COLORS.primary} strokeWidth={1.75} />
      </View>
      <Text style={styles.sectionTitle}>{title}</Text>
    </View>
  );
}

export default function TechProfileScreen({
  user,
  available = true,
  jobs = [],
  onUpdateUser,
  onNavigate,
  onLogout,
}) {
  const [profile, setProfile] = useState({
    fullName: user?.name || 'Rajesh Kumar',
    techId: 'TECH-1042',
    designation: 'Senior Automotive Technician',
    email: user?.email || 'rajesh.kumar@cccp.in',
    mobile: user?.mobile || '9876543210',
    dob: '14 Aug 1994',
    gender: 'Male',
    bloodGroup: 'O+',
    houseStreet: '42, 2nd Cross, HAL 2nd Stage',
    city: 'Bengaluru',
    district: 'Bengaluru Urban',
    state: 'Karnataka',
    pincode: '560038',
    workingLocation: 'Indiranagar & Koramangala Hub',
    emergencyName: 'Suresh Kumar',
    emergencyRelation: 'Brother',
    emergencyMobile: '9845011223',
    emergencyAlt: '9845044556',
  });

  const [docs, setDocs] = useState(INITIAL_DOCS);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editForm, setEditForm] = useState({ ...profile });

  const [passwordModalVisible, setPasswordModalVisible] = useState(false);
  const [pwForm, setPwForm] = useState({ current: '', next: '', confirm: '' });

  const [notifModalVisible, setNotifModalVisible] = useState(false);
  const [notifPrefs, setNotifPrefs] = useState({
    jobAlerts: true,
    emergencyAlerts: true,
    payoutAlerts: true,
  });

  const [langModalVisible, setLangModalVisible] = useState(false);
  const [language, setLanguage] = useState('English');

  const [activeSection, setActiveSection] = useState(null);
  const [infoModal, setInfoModal] = useState({ visible: false, title: '', message: '' });

  React.useEffect(() => {
    if (!activeSection) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setActiveSection(null);
      return true;
    });
    return () => sub.remove();
  }, [activeSection]);
  const [dialog, setDialog] = useState({ visible: false, title: '', message: '', type: 'info' });
  const [toast, setToast] = useState({ visible: false, message: '', type: 'success' });

  const showToast = (message, type = 'success') => {
    setToast({ visible: true, message, type });
    setTimeout(() => setToast({ visible: false, message: '', type: 'success' }), 2500);
  };

  const completedCount = jobs.filter((j) => j.status === 'Completed').length;
  const pendingCount = jobs.filter((j) => j.status !== 'Completed').length;

  const handleSaveProfile = () => {
    if (!editForm.fullName.trim() || !editForm.email.trim() || !/^\d{10}$/.test(editForm.mobile.trim())) {
      setDialog({
        visible: true,
        title: 'Validation Error',
        message: 'Please enter a valid full name, email address, and 10-digit mobile number.',
        type: 'error',
      });
      return;
    }
    setProfile({ ...editForm });
    if (onUpdateUser) {
      onUpdateUser({ name: editForm.fullName.trim(), email: editForm.email.trim(), mobile: editForm.mobile.trim() });
    }
    setEditModalVisible(false);
    showToast('Profile updated successfully.');
  };

  const handleSavePassword = () => {
    if (!pwForm.current || pwForm.next.length < 6 || pwForm.next !== pwForm.confirm) {
      setDialog({
        visible: true,
        title: 'Password Error',
        message: 'Enter current password and ensure new password is at least 6 characters and matches confirmation.',
        type: 'error',
      });
      return;
    }
    setPasswordModalVisible(false);
    setPwForm({ current: '', next: '', confirm: '' });
    showToast('Password changed successfully.');
  };

  const handleUploadDoc = (docId) => {
    setDocs((prev) =>
      prev.map((d) => (d.id === docId ? { ...d, status: 'Pending', updated: 'Uploaded just now' } : d))
    );
    showToast('Document uploaded successfully.');
  };

  const getDocBadge = (status) => {
    if (status === 'Verified') return { bg: '#ECFDF5', color: COLORS.success, Icon: CheckCircle2 };
    if (status === 'Rejected') return { bg: '#FEF2F2', color: COLORS.primary, Icon: XCircle };
    return { bg: '#FFF7ED', color: '#D97706', Icon: Clock };
  };

  const settingsItems = [
    { label: 'Change Password', icon: Lock, onPress: () => setPasswordModalVisible(true) },
    { label: 'Notification Settings', icon: Bell, onPress: () => setNotifModalVisible(true) },
    {
      label: 'Help & Support',
      icon: HelpCircle,
      onPress: () =>
        setInfoModal({
          visible: true,
          title: 'Partner Help & Support',
          message: 'Partner Support Desk: 1800-123-4567\nEmail: partners@cccp.in\nAvailable 24x7 for roadside & job assistance.',
        }),
    },
  ];

  const profileSections = [
    { id: 'work', label: 'Work Information', icon: Briefcase },
    { id: 'personal', label: 'Personal Information', icon: User },
    { id: 'professional', label: 'Professional Information', icon: Building2 },
    { id: 'address', label: 'Address Information', icon: MapPin },
    { id: 'skills', label: 'Skills & Services', icon: Wrench },
    { id: 'documents', label: 'Documents & Verification', icon: FileText },
    { id: 'bank', label: 'Bank & Payment Details', icon: Landmark },
    { id: 'emergency', label: 'Emergency Contact', icon: AlertTriangle },
  ];

  const activeTitle = profileSections.find((s) => s.id === activeSection)?.label || 'Technician Profile';

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        {activeSection ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <TouchableOpacity onPress={() => setActiveSection(null)} style={{ padding: 4 }}>
              <ChevronLeft size={22} color={COLORS.textPrimary} strokeWidth={2} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>{activeTitle}</Text>
            <View style={{ width: 30 }} />
          </View>
        ) : (
          <Text style={styles.headerTitle}>Technician Profile</Text>
        )}
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {!activeSection ? (
          <>
            {/* 1. Profile Header */}
            <View style={styles.profileHeaderCard}>
              <View style={styles.avatar}>
                <User size={30} color={COLORS.primary} strokeWidth={1.75} />
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.nameRow}>
                  <Text style={styles.name}>{profile.fullName}</Text>
                  <View style={[styles.statusBadge, { backgroundColor: available ? '#ECFDF5' : '#FEF2F2' }]}>
                    <View style={[styles.statusDot, { backgroundColor: available ? COLORS.success : COLORS.primary }]} />
                    <Text style={[styles.statusText, { color: available ? COLORS.success : COLORS.primary }]}>
                      {available ? 'Active' : 'Inactive'}
                    </Text>
                  </View>
                </View>
                <Text style={styles.techId}>{profile.techId}</Text>
                <Text style={styles.designation}>{profile.designation}</Text>
              </View>
              <TouchableOpacity
                style={styles.editPillBtn}
                onPress={() => {
                  setEditForm({ ...profile });
                  setEditModalVisible(true);
                }}
              >
                <Edit3 size={14} color={COLORS.white} strokeWidth={1.75} />
                <Text style={styles.editPillText}>Edit</Text>
              </TouchableOpacity>
            </View>

            {/* Profile Section Buttons */}
            <View style={styles.card}>
              <SectionHeader icon={User} title="Profile Details" />
              {profileSections.map((sec, idx) => {
                const Icon = sec.icon;
                return (
                  <TouchableOpacity
                    key={sec.id}
                    style={[styles.menuRow, idx < profileSections.length - 1 && styles.divider]}
                    onPress={() => setActiveSection(sec.id)}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <Icon size={18} color={COLORS.primary} strokeWidth={1.75} />
                      <Text style={styles.menuText}>{sec.label}</Text>
                    </View>
                    <ChevronRight size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Account Settings */}
            <View style={styles.card}>
              <SectionHeader icon={Shield} title="Account Settings" />
              {settingsItems.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <TouchableOpacity
                    key={item.label}
                    style={[styles.menuRow, idx < settingsItems.length - 1 && styles.divider]}
                    onPress={item.onPress}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <Icon size={18} color={COLORS.secondary} strokeWidth={1.75} />
                      <Text style={styles.menuText}>{item.label}</Text>
                    </View>
                    <ChevronRight size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Logout Button */}
            <TouchableOpacity style={styles.logoutBtn} onPress={onLogout}>
              <LogOut size={18} color={COLORS.primary} strokeWidth={1.75} />
              <Text style={styles.logoutText}>Logout</Text>
            </TouchableOpacity>
          </>
        ) : null}

        {activeSection === 'work' && (
          <View style={styles.card}>
            <SectionHeader icon={Briefcase} title="Work Information" />
            <View style={styles.kpiGrid}>
              <View style={styles.kpiBox}>
                <Text style={styles.kpiValue}>{completedCount}</Text>
                <Text style={styles.kpiLabel}>Completed Jobs</Text>
              </View>
              <View style={styles.kpiBox}>
                <Text style={styles.kpiValue}>{pendingCount}</Text>
                <Text style={styles.kpiLabel}>Pending Jobs</Text>
              </View>
              <View style={styles.kpiBox}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Star size={15} color="#D97706" strokeWidth={1.75} />
                  <Text style={styles.kpiValue}>{user?.rating || '4.9'}</Text>
                </View>
                <Text style={styles.kpiLabel}>Customer Rating</Text>
              </View>
              <View style={styles.kpiBox}>
                <Text style={[styles.kpiValue, { color: available ? COLORS.success : COLORS.primary }]}>
                  {available ? 'Online' : 'Offline'}
                </Text>
                <Text style={styles.kpiLabel}>Availability</Text>
              </View>
            </View>
            <InfoRow label="Assigned Franchise" value="CCCP Hub - Indiranagar" />
            <InfoRow label="Working Area" value="Indiranagar, Koramangala" />
            <InfoRow label="Working Hours" value="08:30 AM - 07:30 PM" />
          </View>
        )}

        {activeSection === 'personal' && (
          <View style={styles.card}>
            <View style={styles.sectionTopRow}>
              <SectionHeader icon={User} title="Personal Information" />
              <TouchableOpacity
                onPress={() => {
                  setEditForm({ ...profile });
                  setEditModalVisible(true);
                }}
              >
                <Text style={styles.linkText}>Edit</Text>
              </TouchableOpacity>
            </View>
            <InfoRow label="Full Name" value={profile.fullName} />
            <InfoRow label="Email Address" value={profile.email} />
            <InfoRow label="Mobile Number" value={`+91 ${profile.mobile}`} />
            <InfoRow label="Date of Birth" value={profile.dob} />
            <InfoRow label="Gender" value={profile.gender} />
            <InfoRow label="Blood Group" value={profile.bloodGroup} />
          </View>
        )}

        {activeSection === 'professional' && (
          <View style={styles.card}>
            <SectionHeader icon={Building2} title="Professional Information" />
            <InfoRow label="Technician ID" value={profile.techId} />
            <InfoRow label="Designation" value={profile.designation} />
            <InfoRow label="Experience" value="6 Years" />
            <InfoRow label="Specialization" value={user?.specialization || 'Engine, AC & Roadside'} />
            <InfoRow label="Joining Date" value="10 Jan 2023" />
            <InfoRow label="Assigned Franchise" value="CCCP Hub - Indiranagar" />
            <InfoRow label="Reporting Manager" value="Vikram Mehta (Service Sup.)" />
          </View>
        )}

        {activeSection === 'address' && (
          <View style={styles.card}>
            <SectionHeader icon={MapPin} title="Address Information" />
            <InfoRow label="House / Street" value={profile.houseStreet} />
            <InfoRow label="City" value={profile.city} />
            <InfoRow label="District" value={profile.district} />
            <InfoRow label="State" value={profile.state} />
            <InfoRow label="Pincode" value={profile.pincode} />
            <InfoRow label="Working Location" value={profile.workingLocation} />
          </View>
        )}

        {activeSection === 'skills' && (
          <View style={styles.card}>
            <SectionHeader icon={Wrench} title="Skills & Services" />
            <View style={styles.skillsWrap}>
              {SKILLS.map((skill) => (
                <View key={skill} style={styles.skillBadge}>
                  <Text style={styles.skillText}>{skill}</Text>
                </View>
              ))}
            </View>
            <Text style={styles.noteText}>
              Approved skills are managed by your Service Supervisor.
            </Text>
          </View>
        )}

        {activeSection === 'documents' && (
          <View style={styles.card}>
            <SectionHeader icon={FileText} title="Documents & Verification" />
            {docs.map((doc, idx) => {
              const badge = getDocBadge(doc.status);
              const BadgeIcon = badge.Icon;
              return (
                <View key={doc.id} style={[styles.docRow, idx < docs.length - 1 && styles.divider]}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.docName}>{doc.name}</Text>
                    <Text style={styles.docSub}>{doc.updated}</Text>
                  </View>
                  <View style={[styles.docBadge, { backgroundColor: badge.bg }]}>
                    <BadgeIcon size={12} color={badge.color} strokeWidth={1.75} />
                    <Text style={[styles.docBadgeText, { color: badge.color }]}>{doc.status}</Text>
                  </View>
                  <TouchableOpacity style={styles.uploadBtn} onPress={() => handleUploadDoc(doc.id)}>
                    <Upload size={14} color={COLORS.secondary} strokeWidth={1.75} />
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
        )}

        {activeSection === 'bank' && (
          <View style={styles.card}>
            <View style={styles.sectionTopRow}>
              <SectionHeader icon={Landmark} title="Bank & Payment Details" />
              {onNavigate ? (
                <TouchableOpacity onPress={() => onNavigate('Earnings')}>
                  <Text style={styles.linkText}>Payment History</Text>
                </TouchableOpacity>
              ) : null}
            </View>
            <InfoRow label="Account Holder" value={profile.fullName} />
            <InfoRow label="Bank Name" value="HDFC Bank" />
            <InfoRow label="Account Number" value="•••• •••• 4821" />
            <InfoRow label="IFSC Code" value="HDFC0001234" />
            <InfoRow label="UPI ID" value="rajesh.cccp@okhdfcbank" />
          </View>
        )}

        {activeSection === 'emergency' && (
          <View style={styles.card}>
            <SectionHeader icon={AlertTriangle} title="Emergency Contact" />
            <InfoRow label="Contact Person" value={profile.emergencyName} />
            <InfoRow label="Relationship" value={profile.emergencyRelation} />
            <InfoRow label="Mobile Number" value={`+91 ${profile.emergencyMobile}`} />
            <InfoRow label="Alternate Number" value={`+91 ${profile.emergencyAlt}`} />
          </View>
        )}
      </ScrollView>

      {/* Edit Profile Modal */}
      <Modal
        visible={editModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setEditModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Profile</Text>
              <TouchableOpacity onPress={() => setEditModalVisible(false)}>
                <X size={20} color={COLORS.textSecondary} strokeWidth={1.75} />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 380 }} showsVerticalScrollIndicator={false}>
              <Text style={styles.inputLabel}>Full Name</Text>
              <TextInput
                style={styles.input}
                value={editForm.fullName}
                onChangeText={(v) => setEditForm((p) => ({ ...p, fullName: v }))}
              />
              <Text style={styles.inputLabel}>Email Address</Text>
              <TextInput
                style={styles.input}
                value={editForm.email}
                keyboardType="email-address"
                autoCapitalize="none"
                onChangeText={(v) => setEditForm((p) => ({ ...p, email: v }))}
              />
              <Text style={styles.inputLabel}>Mobile Number</Text>
              <TextInput
                style={styles.input}
                value={editForm.mobile}
                keyboardType="phone-pad"
                maxLength={10}
                onChangeText={(v) => setEditForm((p) => ({ ...p, mobile: v }))}
              />
              <Text style={styles.inputLabel}>House / Street</Text>
              <TextInput
                style={styles.input}
                value={editForm.houseStreet}
                onChangeText={(v) => setEditForm((p) => ({ ...p, houseStreet: v }))}
              />
              <Text style={styles.inputLabel}>Emergency Contact Name</Text>
              <TextInput
                style={styles.input}
                value={editForm.emergencyName}
                onChangeText={(v) => setEditForm((p) => ({ ...p, emergencyName: v }))}
              />
            </ScrollView>
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setEditModalVisible(false)}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleSaveProfile}>
                <Text style={styles.saveText}>Save Changes</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Change Password Modal */}
      <Modal
        visible={passwordModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setPasswordModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Change Password</Text>
              <TouchableOpacity onPress={() => setPasswordModalVisible(false)}>
                <X size={20} color={COLORS.textSecondary} strokeWidth={1.75} />
              </TouchableOpacity>
            </View>
            <Text style={styles.inputLabel}>Current Password</Text>
            <TextInput
              style={styles.input}
              secureTextEntry
              value={pwForm.current}
              onChangeText={(v) => setPwForm((p) => ({ ...p, current: v }))}
              placeholder="Enter current password"
              placeholderTextColor={COLORS.textSecondary}
            />
            <Text style={styles.inputLabel}>New Password</Text>
            <TextInput
              style={styles.input}
              secureTextEntry
              value={pwForm.next}
              onChangeText={(v) => setPwForm((p) => ({ ...p, next: v }))}
              placeholder="Min 6 characters"
              placeholderTextColor={COLORS.textSecondary}
            />
            <Text style={styles.inputLabel}>Confirm New Password</Text>
            <TextInput
              style={styles.input}
              secureTextEntry
              value={pwForm.confirm}
              onChangeText={(v) => setPwForm((p) => ({ ...p, confirm: v }))}
              placeholder="Re-enter new password"
              placeholderTextColor={COLORS.textSecondary}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setPasswordModalVisible(false)}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleSavePassword}>
                <Text style={styles.saveText}>Update</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Notification Settings Modal */}
      <Modal
        visible={notifModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setNotifModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Notification Settings</Text>
              <TouchableOpacity onPress={() => setNotifModalVisible(false)}>
                <X size={20} color={COLORS.textSecondary} strokeWidth={1.75} />
              </TouchableOpacity>
            </View>
            {[
              { key: 'jobAlerts', label: 'New Job Assignments' },
              { key: 'emergencyAlerts', label: 'Emergency Roadside Alerts' },
              { key: 'payoutAlerts', label: 'Payout & Earnings Updates' },
            ].map((item) => (
              <View key={item.key} style={styles.switchRow}>
                <Text style={styles.menuText}>{item.label}</Text>
                <Switch
                  value={notifPrefs[item.key]}
                  onValueChange={(v) => setNotifPrefs((p) => ({ ...p, [item.key]: v }))}
                  trackColor={{ false: COLORS.border, true: COLORS.primary }}
                  thumbColor={COLORS.white}
                />
              </View>
            ))}
            <TouchableOpacity
              style={[styles.saveBtn, { marginTop: 14, flex: 0 }]}
              onPress={() => {
                setNotifModalVisible(false);
                showToast('Notification settings updated successfully.');
              }}
            >
              <Text style={styles.saveText}>Save Preferences</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Language Modal */}
      <Modal
        visible={langModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setLangModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Language Preferences</Text>
              <TouchableOpacity onPress={() => setLangModalVisible(false)}>
                <X size={20} color={COLORS.textSecondary} strokeWidth={1.75} />
              </TouchableOpacity>
            </View>
            {['English', 'Hindi', 'Kannada', 'Tamil'].map((lang) => (
              <TouchableOpacity
                key={lang}
                style={[styles.langRow, language === lang && styles.langRowActive]}
                onPress={() => {
                  setLanguage(lang);
                  setLangModalVisible(false);
                  showToast(`Language set to ${lang}.`);
                }}
              >
                <Text style={[styles.menuText, language === lang && { color: COLORS.primary }]}>{lang}</Text>
                {language === lang ? <CheckCircle2 size={18} color={COLORS.primary} strokeWidth={1.75} /> : null}
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </Modal>

      <TechDialog
        visible={infoModal.visible}
        title={infoModal.title}
        message={infoModal.message}
        type="info"
        onConfirm={() => setInfoModal({ visible: false, title: '', message: '' })}
      />

      <TechDialog
        visible={dialog.visible}
        title={dialog.title}
        message={dialog.message}
        type={dialog.type}
        onConfirm={() => setDialog({ visible: false, title: '', message: '', type: 'info' })}
      />

      <TechToast visible={toast.visible} message={toast.message} type={toast.type} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    backgroundColor: COLORS.white,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerTitle: { fontSize: 20, fontWeight: '900', color: COLORS.textPrimary },
  scroll: { padding: 16, gap: 14, paddingBottom: 110 },
  profileHeaderCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#FEF2F2',
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  name: { fontSize: 17, fontWeight: '800', color: COLORS.textPrimary },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 11, fontWeight: '800' },
  techId: { fontSize: 12, fontWeight: '700', color: COLORS.secondary, marginTop: 2 },
  designation: { fontSize: 12, color: COLORS.textSecondary, marginTop: 1 },
  editPillBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  editPillText: { color: COLORS.white, fontSize: 12, fontWeight: '800' },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sectionTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  sectionIconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#FEF2F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: COLORS.textPrimary },
  linkText: { fontSize: 12, fontWeight: '800', color: COLORS.primary },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    gap: 12,
  },
  infoLabel: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '600' },
  infoValue: { fontSize: 13, color: COLORS.textPrimary, fontWeight: '700', flex: 1, textAlign: 'right' },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 10 },
  kpiBox: {
    width: '48%',
    backgroundColor: COLORS.background,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  kpiValue: { fontSize: 17, fontWeight: '900', color: COLORS.textPrimary },
  kpiLabel: { fontSize: 11, color: COLORS.textSecondary, marginTop: 2, fontWeight: '600' },
  skillsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  skillBadge: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  skillText: { fontSize: 12, fontWeight: '700', color: COLORS.secondaryNavy },
  noteText: { fontSize: 11, color: COLORS.textSecondary, marginTop: 10 },
  docRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, gap: 8 },
  docName: { fontSize: 13, fontWeight: '700', color: COLORS.textPrimary },
  docSub: { fontSize: 11, color: COLORS.textSecondary, marginTop: 1 },
  docBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  docBadgeText: { fontSize: 11, fontWeight: '800' },
  uploadBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12 },
  divider: { borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  menuText: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary },
  logoutBtn: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: '#FECACA',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  logoutText: { fontSize: 14, fontWeight: '800', color: COLORS.primary },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 17, 47, 0.55)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalTitle: { fontSize: 17, fontWeight: '800', color: COLORS.textPrimary },
  inputLabel: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary, marginBottom: 4, marginTop: 8 },
  input: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 16 },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  cancelText: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary },
  saveBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
  },
  saveText: { fontSize: 14, fontWeight: '800', color: COLORS.white },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  langRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 8,
  },
  langRowActive: { backgroundColor: '#FEF2F2', borderColor: COLORS.primary },
});
