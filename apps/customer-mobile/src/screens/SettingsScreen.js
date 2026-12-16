import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Switch,
  Modal,
  TextInput,
} from 'react-native';
import {
  ChevronLeft,
  ChevronRight,
  User,
  Lock,
  Bell,
  CalendarCheck,
  Gift,
  Sun,
  Moon,
  Shield,
  FileText,
  Headphones,
  Info,
  LogOut,
  X,
  Eye,
  EyeOff,
} from 'lucide-react-native';
import { COLORS } from '../theme/colors';
import { useTheme } from '../theme/ThemeContext';

export default function SettingsScreen({
  onBack,
  onNavigate,
  onEditProfile,
  onLogout,
}) {
  const [appNotif, setAppNotif] = useState(true);
  const [bookingUpdates, setBookingUpdates] = useState(true);
  const [promoNotif, setPromoNotif] = useState(false);
  const { darkMode, toggleDarkMode, theme } = useTheme();
  const [activeModal, setActiveModal] = useState(null); // 'password' | 'forgot' | 'privacy' | 'terms' | 'about'
  const [feedback, setFeedback] = useState(null); // { title, message, isError }

  // Change Password state
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  // Forgot Password 3-step state
  const [forgotStep, setForgotStep] = useState(1);
  const [recoveryInput, setRecoveryInput] = useState('');
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const otpRefs = useRef([]);
  const [resetPwd, setResetPwd] = useState('');
  const [resetConfirmPwd, setResetConfirmPwd] = useState('');
  const [showResetPwd, setShowResetPwd] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const bg = theme.background;
  const cardBg = theme.card;
  const textPrimary = theme.textPrimary;
  const textSecondary = theme.textSecondary;
  const borderCol = theme.border;

  const showFeedback = (title, message, isError = false) => {
    setFeedback({ title, message, isError });
  };

  const handleSavePassword = () => {
    if (!currentPwd.trim()) {
      showFeedback('Required', 'Please enter your current password.', true);
      return;
    }
    if (newPwd.trim().length < 8) {
      showFeedback('Invalid Password', 'New password must be at least 8 characters.', true);
      return;
    }
    if (newPwd !== confirmPwd) {
      showFeedback('Mismatch', 'New password and confirm password do not match.', true);
      return;
    }
    setCurrentPwd('');
    setNewPwd('');
    setConfirmPwd('');
    setActiveModal(null);
    showFeedback('Success', 'Password updated successfully.');
  };

  const handleOtpChange = (val, idx) => {
    const clean = val.replace(/[^0-9]/g, '').slice(-1);
    const next = [...otpDigits];
    next[idx] = clean;
    setOtpDigits(next);
    if (clean && idx < 5 && otpRefs.current[idx + 1]) {
      otpRefs.current[idx + 1].focus();
    }
  };

  const handleSendOtp = () => {
    if (!recoveryInput.trim()) {
      showFeedback('Required', 'Please enter your registered email or mobile number.', true);
      return;
    }
    setForgotStep(2);
  };

  const handleVerifyOtp = () => {
    if (otpDigits.join('').length < 6) {
      showFeedback('Invalid OTP', 'Please enter all 6 digits.', true);
      return;
    }
    setForgotStep(3);
  };

  const handleResetPassword = () => {
    if (resetPwd.trim().length < 8) {
      showFeedback('Invalid Password', 'New password must be at least 8 characters.', true);
      return;
    }
    if (resetPwd !== resetConfirmPwd) {
      showFeedback('Mismatch', 'Passwords do not match.', true);
      return;
    }
    setRecoveryInput('');
    setOtpDigits(['', '', '', '', '', '']);
    setResetPwd('');
    setResetConfirmPwd('');
    setForgotStep(1);
    setActiveModal(null);
    showFeedback('Success', 'Password reset successfully.');
  };

  return (
    <View style={[styles.container, { backgroundColor: bg }]}>
      <View style={[styles.header, { backgroundColor: cardBg, borderBottomColor: borderCol }]}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <ChevronLeft size={22} color={textPrimary} strokeWidth={2} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: textPrimary }]}>Settings</Text>
        <View style={{ width: 34 }} />
        {/* Custom CCCP Feedback Modal */}
      <Modal visible={Boolean(feedback)} transparent animationType="fade" onRequestClose={() => setFeedback(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: cardBg, borderColor: borderCol, borderWidth: 1 }]}>
            <Text style={[styles.modalTitle, { color: feedback?.isError ? COLORS.emergency : COLORS.success }]}>
              {feedback?.title}
            </Text>
            <Text style={{ fontSize: 14, color: textSecondary, lineHeight: 20 }}>
              {feedback?.message}
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setFeedback(null)}>
              <Text style={styles.primaryBtnText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* 1. Account Settings */}
        <Text style={[styles.sectionLabel, { color: textSecondary }]}>Account Settings</Text>
        <View style={[styles.card, { backgroundColor: cardBg, borderColor: borderCol }]}>
          <TouchableOpacity style={[styles.row, styles.rowBorder, { borderBottomColor: borderCol }]} onPress={onEditProfile}>
            <View style={styles.rowLeft}>
              <View style={[styles.iconBox, { backgroundColor: '#FFF7ED' }]}>
                <User size={16} color="#F97316" strokeWidth={1.75} />
                {/* Custom CCCP Feedback Modal */}
      <Modal visible={Boolean(feedback)} transparent animationType="fade" onRequestClose={() => setFeedback(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: cardBg, borderColor: borderCol, borderWidth: 1 }]}>
            <Text style={[styles.modalTitle, { color: feedback?.isError ? COLORS.emergency : COLORS.success }]}>
              {feedback?.title}
            </Text>
            <Text style={{ fontSize: 14, color: textSecondary, lineHeight: 20 }}>
              {feedback?.message}
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setFeedback(null)}>
              <Text style={styles.primaryBtnText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
              <Text style={[styles.rowText, { color: textPrimary }]}>Personal Information</Text>
              {/* Custom CCCP Feedback Modal */}
      <Modal visible={Boolean(feedback)} transparent animationType="fade" onRequestClose={() => setFeedback(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: cardBg, borderColor: borderCol, borderWidth: 1 }]}>
            <Text style={[styles.modalTitle, { color: feedback?.isError ? COLORS.emergency : COLORS.success }]}>
              {feedback?.title}
            </Text>
            <Text style={{ fontSize: 14, color: textSecondary, lineHeight: 20 }}>
              {feedback?.message}
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setFeedback(null)}>
              <Text style={styles.primaryBtnText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
            <ChevronRight size={18} color={textSecondary} strokeWidth={1.75} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.row} onPress={() => setActiveModal('password')}>
            <View style={styles.rowLeft}>
              <View style={[styles.iconBox, { backgroundColor: '#EEF2FF' }]}>
                <Lock size={16} color="#4F46E5" strokeWidth={1.75} />
                {/* Custom CCCP Feedback Modal */}
      <Modal visible={Boolean(feedback)} transparent animationType="fade" onRequestClose={() => setFeedback(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: cardBg, borderColor: borderCol, borderWidth: 1 }]}>
            <Text style={[styles.modalTitle, { color: feedback?.isError ? COLORS.emergency : COLORS.success }]}>
              {feedback?.title}
            </Text>
            <Text style={{ fontSize: 14, color: textSecondary, lineHeight: 20 }}>
              {feedback?.message}
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setFeedback(null)}>
              <Text style={styles.primaryBtnText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
              <Text style={[styles.rowText, { color: textPrimary }]}>Change Password</Text>
              {/* Custom CCCP Feedback Modal */}
      <Modal visible={Boolean(feedback)} transparent animationType="fade" onRequestClose={() => setFeedback(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: cardBg, borderColor: borderCol, borderWidth: 1 }]}>
            <Text style={[styles.modalTitle, { color: feedback?.isError ? COLORS.emergency : COLORS.success }]}>
              {feedback?.title}
            </Text>
            <Text style={{ fontSize: 14, color: textSecondary, lineHeight: 20 }}>
              {feedback?.message}
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setFeedback(null)}>
              <Text style={styles.primaryBtnText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
            <ChevronRight size={18} color={textSecondary} strokeWidth={1.75} />
          </TouchableOpacity>
          {/* Custom CCCP Feedback Modal */}
      <Modal visible={Boolean(feedback)} transparent animationType="fade" onRequestClose={() => setFeedback(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: cardBg, borderColor: borderCol, borderWidth: 1 }]}>
            <Text style={[styles.modalTitle, { color: feedback?.isError ? COLORS.emergency : COLORS.success }]}>
              {feedback?.title}
            </Text>
            <Text style={{ fontSize: 14, color: textSecondary, lineHeight: 20 }}>
              {feedback?.message}
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setFeedback(null)}>
              <Text style={styles.primaryBtnText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>

        {/* 2. Notifications */}
        <Text style={[styles.sectionLabel, { color: textSecondary }]}>Notifications</Text>
        <View style={[styles.card, { backgroundColor: cardBg, borderColor: borderCol }]}>
          <View style={[styles.row, styles.rowBorder, { borderBottomColor: borderCol }]}>
            <View style={styles.rowLeft}>
              <View style={[styles.iconBox, { backgroundColor: '#F5F3FF' }]}>
                <Bell size={16} color="#7C3AED" strokeWidth={1.75} />
                {/* Custom CCCP Feedback Modal */}
      <Modal visible={Boolean(feedback)} transparent animationType="fade" onRequestClose={() => setFeedback(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: cardBg, borderColor: borderCol, borderWidth: 1 }]}>
            <Text style={[styles.modalTitle, { color: feedback?.isError ? COLORS.emergency : COLORS.success }]}>
              {feedback?.title}
            </Text>
            <Text style={{ fontSize: 14, color: textSecondary, lineHeight: 20 }}>
              {feedback?.message}
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setFeedback(null)}>
              <Text style={styles.primaryBtnText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
              <Text style={[styles.rowText, { color: textPrimary }]}>App Notifications</Text>
              {/* Custom CCCP Feedback Modal */}
      <Modal visible={Boolean(feedback)} transparent animationType="fade" onRequestClose={() => setFeedback(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: cardBg, borderColor: borderCol, borderWidth: 1 }]}>
            <Text style={[styles.modalTitle, { color: feedback?.isError ? COLORS.emergency : COLORS.success }]}>
              {feedback?.title}
            </Text>
            <Text style={{ fontSize: 14, color: textSecondary, lineHeight: 20 }}>
              {feedback?.message}
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setFeedback(null)}>
              <Text style={styles.primaryBtnText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
            <Switch
              value={appNotif}
              onValueChange={setAppNotif}
              trackColor={{ false: '#CBD5E1', true: '#FDBA74' }}
              thumbColor={appNotif ? '#F97316' : '#F8FAFC'}
            />
            {/* Custom CCCP Feedback Modal */}
      <Modal visible={Boolean(feedback)} transparent animationType="fade" onRequestClose={() => setFeedback(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: cardBg, borderColor: borderCol, borderWidth: 1 }]}>
            <Text style={[styles.modalTitle, { color: feedback?.isError ? COLORS.emergency : COLORS.success }]}>
              {feedback?.title}
            </Text>
            <Text style={{ fontSize: 14, color: textSecondary, lineHeight: 20 }}>
              {feedback?.message}
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setFeedback(null)}>
              <Text style={styles.primaryBtnText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
          <View style={[styles.row, styles.rowBorder, { borderBottomColor: borderCol }]}>
            <View style={styles.rowLeft}>
              <View style={[styles.iconBox, { backgroundColor: '#ECFDF5' }]}>
                <CalendarCheck size={16} color="#059669" strokeWidth={1.75} />
                {/* Custom CCCP Feedback Modal */}
      <Modal visible={Boolean(feedback)} transparent animationType="fade" onRequestClose={() => setFeedback(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: cardBg, borderColor: borderCol, borderWidth: 1 }]}>
            <Text style={[styles.modalTitle, { color: feedback?.isError ? COLORS.emergency : COLORS.success }]}>
              {feedback?.title}
            </Text>
            <Text style={{ fontSize: 14, color: textSecondary, lineHeight: 20 }}>
              {feedback?.message}
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setFeedback(null)}>
              <Text style={styles.primaryBtnText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
              <Text style={[styles.rowText, { color: textPrimary }]}>Booking Updates</Text>
              {/* Custom CCCP Feedback Modal */}
      <Modal visible={Boolean(feedback)} transparent animationType="fade" onRequestClose={() => setFeedback(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: cardBg, borderColor: borderCol, borderWidth: 1 }]}>
            <Text style={[styles.modalTitle, { color: feedback?.isError ? COLORS.emergency : COLORS.success }]}>
              {feedback?.title}
            </Text>
            <Text style={{ fontSize: 14, color: textSecondary, lineHeight: 20 }}>
              {feedback?.message}
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setFeedback(null)}>
              <Text style={styles.primaryBtnText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
            <Switch
              value={bookingUpdates}
              onValueChange={setBookingUpdates}
              trackColor={{ false: '#CBD5E1', true: '#FDBA74' }}
              thumbColor={bookingUpdates ? '#F97316' : '#F8FAFC'}
            />
            {/* Custom CCCP Feedback Modal */}
      <Modal visible={Boolean(feedback)} transparent animationType="fade" onRequestClose={() => setFeedback(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: cardBg, borderColor: borderCol, borderWidth: 1 }]}>
            <Text style={[styles.modalTitle, { color: feedback?.isError ? COLORS.emergency : COLORS.success }]}>
              {feedback?.title}
            </Text>
            <Text style={{ fontSize: 14, color: textSecondary, lineHeight: 20 }}>
              {feedback?.message}
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setFeedback(null)}>
              <Text style={styles.primaryBtnText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
          <View style={styles.row}>
            <View style={styles.rowLeft}>
              <View style={[styles.iconBox, { backgroundColor: '#FFFBEB' }]}>
                <Gift size={16} color="#D97706" strokeWidth={1.75} />
                {/* Custom CCCP Feedback Modal */}
      <Modal visible={Boolean(feedback)} transparent animationType="fade" onRequestClose={() => setFeedback(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: cardBg, borderColor: borderCol, borderWidth: 1 }]}>
            <Text style={[styles.modalTitle, { color: feedback?.isError ? COLORS.emergency : COLORS.success }]}>
              {feedback?.title}
            </Text>
            <Text style={{ fontSize: 14, color: textSecondary, lineHeight: 20 }}>
              {feedback?.message}
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setFeedback(null)}>
              <Text style={styles.primaryBtnText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
              <Text style={[styles.rowText, { color: textPrimary }]}>Promotional Notifications</Text>
              {/* Custom CCCP Feedback Modal */}
      <Modal visible={Boolean(feedback)} transparent animationType="fade" onRequestClose={() => setFeedback(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: cardBg, borderColor: borderCol, borderWidth: 1 }]}>
            <Text style={[styles.modalTitle, { color: feedback?.isError ? COLORS.emergency : COLORS.success }]}>
              {feedback?.title}
            </Text>
            <Text style={{ fontSize: 14, color: textSecondary, lineHeight: 20 }}>
              {feedback?.message}
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setFeedback(null)}>
              <Text style={styles.primaryBtnText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
            <Switch
              value={promoNotif}
              onValueChange={setPromoNotif}
              trackColor={{ false: '#CBD5E1', true: '#FDBA74' }}
              thumbColor={promoNotif ? '#F97316' : '#F8FAFC'}
            />
            {/* Custom CCCP Feedback Modal */}
      <Modal visible={Boolean(feedback)} transparent animationType="fade" onRequestClose={() => setFeedback(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: cardBg, borderColor: borderCol, borderWidth: 1 }]}>
            <Text style={[styles.modalTitle, { color: feedback?.isError ? COLORS.emergency : COLORS.success }]}>
              {feedback?.title}
            </Text>
            <Text style={{ fontSize: 14, color: textSecondary, lineHeight: 20 }}>
              {feedback?.message}
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setFeedback(null)}>
              <Text style={styles.primaryBtnText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
          {/* Custom CCCP Feedback Modal */}
      <Modal visible={Boolean(feedback)} transparent animationType="fade" onRequestClose={() => setFeedback(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: cardBg, borderColor: borderCol, borderWidth: 1 }]}>
            <Text style={[styles.modalTitle, { color: feedback?.isError ? COLORS.emergency : COLORS.success }]}>
              {feedback?.title}
            </Text>
            <Text style={{ fontSize: 14, color: textSecondary, lineHeight: 20 }}>
              {feedback?.message}
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setFeedback(null)}>
              <Text style={styles.primaryBtnText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>

          {/* Custom CCCP Feedback Modal */}
      <Modal visible={Boolean(feedback)} transparent animationType="fade" onRequestClose={() => setFeedback(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: cardBg, borderColor: borderCol, borderWidth: 1 }]}>
            <Text style={[styles.modalTitle, { color: feedback?.isError ? COLORS.emergency : COLORS.success }]}>
              {feedback?.title}
            </Text>
            <Text style={{ fontSize: 14, color: textSecondary, lineHeight: 20 }}>
              {feedback?.message}
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setFeedback(null)}>
              <Text style={styles.primaryBtnText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

        {/* 4. Privacy & Security */}
        <Text style={[styles.sectionLabel, { color: textSecondary }]}>Privacy &amp; Security</Text>
        <View style={[styles.card, { backgroundColor: cardBg, borderColor: borderCol }]}>
          <TouchableOpacity style={[styles.row, styles.rowBorder, { borderBottomColor: borderCol }]} onPress={() => setActiveModal('privacy')}>
            <View style={styles.rowLeft}>
              <View style={[styles.iconBox, { backgroundColor: '#EEF2FF' }]}>
                <Shield size={16} color="#4F46E5" strokeWidth={1.75} />
                {/* Custom CCCP Feedback Modal */}
      <Modal visible={Boolean(feedback)} transparent animationType="fade" onRequestClose={() => setFeedback(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: cardBg, borderColor: borderCol, borderWidth: 1 }]}>
            <Text style={[styles.modalTitle, { color: feedback?.isError ? COLORS.emergency : COLORS.success }]}>
              {feedback?.title}
            </Text>
            <Text style={{ fontSize: 14, color: textSecondary, lineHeight: 20 }}>
              {feedback?.message}
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setFeedback(null)}>
              <Text style={styles.primaryBtnText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
              <Text style={[styles.rowText, { color: textPrimary }]}>Privacy Policy</Text>
              {/* Custom CCCP Feedback Modal */}
      <Modal visible={Boolean(feedback)} transparent animationType="fade" onRequestClose={() => setFeedback(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: cardBg, borderColor: borderCol, borderWidth: 1 }]}>
            <Text style={[styles.modalTitle, { color: feedback?.isError ? COLORS.emergency : COLORS.success }]}>
              {feedback?.title}
            </Text>
            <Text style={{ fontSize: 14, color: textSecondary, lineHeight: 20 }}>
              {feedback?.message}
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setFeedback(null)}>
              <Text style={styles.primaryBtnText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
            <ChevronRight size={18} color={textSecondary} strokeWidth={1.75} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.row} onPress={() => setActiveModal('terms')}>
            <View style={styles.rowLeft}>
              <View style={[styles.iconBox, { backgroundColor: '#F1F5F9' }]}>
                <FileText size={16} color="#475569" strokeWidth={1.75} />
                {/* Custom CCCP Feedback Modal */}
      <Modal visible={Boolean(feedback)} transparent animationType="fade" onRequestClose={() => setFeedback(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: cardBg, borderColor: borderCol, borderWidth: 1 }]}>
            <Text style={[styles.modalTitle, { color: feedback?.isError ? COLORS.emergency : COLORS.success }]}>
              {feedback?.title}
            </Text>
            <Text style={{ fontSize: 14, color: textSecondary, lineHeight: 20 }}>
              {feedback?.message}
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setFeedback(null)}>
              <Text style={styles.primaryBtnText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
              <Text style={[styles.rowText, { color: textPrimary }]}>Terms &amp; Conditions</Text>
              {/* Custom CCCP Feedback Modal */}
      <Modal visible={Boolean(feedback)} transparent animationType="fade" onRequestClose={() => setFeedback(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: cardBg, borderColor: borderCol, borderWidth: 1 }]}>
            <Text style={[styles.modalTitle, { color: feedback?.isError ? COLORS.emergency : COLORS.success }]}>
              {feedback?.title}
            </Text>
            <Text style={{ fontSize: 14, color: textSecondary, lineHeight: 20 }}>
              {feedback?.message}
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setFeedback(null)}>
              <Text style={styles.primaryBtnText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
            <ChevronRight size={18} color={textSecondary} strokeWidth={1.75} />
          </TouchableOpacity>
          {/* Custom CCCP Feedback Modal */}
      <Modal visible={Boolean(feedback)} transparent animationType="fade" onRequestClose={() => setFeedback(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: cardBg, borderColor: borderCol, borderWidth: 1 }]}>
            <Text style={[styles.modalTitle, { color: feedback?.isError ? COLORS.emergency : COLORS.success }]}>
              {feedback?.title}
            </Text>
            <Text style={{ fontSize: 14, color: textSecondary, lineHeight: 20 }}>
              {feedback?.message}
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setFeedback(null)}>
              <Text style={styles.primaryBtnText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>

        {/* 5. Help & Support */}
        <Text style={[styles.sectionLabel, { color: textSecondary }]}>Help &amp; Support</Text>
        <View style={[styles.card, { backgroundColor: cardBg, borderColor: borderCol }]}>
          <TouchableOpacity style={[styles.row, styles.rowBorder, { borderBottomColor: borderCol }]} onPress={() => onNavigate && onNavigate('HelpSupport')}>
            <View style={styles.rowLeft}>
              <View style={[styles.iconBox, { backgroundColor: '#FEF2F2' }]}>
                <Headphones size={16} color="#EF4444" strokeWidth={1.75} />
                {/* Custom CCCP Feedback Modal */}
      <Modal visible={Boolean(feedback)} transparent animationType="fade" onRequestClose={() => setFeedback(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: cardBg, borderColor: borderCol, borderWidth: 1 }]}>
            <Text style={[styles.modalTitle, { color: feedback?.isError ? COLORS.emergency : COLORS.success }]}>
              {feedback?.title}
            </Text>
            <Text style={{ fontSize: 14, color: textSecondary, lineHeight: 20 }}>
              {feedback?.message}
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setFeedback(null)}>
              <Text style={styles.primaryBtnText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
              <Text style={[styles.rowText, { color: textPrimary }]}>Contact Support</Text>
              {/* Custom CCCP Feedback Modal */}
      <Modal visible={Boolean(feedback)} transparent animationType="fade" onRequestClose={() => setFeedback(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: cardBg, borderColor: borderCol, borderWidth: 1 }]}>
            <Text style={[styles.modalTitle, { color: feedback?.isError ? COLORS.emergency : COLORS.success }]}>
              {feedback?.title}
            </Text>
            <Text style={{ fontSize: 14, color: textSecondary, lineHeight: 20 }}>
              {feedback?.message}
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setFeedback(null)}>
              <Text style={styles.primaryBtnText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
            <ChevronRight size={18} color={textSecondary} strokeWidth={1.75} />
          </TouchableOpacity>
          <TouchableOpacity style={[styles.row, styles.rowBorder, { borderBottomColor: borderCol }]} onPress={() => setActiveModal('about')}>
            <View style={styles.rowLeft}>
              <View style={[styles.iconBox, { backgroundColor: '#F0F9FF' }]}>
                <Info size={16} color="#0284C7" strokeWidth={1.75} />
                {/* Custom CCCP Feedback Modal */}
      <Modal visible={Boolean(feedback)} transparent animationType="fade" onRequestClose={() => setFeedback(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: cardBg, borderColor: borderCol, borderWidth: 1 }]}>
            <Text style={[styles.modalTitle, { color: feedback?.isError ? COLORS.emergency : COLORS.success }]}>
              {feedback?.title}
            </Text>
            <Text style={{ fontSize: 14, color: textSecondary, lineHeight: 20 }}>
              {feedback?.message}
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setFeedback(null)}>
              <Text style={styles.primaryBtnText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
              <Text style={[styles.rowText, { color: textPrimary }]}>About CCCP</Text>
              {/* Custom CCCP Feedback Modal */}
      <Modal visible={Boolean(feedback)} transparent animationType="fade" onRequestClose={() => setFeedback(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: cardBg, borderColor: borderCol, borderWidth: 1 }]}>
            <Text style={[styles.modalTitle, { color: feedback?.isError ? COLORS.emergency : COLORS.success }]}>
              {feedback?.title}
            </Text>
            <Text style={{ fontSize: 14, color: textSecondary, lineHeight: 20 }}>
              {feedback?.message}
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setFeedback(null)}>
              <Text style={styles.primaryBtnText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
            <ChevronRight size={18} color={textSecondary} strokeWidth={1.75} />
          </TouchableOpacity>
          <View style={styles.row}>
            <View style={styles.rowLeft}>
              <View style={[styles.iconBox, { backgroundColor: '#F8FAFC' }]}>
                <Info size={16} color="#64748B" strokeWidth={1.75} />
                {/* Custom CCCP Feedback Modal */}
      <Modal visible={Boolean(feedback)} transparent animationType="fade" onRequestClose={() => setFeedback(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: cardBg, borderColor: borderCol, borderWidth: 1 }]}>
            <Text style={[styles.modalTitle, { color: feedback?.isError ? COLORS.emergency : COLORS.success }]}>
              {feedback?.title}
            </Text>
            <Text style={{ fontSize: 14, color: textSecondary, lineHeight: 20 }}>
              {feedback?.message}
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setFeedback(null)}>
              <Text style={styles.primaryBtnText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
              <Text style={[styles.rowText, { color: textPrimary }]}>App Version</Text>
              {/* Custom CCCP Feedback Modal */}
      <Modal visible={Boolean(feedback)} transparent animationType="fade" onRequestClose={() => setFeedback(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: cardBg, borderColor: borderCol, borderWidth: 1 }]}>
            <Text style={[styles.modalTitle, { color: feedback?.isError ? COLORS.emergency : COLORS.success }]}>
              {feedback?.title}
            </Text>
            <Text style={{ fontSize: 14, color: textSecondary, lineHeight: 20 }}>
              {feedback?.message}
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setFeedback(null)}>
              <Text style={styles.primaryBtnText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
            <Text style={{ fontSize: 12, color: textSecondary, fontWeight: '700' }}>v1.0.0</Text>
            {/* Custom CCCP Feedback Modal */}
      <Modal visible={Boolean(feedback)} transparent animationType="fade" onRequestClose={() => setFeedback(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: cardBg, borderColor: borderCol, borderWidth: 1 }]}>
            <Text style={[styles.modalTitle, { color: feedback?.isError ? COLORS.emergency : COLORS.success }]}>
              {feedback?.title}
            </Text>
            <Text style={{ fontSize: 14, color: textSecondary, lineHeight: 20 }}>
              {feedback?.message}
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setFeedback(null)}>
              <Text style={styles.primaryBtnText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
          {/* Custom CCCP Feedback Modal */}
      <Modal visible={Boolean(feedback)} transparent animationType="fade" onRequestClose={() => setFeedback(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: cardBg, borderColor: borderCol, borderWidth: 1 }]}>
            <Text style={[styles.modalTitle, { color: feedback?.isError ? COLORS.emergency : COLORS.success }]}>
              {feedback?.title}
            </Text>
            <Text style={{ fontSize: 14, color: textSecondary, lineHeight: 20 }}>
              {feedback?.message}
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setFeedback(null)}>
              <Text style={styles.primaryBtnText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>

        {/* 6. Logout */}
        <TouchableOpacity style={styles.logoutBtn} onPress={onLogout}>
          <LogOut size={18} color={COLORS.emergency} strokeWidth={1.75} />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Change Password Modal */}
      <Modal visible={activeModal === 'password'} transparent animationType="fade" onRequestClose={() => setActiveModal(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Change Password</Text>
              <TouchableOpacity onPress={() => setActiveModal(null)}>
                <X size={20} color={COLORS.textSecondary} strokeWidth={2} />
              </TouchableOpacity>
              {/* Custom CCCP Feedback Modal */}
      <Modal visible={Boolean(feedback)} transparent animationType="fade" onRequestClose={() => setFeedback(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: cardBg, borderColor: borderCol, borderWidth: 1 }]}>
            <Text style={[styles.modalTitle, { color: feedback?.isError ? COLORS.emergency : COLORS.success }]}>
              {feedback?.title}
            </Text>
            <Text style={{ fontSize: 14, color: textSecondary, lineHeight: 20 }}>
              {feedback?.message}
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setFeedback(null)}>
              <Text style={styles.primaryBtnText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>

            <Text style={styles.inputLabel}>Current Password</Text>
            <View style={styles.pwdWrap}>
              <TextInput
                style={styles.pwdInput}
                placeholder="Enter current password"
                placeholderTextColor="#9CA3AF"
                secureTextEntry={!showCurrent}
                value={currentPwd}
                onChangeText={setCurrentPwd}
              />
              <TouchableOpacity onPress={() => setShowCurrent((s) => !s)} style={styles.eyeBtn}>
                {showCurrent ? <EyeOff size={18} color="#6B7280" /> : <Eye size={18} color="#6B7280" />}
              </TouchableOpacity>
              {/* Custom CCCP Feedback Modal */}
      <Modal visible={Boolean(feedback)} transparent animationType="fade" onRequestClose={() => setFeedback(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: cardBg, borderColor: borderCol, borderWidth: 1 }]}>
            <Text style={[styles.modalTitle, { color: feedback?.isError ? COLORS.emergency : COLORS.success }]}>
              {feedback?.title}
            </Text>
            <Text style={{ fontSize: 14, color: textSecondary, lineHeight: 20 }}>
              {feedback?.message}
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setFeedback(null)}>
              <Text style={styles.primaryBtnText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
            <TouchableOpacity
              style={{ alignSelf: 'flex-end' }}
              onPress={() => {
                setForgotStep(1);
                setActiveModal('forgot');
              }}
            >
              <Text style={{ fontSize: 13, fontWeight: '700', color: '#EA580C' }}>Forgot Password?</Text>
            </TouchableOpacity>

            <Text style={styles.inputLabel}>New Password</Text>
            <View style={styles.pwdWrap}>
              <TextInput
                style={styles.pwdInput}
                placeholder="Enter new password (min. 8 characters)"
                placeholderTextColor="#9CA3AF"
                secureTextEntry={!showNew}
                value={newPwd}
                onChangeText={setNewPwd}
              />
              <TouchableOpacity onPress={() => setShowNew((s) => !s)} style={styles.eyeBtn}>
                {showNew ? <EyeOff size={18} color="#6B7280" /> : <Eye size={18} color="#6B7280" />}
              </TouchableOpacity>
              {/* Custom CCCP Feedback Modal */}
      <Modal visible={Boolean(feedback)} transparent animationType="fade" onRequestClose={() => setFeedback(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: cardBg, borderColor: borderCol, borderWidth: 1 }]}>
            <Text style={[styles.modalTitle, { color: feedback?.isError ? COLORS.emergency : COLORS.success }]}>
              {feedback?.title}
            </Text>
            <Text style={{ fontSize: 14, color: textSecondary, lineHeight: 20 }}>
              {feedback?.message}
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setFeedback(null)}>
              <Text style={styles.primaryBtnText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>

            <Text style={styles.inputLabel}>Confirm New Password</Text>
            <View style={styles.pwdWrap}>
              <TextInput
                style={styles.pwdInput}
                placeholder="Re-enter new password"
                placeholderTextColor="#9CA3AF"
                secureTextEntry={!showConfirm}
                value={confirmPwd}
                onChangeText={setConfirmPwd}
              />
              <TouchableOpacity onPress={() => setShowConfirm((s) => !s)} style={styles.eyeBtn}>
                {showConfirm ? <EyeOff size={18} color="#6B7280" /> : <Eye size={18} color="#6B7280" />}
              </TouchableOpacity>
              {/* Custom CCCP Feedback Modal */}
      <Modal visible={Boolean(feedback)} transparent animationType="fade" onRequestClose={() => setFeedback(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: cardBg, borderColor: borderCol, borderWidth: 1 }]}>
            <Text style={[styles.modalTitle, { color: feedback?.isError ? COLORS.emergency : COLORS.success }]}>
              {feedback?.title}
            </Text>
            <Text style={{ fontSize: 14, color: textSecondary, lineHeight: 20 }}>
              {feedback?.message}
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setFeedback(null)}>
              <Text style={styles.primaryBtnText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>

            <TouchableOpacity style={styles.primaryBtn} onPress={handleSavePassword}>
              <Text style={styles.primaryBtnText}>Update Password</Text>
            </TouchableOpacity>
            {/* Custom CCCP Feedback Modal */}
      <Modal visible={Boolean(feedback)} transparent animationType="fade" onRequestClose={() => setFeedback(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: cardBg, borderColor: borderCol, borderWidth: 1 }]}>
            <Text style={[styles.modalTitle, { color: feedback?.isError ? COLORS.emergency : COLORS.success }]}>
              {feedback?.title}
            </Text>
            <Text style={{ fontSize: 14, color: textSecondary, lineHeight: 20 }}>
              {feedback?.message}
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setFeedback(null)}>
              <Text style={styles.primaryBtnText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
          {/* Custom CCCP Feedback Modal */}
      <Modal visible={Boolean(feedback)} transparent animationType="fade" onRequestClose={() => setFeedback(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: cardBg, borderColor: borderCol, borderWidth: 1 }]}>
            <Text style={[styles.modalTitle, { color: feedback?.isError ? COLORS.emergency : COLORS.success }]}>
              {feedback?.title}
            </Text>
            <Text style={{ fontSize: 14, color: textSecondary, lineHeight: 20 }}>
              {feedback?.message}
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setFeedback(null)}>
              <Text style={styles.primaryBtnText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
      </Modal>

      {/* Forgot Password 3-Step Modal */}
      <Modal visible={activeModal === 'forgot'} transparent animationType="fade" onRequestClose={() => setActiveModal('password')}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <TouchableOpacity
                onPress={() => {
                  if (forgotStep > 1) {
                    setForgotStep((s) => s - 1);
                  } else {
                    setActiveModal('password');
                  }
                }}
              >
                <ChevronLeft size={22} color={COLORS.textPrimary} strokeWidth={2} />
              </TouchableOpacity>
              <Text style={styles.modalTitle}>Reset Your Password</Text>
              <TouchableOpacity onPress={() => setActiveModal(null)}>
                <X size={20} color={COLORS.textSecondary} strokeWidth={2} />
              </TouchableOpacity>
              {/* Custom CCCP Feedback Modal */}
      <Modal visible={Boolean(feedback)} transparent animationType="fade" onRequestClose={() => setFeedback(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: cardBg, borderColor: borderCol, borderWidth: 1 }]}>
            <Text style={[styles.modalTitle, { color: feedback?.isError ? COLORS.emergency : COLORS.success }]}>
              {feedback?.title}
            </Text>
            <Text style={{ fontSize: 14, color: textSecondary, lineHeight: 20 }}>
              {feedback?.message}
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setFeedback(null)}>
              <Text style={styles.primaryBtnText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>

            {forgotStep === 1 && (
              <>
                <Text style={{ fontSize: 13, color: '#6B7280' }}>
                  Enter your registered email or mobile number to receive a 6-digit verification code.
                </Text>
                <TextInput
                  style={styles.input}
                  placeholder="Email or Phone Number"
                  placeholderTextColor="#9CA3AF"
                  value={recoveryInput}
                  onChangeText={setRecoveryInput}
                />
                <TouchableOpacity style={styles.primaryBtn} onPress={handleSendOtp}>
                  <Text style={styles.primaryBtnText}>Send OTP</Text>
                </TouchableOpacity>
              </>
            )}

            {forgotStep === 2 && (
              <>
                <Text style={{ fontSize: 13, color: '#6B7280' }}>
                  Enter the 6-digit verification code sent to {recoveryInput}.
                </Text>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 6 }}>
                  {otpDigits.map((d, idx) => (
                    <TextInput
                      key={idx}
                      ref={(el) => (otpRefs.current[idx] = el)}
                      style={{
                        flex: 1,
                        height: 46,
                        borderWidth: 1,
                        borderColor: '#D1D5DB',
                        borderRadius: 10,
                        textAlign: 'center',
                        fontSize: 18,
                        fontWeight: '700',
                        color: '#1F2937',
                        backgroundColor: '#FFFFFF',
                      }}
                      keyboardType="number-pad"
                      maxLength={1}
                      value={d}
                      onChangeText={(val) => handleOtpChange(val, idx)}
                    />
                  ))}
                  {/* Custom CCCP Feedback Modal */}
      <Modal visible={Boolean(feedback)} transparent animationType="fade" onRequestClose={() => setFeedback(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: cardBg, borderColor: borderCol, borderWidth: 1 }]}>
            <Text style={[styles.modalTitle, { color: feedback?.isError ? COLORS.emergency : COLORS.success }]}>
              {feedback?.title}
            </Text>
            <Text style={{ fontSize: 14, color: textSecondary, lineHeight: 20 }}>
              {feedback?.message}
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setFeedback(null)}>
              <Text style={styles.primaryBtnText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
                <TouchableOpacity onPress={() => showFeedback('OTP Resent', 'A new 6-digit code has been sent.')}>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: '#EA580C', textAlign: 'right' }}>Resend OTP</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.primaryBtn} onPress={handleVerifyOtp}>
                  <Text style={styles.primaryBtnText}>Verify &amp; Continue</Text>
                </TouchableOpacity>
              </>
            )}

            {forgotStep === 3 && (
              <>
                <Text style={styles.inputLabel}>New Password</Text>
                <View style={styles.pwdWrap}>
                  <TextInput
                    style={styles.pwdInput}
                    placeholder="Enter new password (min. 8 characters)"
                    placeholderTextColor="#9CA3AF"
                    secureTextEntry={!showResetPwd}
                    value={resetPwd}
                    onChangeText={setResetPwd}
                  />
                  <TouchableOpacity onPress={() => setShowResetPwd((s) => !s)} style={styles.eyeBtn}>
                    {showResetPwd ? <EyeOff size={18} color="#6B7280" /> : <Eye size={18} color="#6B7280" />}
                  </TouchableOpacity>
                  {/* Custom CCCP Feedback Modal */}
      <Modal visible={Boolean(feedback)} transparent animationType="fade" onRequestClose={() => setFeedback(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: cardBg, borderColor: borderCol, borderWidth: 1 }]}>
            <Text style={[styles.modalTitle, { color: feedback?.isError ? COLORS.emergency : COLORS.success }]}>
              {feedback?.title}
            </Text>
            <Text style={{ fontSize: 14, color: textSecondary, lineHeight: 20 }}>
              {feedback?.message}
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setFeedback(null)}>
              <Text style={styles.primaryBtnText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
                <Text style={styles.inputLabel}>Confirm New Password</Text>
                <View style={styles.pwdWrap}>
                  <TextInput
                    style={styles.pwdInput}
                    placeholder="Re-enter new password"
                    placeholderTextColor="#9CA3AF"
                    secureTextEntry={!showResetConfirm}
                    value={resetConfirmPwd}
                    onChangeText={setResetConfirmPwd}
                  />
                  <TouchableOpacity onPress={() => setShowResetConfirm((s) => !s)} style={styles.eyeBtn}>
                    {showResetConfirm ? <EyeOff size={18} color="#6B7280" /> : <Eye size={18} color="#6B7280" />}
                  </TouchableOpacity>
                  {/* Custom CCCP Feedback Modal */}
      <Modal visible={Boolean(feedback)} transparent animationType="fade" onRequestClose={() => setFeedback(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: cardBg, borderColor: borderCol, borderWidth: 1 }]}>
            <Text style={[styles.modalTitle, { color: feedback?.isError ? COLORS.emergency : COLORS.success }]}>
              {feedback?.title}
            </Text>
            <Text style={{ fontSize: 14, color: textSecondary, lineHeight: 20 }}>
              {feedback?.message}
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setFeedback(null)}>
              <Text style={styles.primaryBtnText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
                <TouchableOpacity style={styles.primaryBtn} onPress={handleResetPassword}>
                  <Text style={styles.primaryBtnText}>Reset Password</Text>
                </TouchableOpacity>
              </>
            )}
            {/* Custom CCCP Feedback Modal */}
      <Modal visible={Boolean(feedback)} transparent animationType="fade" onRequestClose={() => setFeedback(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: cardBg, borderColor: borderCol, borderWidth: 1 }]}>
            <Text style={[styles.modalTitle, { color: feedback?.isError ? COLORS.emergency : COLORS.success }]}>
              {feedback?.title}
            </Text>
            <Text style={{ fontSize: 14, color: textSecondary, lineHeight: 20 }}>
              {feedback?.message}
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setFeedback(null)}>
              <Text style={styles.primaryBtnText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
          {/* Custom CCCP Feedback Modal */}
      <Modal visible={Boolean(feedback)} transparent animationType="fade" onRequestClose={() => setFeedback(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: cardBg, borderColor: borderCol, borderWidth: 1 }]}>
            <Text style={[styles.modalTitle, { color: feedback?.isError ? COLORS.emergency : COLORS.success }]}>
              {feedback?.title}
            </Text>
            <Text style={{ fontSize: 14, color: textSecondary, lineHeight: 20 }}>
              {feedback?.message}
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setFeedback(null)}>
              <Text style={styles.primaryBtnText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
      </Modal>

      {/* Info Modal (Privacy / Terms / About) */}
      <Modal visible={['privacy', 'terms', 'about'].includes(activeModal)} transparent animationType="fade" onRequestClose={() => setActiveModal(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {activeModal === 'about' ? 'About CCCP' : activeModal === 'privacy' ? 'Privacy Policy' : 'Terms & Conditions'}
            </Text>
            <Text style={{ fontSize: 13, color: COLORS.textSecondary, lineHeight: 20 }}>
              {activeModal === 'about'
                ? 'CCCP (Complete Car Care Platform) v1.0.0\nCare • Connect • Assist\nYour trusted automotive service and roadside assistance partner.'
                : activeModal === 'privacy'
                ? 'CCCP respects your privacy. Your personal details, vehicle records, and booking history are encrypted and used strictly to deliver automotive services.'
                : 'By using the CCCP Customer App, you agree to standard service booking, cancellation, and payment terms.'}
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setActiveModal(null)}>
              <Text style={styles.primaryBtnText}>Close</Text>
            </TouchableOpacity>
            {/* Custom CCCP Feedback Modal */}
      <Modal visible={Boolean(feedback)} transparent animationType="fade" onRequestClose={() => setFeedback(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: cardBg, borderColor: borderCol, borderWidth: 1 }]}>
            <Text style={[styles.modalTitle, { color: feedback?.isError ? COLORS.emergency : COLORS.success }]}>
              {feedback?.title}
            </Text>
            <Text style={{ fontSize: 14, color: textSecondary, lineHeight: 20 }}>
              {feedback?.message}
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setFeedback(null)}>
              <Text style={styles.primaryBtnText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
          {/* Custom CCCP Feedback Modal */}
      <Modal visible={Boolean(feedback)} transparent animationType="fade" onRequestClose={() => setFeedback(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: cardBg, borderColor: borderCol, borderWidth: 1 }]}>
            <Text style={[styles.modalTitle, { color: feedback?.isError ? COLORS.emergency : COLORS.success }]}>
              {feedback?.title}
            </Text>
            <Text style={{ fontSize: 14, color: textSecondary, lineHeight: 20 }}>
              {feedback?.message}
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setFeedback(null)}>
              <Text style={styles.primaryBtnText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
      </Modal>
      {/* Custom CCCP Feedback Modal */}
      <Modal visible={Boolean(feedback)} transparent animationType="fade" onRequestClose={() => setFeedback(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: cardBg, borderColor: borderCol, borderWidth: 1 }]}>
            <Text style={[styles.modalTitle, { color: feedback?.isError ? COLORS.emergency : COLORS.success }]}>
              {feedback?.title}
            </Text>
            <Text style={{ fontSize: 14, color: textSecondary, lineHeight: 20 }}>
              {feedback?.message}
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setFeedback(null)}>
              <Text style={styles.primaryBtnText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    height: 56,
    borderBottomWidth: 1,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: { padding: 6 },
  headerTitle: { fontSize: 18, fontWeight: '700' },
  scroll: { padding: 16, paddingBottom: 100 },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    marginBottom: 8,
    marginTop: 6,
    marginLeft: 4,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 14,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  rowBorder: { borderBottomWidth: 1 },
  rowLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBox: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  rowText: { fontSize: 14, fontWeight: '600' },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 14,
    paddingVertical: 14,
    marginTop: 4,
  },
  logoutText: { fontSize: 15, fontWeight: '800', color: COLORS.emergency },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  modalCard: { width: '100%', backgroundColor: '#FFFFFF', borderRadius: 20, padding: 20, gap: 10 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  modalTitle: { fontSize: 17, fontWeight: '800', color: '#1F2937' },
  inputLabel: { fontSize: 12, fontWeight: '700', color: '#374151', marginTop: 2 },
  input: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#1F2937',
    backgroundColor: '#FFFFFF',
  },
  pwdWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
  },
  pwdInput: { flex: 1, paddingVertical: 10, fontSize: 14, color: '#1F2937' },
  eyeBtn: { padding: 4 },
  primaryBtn: { backgroundColor: '#F97316', borderRadius: 12, height: 48, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
});
