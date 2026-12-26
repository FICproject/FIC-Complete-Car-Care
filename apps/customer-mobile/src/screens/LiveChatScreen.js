import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { ChevronLeft, Send, CheckCheck } from 'lucide-react-native';
import { COLORS, API_BASE_URL, getAuthToken } from '../services/api';
import { customerRealtime } from '../services/realtime';

const ROLE_LABELS = {
  customer: 'You',
  service_supervisor: 'Service Supervisor',
  main_admin: 'Main Admin',
};

function formatTime(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export function LiveChatScreen({ user, onBack }) {
  const [thread, setThread] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [connected, setConnected] = useState(false);
  const listRef = useRef(null);

  const customerId = String(user?._id || user?.id || 'me');

  const scrollToBottom = useCallback(() => {
    setTimeout(() => {
      listRef.current?.scrollToEnd({ animated: true });
    }, 80);
  }, []);

  const loadThread = useCallback(async () => {
    try {
      const token = await getAuthToken();
      const res = await fetch(`${API_BASE_URL}/support-chat/thread/${customerId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const json = await res.json();
      if (json?.success && json?.data) {
        setThread(json.data.thread);
        setMessages(Array.isArray(json.data.messages) ? json.data.messages : []);
        scrollToBottom();
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [customerId, scrollToBottom]);

  useEffect(() => {
    loadThread();
  }, [loadThread]);

  useEffect(() => {
    let unsubMsg = () => {};
    let unsubConn = () => {};
    if (customerRealtime) {
      if (typeof customerRealtime.isConnected === 'function') {
        setConnected(customerRealtime.isConnected());
      } else {
        setConnected(true);
      }
      if (typeof customerRealtime.onConnectionChange === 'function') {
        unsubConn = customerRealtime.onConnectionChange((isConn) => setConnected(Boolean(isConn)));
      }
      unsubMsg = customerRealtime.subscribe('new_chat_message', (payload) => {
        const msg = payload?.message;
        if (!msg) return;
        if (thread?._id && String(payload.threadId) !== String(thread._id)) return;
        setMessages((prev) => {
          if (prev.some((m) => String(m._id) === String(msg._id))) return prev;
          return [...prev, msg];
        });
        scrollToBottom();
      });
    }
    return () => {
      unsubMsg();
      unsubConn();
    };
  }, [thread?._id, scrollToBottom]);

  const handleSend = async () => {
    const text = input.trim();
    if (!text || sending) return;
    setSending(true);
    setInput('');
    try {
      const token = await getAuthToken();
      const res = await fetch(`${API_BASE_URL}/support-chat/message`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          threadId: thread?._id,
          customerId,
          text,
        }),
      });
      const json = await res.json();
      if (json?.success && json?.data?.message) {
        const msg = json.data.message;
        setMessages((prev) => {
          if (prev.some((m) => String(m._id) === String(msg._id))) return prev;
          return [...prev, msg];
        });
        scrollToBottom();
      }
    } catch {
      setInput(text);
    } finally {
      setSending(false);
    }
  };

  const renderMessage = ({ item }) => {
    const isCustomer = item.senderRole === 'customer';
    const roleLabel = ROLE_LABELS[item.senderRole] || 'Support';
    return (
      <View style={[styles.msgRow, isCustomer ? styles.msgRowRight : styles.msgRowLeft]}>
        <View style={[styles.bubble, isCustomer ? styles.bubbleCustomer : styles.bubbleSupport]}>
          {!isCustomer && (
            <View style={styles.roleBadge}>
              <Text style={styles.roleBadgeText}>{roleLabel}</Text>
            </View>
          )}
          <Text style={[styles.msgText, isCustomer ? styles.msgTextCustomer : styles.msgTextSupport]}>
            {item.text}
          </Text>
          <View style={styles.msgMeta}>
            <Text style={[styles.timeText, isCustomer ? styles.timeTextCustomer : styles.timeTextSupport]}>
              {formatTime(item.createdAt)}
            </Text>
            {isCustomer && <CheckCheck size={13} color="rgba(255,255,255,0.85)" />}
          </View>
        </View>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 12 : 0}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn} accessibilityLabel="Back">
          <ChevronLeft size={24} color={COLORS.navy || '#1E293B'} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Live Support Chat</Text>
          <View style={styles.statusRow}>
            <View style={[styles.dot, { backgroundColor: connected ? '#16A34A' : '#F59E0B' }]} />
            <Text style={styles.statusText}>{connected ? 'Online' : 'Connecting...'}</Text>
          </View>
        </View>
        <View style={{ width: 32 }} />
      </View>

      {/* Message Feed */}
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#FF6B00" />
        </View>
      ) : (
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item, idx) => String(item._id || idx)}
          renderItem={renderMessage}
          contentContainerStyle={styles.listContent}
          onContentSizeChange={scrollToBottom}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text style={styles.emptyTitle}>Start a conversation</Text>
              <Text style={styles.emptySub}>
                Send a message and our Service Supervisor or Main Admin team will reply shortly.
              </Text>
            </View>
          }
        />
      )}

      {/* Fixed Bottom Input Bar */}
      <View style={styles.inputBar}>
        <TextInput
          style={styles.input}
          value={input}
          onChangeText={setInput}
          placeholder="Type your message..."
          placeholderTextColor="#94A3B8"
          multiline
          maxLength={1000}
        />
        <TouchableOpacity
          style={[styles.sendBtn, (!input.trim() || sending) && styles.sendBtnDisabled]}
          onPress={handleSend}
          disabled={!input.trim() || sending}
        >
          <Send size={18} color="#FFFFFF" />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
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
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F3EDE4',
  },
  backBtn: {
    padding: 4,
  },
  headerCenter: {
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    paddingHorizontal: 14,
    paddingVertical: 16,
    flexGrow: 1,
  },
  emptyBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 28,
    marginTop: 60,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 6,
  },
  emptySub: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 19,
  },
  msgRow: {
    marginBottom: 12,
    flexDirection: 'row',
  },
  msgRowRight: {
    justifyContent: 'flex-end',
  },
  msgRowLeft: {
    justifyContent: 'flex-start',
  },
  bubble: {
    maxWidth: '80%',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  bubbleCustomer: {
    backgroundColor: '#FF6B00',
    borderBottomRightRadius: 4,
  },
  bubbleSupport: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderBottomLeftRadius: 4,
  },
  roleBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFF7ED',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginBottom: 4,
  },
  roleBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#EA580C',
  },
  msgText: {
    fontSize: 14,
    lineHeight: 20,
  },
  msgTextCustomer: {
    color: '#FFFFFF',
  },
  msgTextSupport: {
    color: '#1E293B',
  },
  msgMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    marginTop: 4,
  },
  timeText: {
    fontSize: 10,
  },
  timeTextCustomer: {
    color: 'rgba(255,255,255,0.8)',
  },
  timeTextSupport: {
    color: '#94A3B8',
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    paddingBottom: Platform.OS === 'ios' ? 20 : 12,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F3EDE4',
  },
  input: {
    flex: 1,
    minHeight: 42,
    maxHeight: 110,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 14,
    color: '#1E293B',
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#FF6B00',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendBtnDisabled: {
    opacity: 0.5,
  },
});
