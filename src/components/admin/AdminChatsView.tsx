import {
  ArrowLeft,
  ExternalLink,
  MessageCircle,
  Package,
  Search,
  Send,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ChatMessage, OrderReceipt } from '../../types/shop';
import { groupChatThreads } from '../../utils/accountLogic';
import { buildWhatsAppSendHref } from '../../utils/shopLogic';

interface AdminChatsViewProps {
  chatMessages: ChatMessage[];
  orders: OrderReceipt[];
  onAdminSendChat: (threadId: string, text: string) => void;
}

const QUICK_MACROS = [
  'Your MoMo proof has been reviewed and your official QR PDF certificate is now assigned in Your Account.',
  'True to EU sizing (EU 36–46). For half sizes we recommend sizing up.',
  'Same-day courier dispatch across Kigali is available for verified orders before 16:00.',
  'Please upload your MoMo receipt screenshot or share your Order # so we can assign your QR certificate.',
];

export function AdminChatsView({
  chatMessages,
  orders,
  onAdminSendChat,
}: AdminChatsViewProps) {
  const threads = useMemo(
    () => groupChatThreads(chatMessages, orders),
    [chatMessages, orders]
  );

  const [threadSearch, setThreadSearch] = useState('');
  const [selectedThreadId, setSelectedThreadId] = useState<string>(
    () => threads[0]?.threadId || ''
  );
  const [mobileShowConversation, setMobileShowConversation] = useState(false);
  const [adminReply, setAdminReply] = useState('');

  useEffect(() => {
    if (
      threads.length > 0 &&
      !threads.some((t) => t.threadId === selectedThreadId)
    ) {
      setSelectedThreadId(threads[0].threadId);
    }
  }, [threads, selectedThreadId]);

  const filteredThreads = useMemo(() => {
    const q = threadSearch.trim().toLowerCase();
    if (!q) return threads;
    return threads.filter(
      (t) =>
        t.customerName.toLowerCase().includes(q) ||
        t.threadId.toLowerCase().includes(q) ||
        (t.customerPhone || '').toLowerCase().includes(q) ||
        (t.customerContact || '').toLowerCase().includes(q) ||
        t.linkedOrders.some((o) => o.orderNumber.toLowerCase().includes(q))
    );
  }, [threads, threadSearch]);

  const activeThread = useMemo(
    () =>
      threads.find((t) => t.threadId === selectedThreadId) ||
      filteredThreads[0] ||
      null,
    [threads, filteredThreads, selectedThreadId]
  );

  const handleSelectThread = (threadId: string) => {
    setSelectedThreadId(threadId);
    setMobileShowConversation(true);
  };

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread || !adminReply.trim()) return;
    onAdminSendChat(activeThread.threadId, adminReply.trim());
    setAdminReply('');
  };

  return (
    <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[560px] lg:h-[calc(100vh-12rem)]">
      {/* Left Pane: Instagram-Style Customer DM Inbox */}
      <div
        className={`lg:col-span-4 border-b lg:border-b-0 lg:border-r border-neutral-200 flex flex-col min-h-0 ${
          mobileShowConversation ? 'hidden lg:flex' : 'flex'
        }`}
      >
        <div className="px-4 py-3.5 border-b border-neutral-200 bg-neutral-50/70 space-y-2.5 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MessageCircle className="w-4 h-4 text-black shrink-0" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-black">
                Client Direct Threads
              </h2>
            </div>
            <span className="text-[11px] font-semibold text-neutral-500 tabular-nums">
              {threads.length} {threads.length === 1 ? 'client' : 'clients'}
            </span>
          </div>

          <div className="relative">
            <Search
              className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search client chat threads"
              value={threadSearch}
              onChange={(e) => setThreadSearch(e.target.value)}
              placeholder="Search customer, ID, or order #..."
              className="w-full min-h-[38px] pl-8 pr-3 rounded-lg border border-neutral-300 bg-white text-xs text-black focus:outline-none focus:border-black"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-neutral-100">
          {filteredThreads.length === 0 ? (
            <div className="p-8 text-center text-xs text-neutral-500">
              No private client threads match your filter.
            </div>
          ) : (
            filteredThreads.map((thread) => {
              const isSelected = activeThread?.threadId === thread.threadId;
              const initials = thread.customerName
                .split(/\s+/)
                .slice(0, 2)
                .map((p) => p[0]?.toUpperCase() || '')
                .join('');
              return (
                <button
                  key={thread.threadId}
                  type="button"
                  data-testid={`admin-chat-thread-${thread.threadId}`}
                  onClick={() => handleSelectThread(thread.threadId)}
                  className={`w-full text-left px-4 py-3.5 flex items-start gap-3 transition-colors ${
                    isSelected
                      ? 'bg-neutral-100 border-l-2 border-l-black'
                      : 'bg-white hover:bg-neutral-50'
                  }`}
                >
                  <div className="w-10 h-10 rounded-full bg-black text-white text-xs font-bold flex items-center justify-center shrink-0">
                    {initials || 'AB'}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-black truncate">
                        {thread.customerName}
                      </p>
                      <span className="text-[10px] text-neutral-600 tabular-nums shrink-0">
                        {thread.lastMessage.createdAt}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 mt-0.5 text-[10px] text-neutral-500 truncate">
                      <span className="font-mono bg-neutral-100 border border-neutral-200 px-1.5 py-0.5 rounded truncate max-w-[130px]">
                        {thread.threadId}
                      </span>
                      {thread.linkedOrders.length > 0 && (
                        <span className="inline-flex items-center gap-0.5 text-black font-semibold shrink-0 tabular-nums">
                          <Package className="w-2.5 h-2.5" aria-hidden="true" />
                          {thread.linkedOrders.length}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 mt-1">
                      <p
                        className={`text-xs truncate ${
                          thread.awaitingAdminReply
                            ? 'font-semibold text-black'
                            : 'text-neutral-500'
                        }`}
                      >
                        {thread.lastMessage.sender === 'admin' ? 'You: ' : ''}
                        {thread.lastMessage.text}
                      </p>
                      {thread.awaitingAdminReply && (
                        <span
                          className="w-2 h-2 rounded-full bg-black shrink-0"
                          title="Awaiting admin reply"
                        />
                      )}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Right Pane: Isolated 1-on-1 Customer DM Conversation */}
      <div
        className={`lg:col-span-8 flex flex-col min-h-0 bg-white ${
          mobileShowConversation ? 'flex' : 'hidden lg:flex'
        }`}
      >
        {!activeThread ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-xs text-neutral-500">
            Select a client conversation on the left to reply privately.
          </div>
        ) : (
          <>
            {/* Thread Header */}
            <div className="px-4 sm:px-5 py-3.5 border-b border-neutral-200 bg-neutral-50/70 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileShowConversation(false)}
                  aria-label="Back to customer inbox"
                  className="lg:hidden w-9 h-9 rounded-lg border border-neutral-200 bg-white inline-flex items-center justify-center text-black shrink-0"
                >
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                </button>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold text-black truncate">
                      {activeThread.customerName}
                    </h3>
                    <span className="text-[10px] font-mono text-neutral-600 bg-white border border-neutral-200 px-2 py-0.5 rounded">
                      ID: {activeThread.threadId}
                    </span>
                  </div>
                  <p className="text-[11px] text-neutral-500 truncate mt-0.5">
                    {activeThread.customerContact ||
                      activeThread.customerPhone ||
                      'Direct Storefront Session'}
                    {activeThread.linkedOrders.length > 0 &&
                      ` · Orders: ${activeThread.linkedOrders
                        .map((o) => `#${o.orderNumber}`)
                        .join(', ')}`}
                  </p>
                </div>
              </div>

              {activeThread.customerPhone && (
                <a
                  href={buildWhatsAppSendHref(
                    activeThread.customerPhone,
                    `Hello ${activeThread.customerName}, this is aBOKI' Shop Concierge following up on your private inquiry.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-300 bg-white text-xs font-semibold text-black hover:border-black transition-colors shrink-0"
                >
                  <span>WhatsApp</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              )}
            </div>

            {/* Thread Messages */}
            <div
              data-testid="admin-active-thread-messages"
              className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3 bg-[#FAFAFA]"
            >
              {activeThread.messages.map((msg) => {
                const isAdmin = msg.sender === 'admin';
                return (
                  <div
                    key={msg.id}
                    className={`flex ${isAdmin ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[85%] sm:max-w-[72%] px-4 py-3 rounded-2xl text-xs sm:text-sm space-y-1 ${
                        isAdmin
                          ? 'bg-black text-white rounded-br-sm'
                          : 'bg-white text-black border border-neutral-200 rounded-bl-sm shadow-xs'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3 text-[10px] opacity-75">
                        <span className="font-semibold">{msg.senderName}</span>
                        <span className="tabular-nums">{msg.createdAt}</span>
                      </div>
                      <p className="leading-relaxed break-words">{msg.text}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Quick Macros + Reply Composer */}
            <div className="border-t border-neutral-200 bg-white p-3 sm:p-4 space-y-2.5 shrink-0">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {QUICK_MACROS.map((macro, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setAdminReply(macro)}
                    className="px-2.5 py-1 rounded-md border border-neutral-200 bg-neutral-50 hover:border-black text-[11px] text-neutral-700 hover:text-black whitespace-nowrap shrink-0 transition-colors"
                  >
                    {macro.slice(0, 48)}…
                  </button>
                ))}
              </div>

              <form
                onSubmit={handleSendReply}
                className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
              >
                <input
                  type="text"
                  data-testid="admin-chat-input"
                  aria-label={`Reply privately to ${activeThread.customerName}`}
                  value={adminReply}
                  onChange={(e) => setAdminReply(e.target.value)}
                  placeholder={`Reply privately to ${activeThread.customerName}...`}
                  className="flex-1 min-w-0 min-h-[42px] px-3.5 rounded-lg bg-white border border-neutral-300 text-sm focus:outline-none focus:border-black"
                />
                <button
                  type="submit"
                  data-testid="admin-chat-send"
                  className="min-h-[42px] px-5 rounded-lg bg-black text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-neutral-800 transition-colors shrink-0"
                >
                  <Send className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Send DM</span>
                </button>
              </form>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
