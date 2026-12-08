import {
  AdminNotification,
  ChatMessage,
  CustomerAccount,
  NotificationAudience,
  OrderReceipt,
} from '../types/shop';

export interface AccountRegistrationInput {
  fullName: string;
  contact: string;
  country: string;
  password?: string;
}

export interface ChatThreadSummary {
  threadId: string;
  customerName: string;
  customerPhone?: string;
  customerContact?: string;
  accountId?: string;
  lastMessage: ChatMessage;
  messageCount: number;
  customerMessageCount: number;
  awaitingAdminReply: boolean;
  linkedOrders: OrderReceipt[];
  messages: ChatMessage[];
}

export function splitAccountContact(contact: string): {
  email: string;
  phone: string;
} {
  const clean = contact.trim();
  if (clean.includes('@')) {
    return { email: clean, phone: '' };
  }
  return { email: '', phone: clean };
}

export function validateAccountRegistration(
  input: AccountRegistrationInput,
  requirePassword = false
): {
  isValid: boolean;
  errors: Record<string, string>;
} {
  const errors: Record<string, string> = {};
  const name = input.fullName.trim();
  const contact = input.contact.trim();
  const country = input.country.trim();
  const password = input.password ?? '';

  if (name.length < 2) {
    errors.fullName = 'Please enter your name.';
  }

  if (contact.includes('@')) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(contact)) {
      errors.contact = 'Enter a valid email address or phone number.';
    }
  } else {
    const digits = contact.replace(/[^\d+]/g, '');
    if (digits.length < 8) {
      errors.contact = 'Enter a valid email address or phone number (8+ digits).';
    }
  }

  if (country.length < 2) {
    errors.country = 'Please enter or choose your country.';
  }

  if (requirePassword || input.password !== undefined) {
    if (password.length < 6) {
      errors.password = 'Password must be at least 6 characters.';
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateAccountLogin(input: {
  contact: string;
  password: string;
}): {
  isValid: boolean;
  errors: Record<string, string>;
} {
  const errors: Record<string, string> = {};
  if (input.contact.trim().length < 3) {
    errors.contact = 'Enter your registered email or phone number.';
  }
  if (!input.password) {
    errors.password = 'Enter your account password.';
  }
  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function createLocalAccount(
  input: AccountRegistrationInput
): CustomerAccount {
  const { email, phone } = splitAccountContact(input.contact);
  return {
    id: `acc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    fullName: input.fullName.trim(),
    contact: input.contact.trim(),
    email,
    phone,
    country: input.country.trim() || 'Rwanda',
    createdAt: new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }),
  };
}

export function normalizeDigits(raw: string): string {
  return raw.replace(/\D/g, '');
}

export function filterOrdersForAccount(
  orders: OrderReceipt[],
  account: CustomerAccount | null,
  extraOrderNumbers: string[] = []
): OrderReceipt[] {
  if (!account) return [];
  const acctEmail = account.email.trim().toLowerCase();
  const acctDigits = normalizeDigits(account.phone || account.contact);

  return orders.filter((o) => {
    if (o.accountId && o.accountId === account.id) return true;
    if (extraOrderNumbers.includes(o.orderNumber.toUpperCase())) return true;
    if (acctEmail && o.customer.email.trim().toLowerCase() === acctEmail) {
      return true;
    }
    const orderDigits = normalizeDigits(o.customer.phone || '');
    if (acctDigits.length >= 8 && orderDigits.endsWith(acctDigits.slice(-8))) {
      return true;
    }
    return false;
  });
}

export function resolveCustomerThreadId(
  account: CustomerAccount | null,
  guestThreadId: string
): string {
  return account?.id || guestThreadId;
}

export function filterMessagesForThread(
  messages: ChatMessage[],
  threadId: string,
  account?: CustomerAccount | null
): ChatMessage[] {
  return messages.filter((msg) => {
    if (msg.threadId === threadId) return true;
    if (account && msg.accountId && msg.accountId === account.id) return true;
    return false;
  });
}

export function groupChatThreads(
  messages: ChatMessage[],
  orders: OrderReceipt[] = []
): ChatThreadSummary[] {
  const map = new Map<string, ChatMessage[]>();

  for (const msg of messages) {
    const tid = msg.threadId || msg.accountId || 'thread-general';
    const existing = map.get(tid);
    if (existing) {
      existing.push(msg);
    } else {
      map.set(tid, [msg]);
    }
  }

  const summaries: ChatThreadSummary[] = [];

  for (const [threadId, threadMsgs] of map.entries()) {
    const customerMsgs = threadMsgs.filter((m) => m.sender === 'customer');
    const latestCust = customerMsgs[customerMsgs.length - 1];
    const lastMessage = threadMsgs[threadMsgs.length - 1];
    const customerName =
      latestCust?.senderName ||
      threadMsgs.find((m) => m.sender === 'customer')?.senderName ||
      'Client Inquiry';
    const customerPhone = latestCust?.customerPhone;
    const customerContact = latestCust?.customerContact || customerPhone;
    const accountId = latestCust?.accountId;

    const cleanPhoneDigits = normalizeDigits(customerPhone || '');
    const cleanContactLower = (customerContact || '').trim().toLowerCase();

    const linkedOrders = orders.filter((o) => {
      if (accountId && o.accountId === accountId) return true;
      if (cleanContactLower && o.customer.email.toLowerCase() === cleanContactLower) {
        return true;
      }
      const orderDigits = normalizeDigits(o.customer.phone || '');
      if (
        cleanPhoneDigits.length >= 8 &&
        orderDigits.endsWith(cleanPhoneDigits.slice(-8))
      ) {
        return true;
      }
      return false;
    });

    summaries.push({
      threadId,
      customerName,
      customerPhone,
      customerContact,
      accountId,
      lastMessage,
      messageCount: threadMsgs.length,
      customerMessageCount: customerMsgs.length,
      awaitingAdminReply: lastMessage.sender === 'customer',
      linkedOrders,
      messages: threadMsgs,
    });
  }

  return summaries.sort((a, b) => {
    if (a.awaitingAdminReply !== b.awaitingAdminReply) {
      return a.awaitingAdminReply ? -1 : 1;
    }
    return b.messages.length - a.messages.length;
  });
}

export function filterNotificationsForAudience(
  notifications: AdminNotification[],
  audience: NotificationAudience,
  account?: CustomerAccount | null,
  guestThreadId?: string,
  extraOrderNumbers: string[] = []
): AdminNotification[] {
  if (audience === 'admin') {
    return notifications.filter(
      (n) => !n.audience || n.audience === 'admin'
    );
  }

  const acctDigits = normalizeDigits(account?.phone || account?.contact || '');
  const acctEmail = account?.email?.trim().toLowerCase() || '';

  return notifications.filter((n) => {
    if (n.audience !== 'customer') return false;
    if (account && n.targetAccountId && n.targetAccountId === account.id) {
      return true;
    }
    if (guestThreadId && n.targetThreadId && n.targetThreadId === guestThreadId) {
      return true;
    }
    if (account && n.targetThreadId && n.targetThreadId === account.id) {
      return true;
    }
    if (
      n.orderNumber &&
      extraOrderNumbers.includes(n.orderNumber.toUpperCase())
    ) {
      return true;
    }
    if (n.targetContact) {
      const targetLower = n.targetContact.trim().toLowerCase();
      if (acctEmail && targetLower === acctEmail) return true;
      const targetDigits = normalizeDigits(n.targetContact);
      if (acctDigits.length >= 8 && targetDigits.endsWith(acctDigits.slice(-8))) {
        return true;
      }
    }
    return false;
  });
}

