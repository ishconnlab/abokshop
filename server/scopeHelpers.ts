import {
  filterMessagesForThread,
  filterNotificationsForAudience,
  filterOrdersForAccount,
} from '../src/utils/accountLogic';
import {
  AdminNotification,
  ChatMessage,
  CustomerAccount,
  OrderReceipt,
} from '../src/types/shop';
import { PersistedDatabase } from './persistence';

export function getCustomerScopedOrders(
  db: PersistedDatabase,
  account: CustomerAccount | null,
  extraOrderNumbers: string[] = []
): OrderReceipt[] {
  if (!account) return [];
  return filterOrdersForAccount(db.orders, account, extraOrderNumbers);
}

export function isOrderOwnedByCustomer(
  order: OrderReceipt,
  account: CustomerAccount | null
): boolean {
  if (!account) return false;
  return filterOrdersForAccount([order], account).length > 0;
}

export function getCustomerScopedChats(
  db: PersistedDatabase,
  account: CustomerAccount | null,
  guestThreadId?: string
): ChatMessage[] {
  const threadId = account?.id || guestThreadId || '';
  if (!threadId && !account) return [];
  return filterMessagesForThread(db.chatMessages, threadId, account);
}

export function getAdminScopedNotifications(
  db: PersistedDatabase
): AdminNotification[] {
  return filterNotificationsForAudience(db.notifications, 'admin');
}

export function getCustomerScopedNotifications(
  db: PersistedDatabase,
  account: CustomerAccount | null,
  guestThreadId?: string
): AdminNotification[] {
  const ownedNums = account
    ? filterOrdersForAccount(db.orders, account).map((o) =>
        o.orderNumber.toUpperCase()
      )
    : [];
  const threadId = account?.id || guestThreadId;
  return filterNotificationsForAudience(
    db.notifications,
    'customer',
    account,
    threadId,
    ownedNums
  );
}
