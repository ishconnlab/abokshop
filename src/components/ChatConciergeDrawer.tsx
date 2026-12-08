import { ArrowUpRight, MessageCircle, Phone, Send, Wifi, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { BRAND_LOGO } from '../data/catalog';
import {
  ChatMessage,
  CustomerAccount,
  StoreSettings,
} from '../types/shop';
import { SocketConnectionStatus } from '../utils/realtimeClient';
import { buildWhatsAppSendHref } from '../utils/shopLogic';

interface ChatConciergeDrawerProps {
  isOpen: boolean;
  threadId: string;
  account: CustomerAccount | null;
  messages: ChatMessage[];
  storeSettings: StoreSettings;
  socketStatus: SocketConnectionStatus;
  onClose: () => void;
  onSendMessage: (message: Omit<ChatMessage, 'id' | 'createdAt'>) => void;
  onGoSizeGuide: () => void;
}

export function ChatConciergeDrawer({
  isOpen,
  threadId,
  account,
  messages,
  storeSettings,
  socketStatus,
  onClose,
  onSendMessage,
  onGoSizeGuide,
}: ChatConciergeDrawerProps) {
  const [senderName, setSenderName] = useState(
    () => account?.fullName || 'Guest Client'
  );
  const [customerPhone, setCustomerPhone] = useState(
    () => account?.phone || account?.contact || ''
  );
  const [draft, setDraft] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (account) {
      setSenderName(account.fullName);
      setCustomerPhone(account.phone || account.contact);
    }
  }, [account]);

  useEffect(() => {
    if (isOpen) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isOpen, messages.length]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const submitText = (textToSend: string) => {
    const clean = textToSend.trim();
    if (!clean) return;

    onSendMessage({
      threadId,
      sender: 'customer',
      senderName: senderName.trim() || account?.fullName || 'Guest Client',
      customerPhone: customerPhone.trim() || account?.phone || undefined,
      customerContact: customerPhone.trim() || account?.contact || undefined,
      accountId: account?.id,
      text: clean,
    });

    setDraft('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitText(draft);
  };

  const whatsappDirectUrl = buildWhatsAppSendHref(
    storeSettings.whatsappNumber || storeSettings.phone,
    `Hello ${storeSettings.brandName}, I need assistance with monochrome footwear sizing / my order.`
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[80] flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Client Concierge Chat"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-black/55 backdrop-blur-[1px]"
            onClick={onClose}
            aria-hidden="true"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'tween', duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full max-w-md bg-white text-black h-full flex flex-col border-l border-neutral-200 shadow-2xl"
          >
            {/* Header */}
            <div className="px-5 h-16 bg-black text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={BRAND_LOGO}
                  alt="aBOKI' Shop"
                  className="h-9 w-9 object-contain border border-neutral-700 shrink-0"
                />
                <div className="min-w-0">
                  <h2 className="text-sm font-bold uppercase tracking-[0.16em] truncate">
                    Client Concierge
                  </h2>
                  <p className="text-[11px] text-neutral-300 tabular-nums flex items-center gap-1.5 truncate">
                    <Wifi
                      className={`w-3 h-3 shrink-0 ${
                        socketStatus === 'connected'
                          ? 'text-emerald-400'
                          : 'text-amber-400'
                      }`}
                      aria-hidden="true"
                    />
                    <span>
                      {socketStatus === 'connected'
                        ? `Live Desk · ${storeSettings.phone}`
                        : `Reconnecting · ${storeSettings.phone}`}
                    </span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close concierge chat"
                className="w-10 h-10 inline-flex items-center justify-center text-white hover:bg-neutral-800 transition-colors shrink-0"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {/* Direct Shortcuts Strip */}
            <div className="px-5 py-3 bg-[#F5F5F5] border-b border-neutral-200 flex flex-wrap items-center gap-2 shrink-0">
              <a
                href={whatsappDirectUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-black text-white px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider hover:bg-neutral-800 transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>WhatsApp Desk</span>
                <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
              </a>
              <a
                href={`tel:${storeSettings.phone.replace(/\s+/g, '')}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-white border border-neutral-300 text-black px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider hover:border-black transition-colors tabular-nums"
              >
                <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Call</span>
              </a>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onGoSizeGuide();
                }}
                className="inline-flex items-center rounded-full bg-white border border-neutral-300 text-black px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider hover:border-black transition-colors"
              >
                EU 36–46 Guide
              </button>
            </div>

            {/* Optional Client Name & Phone row */}
            <div className="px-5 py-2.5 border-b border-neutral-200 grid grid-cols-2 gap-2 bg-white shrink-0">
              <div>
                <label htmlFor="chat-client-name" className="sr-only">
                  Your name
                </label>
                <input
                  id="chat-client-name"
                  type="text"
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="Your name"
                  className="w-full h-9 px-2.5 bg-[#F5F5F5] border border-neutral-200 text-xs text-black focus:outline-none focus:border-black"
                />
              </div>
              <div>
                <label htmlFor="chat-client-phone" className="sr-only">
                  WhatsApp number
                </label>
                <input
                  id="chat-client-phone"
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="WhatsApp (+250...)"
                  className="w-full h-9 px-2.5 bg-[#F5F5F5] border border-neutral-200 text-xs text-black focus:outline-none focus:border-black"
                />
              </div>
            </div>

            {/* Conversation Feed */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3 bg-white">
              {messages.length === 0 && (
                <div className="border border-neutral-200 bg-[#F5F5F5] p-4 space-y-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-black">
                    Private Client Thread
                  </p>
                  <p className="text-xs text-neutral-600 leading-relaxed">
                    Start a private direct conversation with aBOKI&apos; Concierge. Only you and our Kigali desk see messages in this thread.
                  </p>
                </div>
              )}
              {messages.map((msg) => {
                const isClient = msg.sender === 'customer';
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isClient ? 'items-end' : 'items-start'}`}
                  >
                    <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 mb-1">
                      {msg.senderName} · {msg.createdAt}
                    </span>
                    <div
                      className={`max-w-[85%] px-4 py-3 text-sm leading-relaxed border ${
                        isClient
                          ? 'bg-black text-white border-black'
                          : 'bg-[#F5F5F5] text-black border-neutral-200'
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                );
              })}
              <div ref={endRef} />
            </div>

            {/* Quick Prompt Chips */}
            <div className="px-5 py-2 border-t border-neutral-100 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0 bg-white">
              {[
                'Check order ABK-2026-8412',
                'EU 43 fit advice',
                'MoMo & shipping rates',
              ].map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => submitText(prompt)}
                  className="px-3 py-1.5 rounded-full bg-[#F5F5F5] border border-neutral-300 text-[11px] font-semibold text-black hover:bg-black hover:text-white hover:border-black transition-colors whitespace-nowrap shrink-0"
                >
                  {prompt}
                </button>
              ))}
            </div>

            {/* Input Form */}
            <form
              onSubmit={handleSubmit}
              className="p-4 border-t border-neutral-200 bg-white flex items-center gap-2 shrink-0"
            >
              <label htmlFor="chat-message-input" className="sr-only">
                Type a message to aBOKI Concierge
              </label>
              <input
                id="chat-message-input"
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Ask about EU sizes or paste Order #ABK-..."
                className="flex-1 min-h-[44px] px-3.5 border border-neutral-300 text-sm text-black placeholder:text-neutral-500 focus:outline-none focus:border-black"
              />
              <button
                type="submit"
                aria-label="Send chat message"
                className="min-h-[44px] px-4 rounded-full bg-black text-white inline-flex items-center justify-center hover:bg-neutral-800 transition-colors shrink-0"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
              </button>
            </form>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
