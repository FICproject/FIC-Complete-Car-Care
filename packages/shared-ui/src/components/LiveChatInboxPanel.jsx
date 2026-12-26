import React, { useEffect, useState, useRef, useCallback } from 'react';
import { MessageSquare, Send, User, Phone, RefreshCw } from 'lucide-react';

const ROLE_LABELS = {
  customer: 'Customer',
  service_supervisor: 'Service Supervisor',
  main_admin: 'Main Admin',
};

export function LiveChatInboxPanel({ apiBase = '/api/v1', token, realtime }) {
  const [threads, setThreads] = useState([]);
  const [selectedThread, setSelectedThread] = useState(null);
  const [messages, setMessages] = useState([]);
  const [reply, setReply] = useState('');
  const [loadingThreads, setLoadingThreads] = useState(true);
  const [sending, setSending] = useState(false);
  const endRef = useRef(null);

  const authHeaders = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  const scrollToBottom = useCallback(() => {
    setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
  }, []);

  const loadThreads = useCallback(async () => {
    try {
      const res = await fetch(`${apiBase}/support-chat/threads`, { headers: authHeaders });
      const json = await res.json();
      if (json?.success && Array.isArray(json.data?.threads)) {
        setThreads(json.data.threads);
        if (!selectedThread && json.data.threads[0]) {
          setSelectedThread(json.data.threads[0]);
        }
      }
    } catch {
      // ignore
    } finally {
      setLoadingThreads(false);
    }
  }, [apiBase, token]);

  const loadMessages = useCallback(
    async (threadId) => {
      if (!threadId) return;
      try {
        const res = await fetch(`${apiBase}/support-chat/threads/${threadId}/messages`, {
          headers: authHeaders,
        });
        const json = await res.json();
        if (json?.success && Array.isArray(json.data?.messages)) {
          setMessages(json.data.messages);
          setThreads((prev) =>
            prev.map((t) => (String(t._id) === String(threadId) ? { ...t, unreadCount: 0 } : t))
          );
          scrollToBottom();
        }
      } catch {
        // ignore
      }
    },
    [apiBase, token, scrollToBottom]
  );

  useEffect(() => {
    loadThreads();
  }, [loadThreads]);

  useEffect(() => {
    if (selectedThread?._id) {
      loadMessages(selectedThread._id);
    }
  }, [selectedThread?._id, loadMessages]);

  useEffect(() => {
    if (!realtime || typeof realtime.subscribe !== 'function') return () => {};
    return realtime.subscribe('new_chat_message', (payload) => {
      const msg = payload?.message;
      const incomingThread = payload?.thread;
      if (!msg) return;
      if (incomingThread) {
        setThreads((prev) => {
          const exists = prev.some((t) => String(t._id) === String(incomingThread._id));
          const updated = exists
            ? prev.map((t) => (String(t._id) === String(incomingThread._id) ? incomingThread : t))
            : [incomingThread, ...prev];
          return [...updated].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
        });
      }
      if (selectedThread?._id && String(payload.threadId) === String(selectedThread._id)) {
        setMessages((prev) => {
          if (prev.some((m) => String(m._id) === String(msg._id))) return prev;
          return [...prev, msg];
        });
        scrollToBottom();
      }
    });
  }, [realtime, selectedThread?._id, scrollToBottom]);

  const handleSend = async (e) => {
    e?.preventDefault();
    const text = reply.trim();
    if (!text || !selectedThread?._id || sending) return;
    setSending(true);
    setReply('');
    try {
      const res = await fetch(`${apiBase}/support-chat/message`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          threadId: selectedThread._id,
          customerId: selectedThread.customerId,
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
      setReply(text);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-3 min-h-[580px]">
      {/* Left Sidebar: Customer Threads */}
      <div className="border-r border-slate-200 flex flex-col">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2 font-bold text-slate-800 text-sm">
            <MessageSquare className="w-4 h-4 text-[#E5091B]" />
            Customer Support Inbox ({threads.length})
          </div>
          <button
            type="button"
            onClick={loadThreads}
            className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-600"
            title="Refresh threads"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {loadingThreads ? (
            <div className="p-6 text-center text-xs text-slate-500">Loading conversations...</div>
          ) : threads.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">No customer support chats yet.</div>
          ) : (
            threads.map((t) => {
              const active = String(selectedThread?._id) === String(t._id);
              return (
                <button
                  key={t._id}
                  type="button"
                  onClick={() => setSelectedThread(t)}
                  className={`w-full text-left p-4 hover:bg-slate-50 transition ${
                    active ? 'bg-red-50/70 border-l-4 border-[#E5091B]' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-slate-900 truncate">
                      {t.customerName || 'Customer'}
                    </span>
                    {t.unreadCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-[#E5091B] text-white text-[10px] font-bold">
                        {t.unreadCount}
                      </span>
                    )}
                  </div>
                  {t.customerPhone && (
                    <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                      <Phone className="w-3 h-3" /> {t.customerPhone}
                    </div>
                  )}
                  <div className="text-xs text-slate-600 truncate mt-1">
                    {t.lastMessage || 'No messages yet'}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Right Pane: Live Conversation */}
      <div className="lg:col-span-2 flex flex-col bg-slate-50/50">
        {selectedThread ? (
          <>
            <div className="p-4 bg-white border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-red-50 text-[#E5091B] flex items-center justify-center font-bold">
                  <User className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-bold text-sm text-slate-900">{selectedThread.customerName}</div>
                  <div className="text-xs text-slate-500">{selectedThread.customerPhone || 'Customer'}</div>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold">
                Live
              </span>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 max-h-[440px]">
              {messages.map((m) => {
                const isCustomer = m.senderRole === 'customer';
                return (
                  <div key={m._id} className={`flex ${isCustomer ? 'justify-start' : 'justify-end'}`}>
                    <div
                      className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
                        isCustomer
                          ? 'bg-white border border-slate-200 text-slate-800'
                          : 'bg-[#E5091B] text-white'
                      }`}
                    >
                      <div
                        className={`text-[10px] font-bold mb-1 ${
                          isCustomer ? 'text-slate-500' : 'text-red-100'
                        }`}
                      >
                        {ROLE_LABELS[m.senderRole] || m.senderName}
                      </div>
                      <div>{m.text}</div>
                      <div
                        className={`text-[10px] mt-1 text-right ${
                          isCustomer ? 'text-slate-400' : 'text-red-100'
                        }`}
                      >
                        {m.createdAt ? new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={endRef} />
            </div>

            <form onSubmit={handleSend} className="p-3 bg-white border-t border-slate-200 flex items-center gap-2">
              <input
                type="text"
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                placeholder="Type a reply to customer..."
                className="flex-1 px-4 py-2.5 rounded-full border border-slate-200 text-sm focus:outline-none focus:border-[#E5091B]"
              />
              <button
                type="submit"
                disabled={!reply.trim() || sending}
                className="px-4 py-2.5 rounded-full bg-[#E5091B] hover:bg-[#C80818] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" /> Send
              </button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-sm text-slate-500">
            Select a customer conversation to view messages
          </div>
        )}
      </div>
    </div>
  );
}
