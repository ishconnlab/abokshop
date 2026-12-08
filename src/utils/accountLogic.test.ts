import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_ADMIN_ORDERS,
  INITIAL_CHAT_MESSAGES,
} from '../data/adminSeed';
import { AdminNotification, ChatMessage } from '../types/shop';
import {
  createLocalAccount,
  filterMessagesForThread,
  filterNotificationsForAudience,
  filterOrdersForAccount,
  groupChatThreads,
  splitAccountContact,
  validateAccountRegistration,
} from './accountLogic';

test('validateAccountRegistration enforces 3 minimal fields cleanly', () => {
  const invalid = validateAccountRegistration({
    fullName: 'A',
    contact: '123',
    country: '',
  });
  assert.equal(invalid.isValid, false);
  assert.ok(invalid.errors.fullName);
  assert.ok(invalid.errors.contact);
  assert.ok(invalid.errors.country);

  const validPhone = validateAccountRegistration({
    fullName: 'Patrick Mugisha',
    contact: '+250 788412903',
    country: 'Rwanda',
  });
  assert.equal(validPhone.isValid, true);

  const validEmail = validateAccountRegistration({
    fullName: 'Aline Uwase',
    contact: 'aline.uwase@studio.rw',
    country: 'Rwanda',
    password: 'SecretPassword1',
  }, true);
  assert.equal(validEmail.isValid, true);

  const shortPwd = validateAccountRegistration({
    fullName: 'Aline Uwase',
    contact: 'aline.uwase@studio.rw',
    country: 'Rwanda',
    password: '123',
  }, true);
  assert.equal(shortPwd.isValid, false);
  assert.ok(shortPwd.errors.password);
});

test('splitAccountContact and filterOrdersForAccount match live customer orders', () => {
  const emailParts = splitAccountContact('aline.uwase@studio.rw');
  assert.equal(emailParts.email, 'aline.uwase@studio.rw');
  assert.equal(emailParts.phone, '');

  const patrickAcct = createLocalAccount({
    fullName: 'Patrick Mugisha',
    contact: '+250 788412903',
    country: 'Rwanda',
  });
  const patrickOrders = filterOrdersForAccount(INITIAL_ADMIN_ORDERS, patrickAcct);
  assert.equal(patrickOrders.length, 1);
  assert.equal(patrickOrders[0].orderNumber, 'ABK-2026-8412');
});

test('chat threads isolate per customer and group cleanly for Instagram-style Admin inbox', () => {
  const aliceAcct = createLocalAccount({
    fullName: 'Alice Kayitesi',
    contact: '+250 780111222',
    country: 'Rwanda',
  });
  const bobAcct = createLocalAccount({
    fullName: 'Bob Habimana',
    contact: '+250 780333444',
    country: 'Rwanda',
  });

  const combined: ChatMessage[] = [
    ...INITIAL_CHAT_MESSAGES,
    {
      id: 'msg-alice',
      threadId: aliceAcct.id,
      accountId: aliceAcct.id,
      sender: 'customer',
      senderName: aliceAcct.fullName,
      customerPhone: aliceAcct.phone,
      text: 'Private question from Alice',
      createdAt: '15:01',
    },
    {
      id: 'msg-bob',
      threadId: bobAcct.id,
      accountId: bobAcct.id,
      sender: 'customer',
      senderName: bobAcct.fullName,
      customerPhone: bobAcct.phone,
      text: 'Private question from Bob',
      createdAt: '15:02',
    },
  ];

  const aliceFeed = filterMessagesForThread(combined, aliceAcct.id, aliceAcct);
  assert.equal(aliceFeed.length, 1);
  assert.equal(aliceFeed[0].text, 'Private question from Alice');

  const bobFeed = filterMessagesForThread(combined, bobAcct.id, bobAcct);
  assert.equal(bobFeed.length, 1);
  assert.equal(bobFeed[0].text, 'Private question from Bob');

  const inboxThreads = groupChatThreads(combined, INITIAL_ADMIN_ORDERS);
  assert.equal(inboxThreads.length, 4);
  assert.ok(inboxThreads.some((t) => t.threadId === aliceAcct.id));
  assert.ok(inboxThreads.some((t) => t.threadId === 'thread-aline-uwase'));
});

test('filterNotificationsForAudience isolates customer alerts from admin alerts and other customers', () => {
  const aliceAcct = createLocalAccount({
    fullName: 'Alice Kayitesi',
    contact: '+250 780111222',
    country: 'Rwanda',
  });
  const notifs: AdminNotification[] = [
    {
      id: 'n1',
      audience: 'admin',
      type: 'order',
      title: 'New Order',
      body: 'Order placed',
      createdAt: '12:00',
      read: false,
    },
    {
      id: 'n2',
      audience: 'customer',
      targetAccountId: aliceAcct.id,
      type: 'certificate_assigned',
      title: 'PDF Ready',
      body: 'Your certificate is ready',
      orderNumber: 'ABK-2026-9901',
      createdAt: '12:01',
      read: false,
    },
    {
      id: 'n3',
      audience: 'customer',
      targetAccountId: 'acc-someone-else',
      type: 'chat',
      title: 'Reply',
      body: 'For someone else',
      createdAt: '12:02',
      read: false,
    },
  ];

  const adminList = filterNotificationsForAudience(notifs, 'admin');
  assert.equal(adminList.length, 1);
  assert.equal(adminList[0].id, 'n1');

  const aliceList = filterNotificationsForAudience(notifs, 'customer', aliceAcct);
  assert.equal(aliceList.length, 1);
  assert.equal(aliceList[0].id, 'n2');
});

