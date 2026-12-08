import { PRODUCTS, STORE_CONTACT } from './catalog';
import { ChatMessage, OrderReceipt, StoreSettings } from '../types/shop';
import { createVerificationCode } from '../utils/shopLogic';

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  brandName: STORE_CONTACT.brandName,
  phone: STORE_CONTACT.phone,
  whatsappNumber: '+250794701058',
  websiteUrl:
    typeof window !== 'undefined'
      ? window.location.origin
      : 'https://abokshop.vercel.app',
  promoCode: 'ABOKI10',
  location: STORE_CONTACT.location,
  adminRegistrationEnabled: true,
};

const jaseMorris = PRODUCTS[0]; // RWF 231,000
const loganChad = PRODUCTS[6]; // RWF 375,000
const lizzyLynn = PRODUCTS[8]; // RWF 525,000
const basketCourtside = PRODUCTS[2]; // RWF 276,000

export const INITIAL_ADMIN_ORDERS: OrderReceipt[] = [
  {
    orderNumber: 'ABK-2026-8412',
    verificationCode: createVerificationCode('ABK-2026-8412'),
    createdAt: 'Dec 5, 2026',
    status: 'payment_verified',
    paymentStatus: 'verified',
    verifiedAt: 'Dec 5, 2026 · 14:22',
    verifiedBy: "aBOKI' Admin Desk",
    certificateAssignedAt: 'Dec 5, 2026 · 14:25',
    certificateAssignedBy: "aBOKI' Admin Desk",
    customer: {
      fullName: 'Patrick Mugisha',
      email: 'patrick.m@kigalimail.rw',
      phone: '+250 788412903',
      address: 'KG 14 Ave, Kimihurura Plot 22',
      city: 'Kigali',
      country: 'Rwanda',
      postalCode: '00250',
      paymentMethod: 'momo',
      momoNumber: '+250 788412903',
      cardLastFour: '',
      notes: 'Call upon gate arrival.',
    },
    items: [
      { product: jaseMorris, size: 43, quantity: 1 },
      { product: loganChad, size: 43, quantity: 1 },
    ],
    totals: {
      itemCount: 2,
      subtotal: 606000,
      discount: 0,
      shipping: 0,
      total: 606000,
      freeShippingRemaining: 0,
      promoApplied: false,
    },
  },
  {
    orderNumber: 'ABK-2026-8409',
    verificationCode: createVerificationCode('ABK-2026-8409'),
    createdAt: 'Dec 4, 2026',
    status: 'pending_verification',
    paymentStatus: 'unverified',
    customer: {
      fullName: 'Aline Uwase',
      email: 'aline.uwase@studio.rw',
      phone: '+250 791204556',
      address: 'KN 3 Rd, Nyarugenge Residence 9',
      city: 'Kigali',
      country: 'Rwanda',
      postalCode: '00250',
      paymentMethod: 'momo',
      momoNumber: '+250 791204556',
      cardLastFour: '',
      notes: 'Gift box preferred.',
    },
    items: [{ product: lizzyLynn, size: 39, quantity: 1 }],
    totals: {
      itemCount: 1,
      subtotal: 525000,
      discount: 52500,
      shipping: 0,
      total: 472500,
      freeShippingRemaining: 0,
      promoApplied: true,
    },
  },
  {
    orderNumber: 'ABK-2026-8395',
    verificationCode: createVerificationCode('ABK-2026-8395'),
    createdAt: 'Dec 2, 2026',
    status: 'dispatched',
    paymentStatus: 'verified',
    verifiedAt: 'Dec 2, 2026 · 10:08',
    verifiedBy: "aBOKI' Admin Desk",
    certificateAssignedAt: 'Dec 2, 2026 · 10:10',
    certificateAssignedBy: "aBOKI' Admin Desk",
    whatsappSentAt: 'Dec 2, 2026 · 10:15',
    customer: {
      fullName: 'Daniel Okafor',
      email: 'd.okafor@atelier.co',
      phone: '+250 783990112',
      address: 'KG 622 St, Rugando Villa 4',
      city: 'Kigali',
      country: 'Rwanda',
      postalCode: '00250',
      paymentMethod: 'momo',
      momoNumber: '+250 783990112',
      cardLastFour: '',
      notes: '',
    },
    items: [{ product: basketCourtside, size: 42, quantity: 1 }],
    totals: {
      itemCount: 1,
      subtotal: 276000,
      discount: 0,
      shipping: 15000,
      total: 291000,
      freeShippingRemaining: 99000,
      promoApplied: false,
    },
  },
];

export const INITIAL_CHAT_MESSAGES: ChatMessage[] = [
  {
    id: 'msg-aline-1',
    threadId: 'thread-aline-uwase',
    sender: 'customer',
    senderName: 'Aline Uwase',
    customerPhone: '+250 791204556',
    customerContact: 'aline.uwase@studio.rw',
    text: 'Hi, please check MoMo payment verification for order #ABK-2026-8409 (Lizzy Lynn EU 39).',
    createdAt: '11:42',
  },
  {
    id: 'msg-patrick-1',
    threadId: 'thread-patrick-mugisha',
    sender: 'customer',
    senderName: 'Patrick Mugisha',
    customerPhone: '+250 788412903',
    customerContact: '+250 788412903',
    text: 'Thank you, received the verification code for #ABK-2026-8412!',
    createdAt: '14:26',
  },
  {
    id: 'msg-patrick-2',
    threadId: 'thread-patrick-mugisha',
    sender: 'admin',
    senderName: "aBOKI' Concierge",
    text: 'Your signed QR PDF certificate is assigned to your dashboard and your Kigali courier is scheduled.',
    createdAt: '14:28',
  },
];
