import type { jsPDF } from 'jspdf';
import { BRAND_LOGO, STORE_CONTACT } from '../data/catalog';
import { OrderReceipt, StoreSettings } from '../types/shop';
import { buildVerificationUrl, formatCurrency } from './shopLogic';

async function loadImageAsDataUrl(src: string): Promise<string | null> {
  try {
    const response = await fetch(src);
    if (!response.ok) return null;
    const blob = await response.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export interface GeneratedVerificationBundle {
  doc: jsPDF;
  fileName: string;
  qrDataUrl: string;
  verificationUrl: string;
}

export async function generateVerificationQrDataUrl(
  order: OrderReceipt,
  settings: StoreSettings
): Promise<{ qrDataUrl: string; verificationUrl: string }> {
  const { default: QRCode } = await import('qrcode');
  const verificationUrl = buildVerificationUrl(
    order.verificationCode,
    settings.websiteUrl
  );
  const qrDataUrl = await QRCode.toDataURL(verificationUrl, {
    width: 320,
    margin: 1,
    color: {
      dark: '#000000',
      light: '#FFFFFF',
    },
    errorCorrectionLevel: 'M',
  });
  return { qrDataUrl, verificationUrl };
}

export async function buildPaymentVerificationPdf(
  order: OrderReceipt,
  settings: StoreSettings
): Promise<GeneratedVerificationBundle> {
  const { jsPDF: JsPDF } = await import('jspdf');
  const doc = new JsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;

  const { qrDataUrl, verificationUrl } = await generateVerificationQrDataUrl(
    order,
    settings
  );
  const logoDataUrl = await loadImageAsDataUrl(BRAND_LOGO);

  // Clean White Page Canvas
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, pageWidth, pageHeight, 'F');

  // Top Black Architectural Header Banner
  doc.setFillColor(0, 0, 0);
  doc.rect(0, 0, pageWidth, 42, 'F');

  if (logoDataUrl) {
    doc.addImage(logoDataUrl, 'PNG', margin, 8, 26, 26);
  }

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text("aBOKI' SHOP", logoDataUrl ? margin + 32 : margin, 17);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(
    'OFFICIAL PAYMENT VERIFICATION CERTIFICATE',
    logoDataUrl ? margin + 32 : margin,
    24
  );
  doc.setFontSize(8);
  doc.setTextColor(200, 200, 200);
  doc.text(
    `${settings.websiteUrl.replace(/^https?:\/\//, '')}  |  TEL: ${settings.phone}  |  IG: ${STORE_CONTACT.instagramHandle}`,
    logoDataUrl ? margin + 32 : margin,
    30.5
  );

  // Top-right Unique Verification Code Box inside header
  doc.setDrawColor(255, 255, 255);
  doc.setLineWidth(0.35);
  doc.rect(pageWidth - margin - 58, 9, 58, 24);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(210, 210, 210);
  doc.text('VERIFICATION CODE', pageWidth - margin - 54, 15);
  doc.setFontSize(10.5);
  doc.setTextColor(255, 255, 255);
  doc.text(order.verificationCode, pageWidth - margin - 54, 22);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text(`ORDER #${order.orderNumber}`, pageWidth - margin - 54, 28.5);

  // Status Stamp Banner
  let y = 52;
  const isVerified = order.paymentStatus === 'verified';
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.5);
  doc.setFillColor(245, 245, 245);
  doc.rect(margin, y, contentWidth, 16, 'FD');

  doc.setFillColor(0, 0, 0);
  doc.rect(margin + 3, y + 3, 46, 10, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text(
    isVerified ? 'PAYMENT VERIFIED' : 'AWAITING VERIFICATION',
    margin + 6.5,
    y + 9.5
  );

  doc.setTextColor(0, 0, 0);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(
    `Issued: ${order.createdAt}   |   Verified: ${order.verifiedAt || 'Pending Admin Sign-off'}   |   Signed: ${order.verifiedBy || "aBOKI' Admin Desk"}`,
    margin + 54,
    y + 9.5
  );

  // Customer & Billing Two-Column Grid
  y += 24;
  const colWidth = (contentWidth - 8) / 2;

  doc.setDrawColor(220, 220, 220);
  doc.setLineWidth(0.3);
  doc.rect(margin, y, colWidth, 42);
  doc.rect(margin + colWidth + 8, y, colWidth, 42);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(100, 100, 100);
  doc.text('CUSTOMER & DELIVERY DETAILS', margin + 4, y + 7);
  doc.text('PAYMENT & WEBSITE CONTACT', margin + colWidth + 12, y + 7);

  doc.setTextColor(0, 0, 0);
  doc.setFontSize(9.5);
  doc.text(order.customer.fullName, margin + 4, y + 14);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`Phone / WhatsApp: ${order.customer.phone}`, margin + 4, y + 20.5);
  doc.text(`Email: ${order.customer.email}`, margin + 4, y + 26);
  doc.text(
    `${order.customer.address}, ${order.customer.city}, ${order.customer.country}`.slice(
      0,
      54
    ),
    margin + 4,
    y + 31.5
  );
  if (order.customer.notes) {
    doc.setTextColor(90, 90, 90);
    doc.text(`Note: ${order.customer.notes.slice(0, 46)}`, margin + 4, y + 37);
  }

  const paymentLabel =
    order.customer.paymentMethod === 'momo'
      ? `Mobile Money (${order.customer.momoNumber || order.customer.phone})`
      : order.customer.paymentMethod === 'card'
        ? `Card ending in •••• ${order.customer.cardLastFour || 'XXXX'}`
        : 'Cash on Delivery (Verified Dispatch)';

  doc.setTextColor(0, 0, 0);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(paymentLabel.slice(0, 42), margin + colWidth + 12, y + 14);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`Storefront: ${settings.websiteUrl}`, margin + colWidth + 12, y + 20.5);
  doc.text(`Concierge Line: ${settings.phone}`, margin + colWidth + 12, y + 26);
  doc.text(
    `Socials: IG ${STORE_CONTACT.instagramHandle} | FB ${STORE_CONTACT.facebookName} | TT ${STORE_CONTACT.tiktokHandle}`,
    margin + colWidth + 12,
    y + 31.5
  );
  doc.text(`Atelier: ${settings.location}`, margin + colWidth + 12, y + 37);

  // Itemized Product Table Header
  y += 50;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(0, 0, 0);
  doc.text('ITEMIZED FOOTWEAR SPECIFICATION', margin, y);

  y += 4;
  doc.setFillColor(0, 0, 0);
  doc.rect(margin, y, contentWidth, 8, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(7.5);
  doc.text('SKU', margin + 3, y + 5.3);
  doc.text('MODEL & COLORWAY', margin + 27, y + 5.3);
  doc.text('EU SIZE', margin + 114, y + 5.3);
  doc.text('QTY', margin + 135, y + 5.3);
  doc.text('UNIT', margin + 150, y + 5.3);
  doc.text('LINE TOTAL', pageWidth - margin - 3, y + 5.3, { align: 'right' });

  y += 8;
  doc.setTextColor(0, 0, 0);
  order.items.forEach((item, idx) => {
    const rowHeight = 12;
    if (idx % 2 === 1) {
      doc.setFillColor(248, 248, 248);
      doc.rect(margin, y, contentWidth, rowHeight, 'F');
    }
    doc.setDrawColor(230, 230, 230);
    doc.line(margin, y + rowHeight, pageWidth - margin, y + rowHeight);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text(item.product.sku, margin + 3, y + 5.2);

    doc.text(item.product.name.slice(0, 38), margin + 27, y + 5.2);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(95, 95, 95);
    doc.text(item.product.colorway.slice(0, 44), margin + 27, y + 9.5);

    doc.setTextColor(0, 0, 0);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text(`EU ${item.size}`, margin + 114, y + 6.5);
    doc.text(String(item.quantity), margin + 137, y + 6.5);
    doc.setFont('helvetica', 'normal');
    doc.text(formatCurrency(item.product.price), margin + 150, y + 6.5);
    doc.setFont('helvetica', 'bold');
    doc.text(
      formatCurrency(item.product.price * item.quantity),
      pageWidth - margin - 3,
      y + 6.5,
      { align: 'right' }
    );

    y += rowHeight;
  });

  // Totals Summary Right-Aligned Block
  y += 8;
  const summaryWidth = 76;
  const summaryX = pageWidth - margin - summaryWidth;
  doc.setDrawColor(200, 200, 200);
  doc.rect(summaryX, y, summaryWidth, 34);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(80, 80, 80);
  doc.text('Subtotal', summaryX + 4, y + 7);
  doc.setTextColor(0, 0, 0);
  doc.text(formatCurrency(order.totals.subtotal), pageWidth - margin - 4, y + 7, {
    align: 'right',
  });

  doc.setTextColor(80, 80, 80);
  doc.text(
    order.totals.promoApplied ? `Privilege (${settings.promoCode})` : 'Discount',
    summaryX + 4,
    y + 13.5
  );
  doc.setTextColor(0, 0, 0);
  doc.text(
    order.totals.discount > 0 ? `-${formatCurrency(order.totals.discount)}` : 'RWF 0',
    pageWidth - margin - 4,
    y + 13.5,
    { align: 'right' }
  );

  doc.setTextColor(80, 80, 80);
  doc.text('Express Shipping', summaryX + 4, y + 20);
  doc.setTextColor(0, 0, 0);
  doc.text(
    order.totals.shipping === 0
      ? 'Complimentary'
      : formatCurrency(order.totals.shipping),
    pageWidth - margin - 4,
    y + 20,
    { align: 'right' }
  );

  doc.setFillColor(0, 0, 0);
  doc.rect(summaryX, y + 24, summaryWidth, 10, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('TOTAL VERIFIED', summaryX + 4, y + 30.5);
  doc.text(formatCurrency(order.totals.total), pageWidth - margin - 4, y + 30.5, {
    align: 'right',
  });

  // Left side QR Code & Authenticity Seal aligned alongside summary / bottom footer
  const qrY = Math.max(y, 198);
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.6);
  doc.rect(margin, qrY, contentWidth, 48);

  doc.addImage(qrDataUrl, 'PNG', margin + 5, qrY + 5, 38, 38);

  doc.setTextColor(0, 0, 0);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('SCAN QR CODE TO VERIFY PAYMENT AUTHENTICITY', margin + 48, qrY + 11);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(70, 70, 70);
  doc.text(
    `Unique Verification ID: ${order.verificationCode}`,
    margin + 48,
    qrY + 18
  );
  doc.text(`Verification URL: ${verificationUrl.slice(0, 68)}`, margin + 48, qrY + 24);
  doc.text(
    `WhatsApp Support: ${settings.phone}   |   Instagram: ${STORE_CONTACT.instagramHandle}`,
    margin + 48,
    qrY + 30
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(0, 0, 0);
  doc.text(
    `Authorized Seal: ${settings.brandName.toUpperCase()} ADMINISTRATION`,
    margin + 48,
    qrY + 39
  );

  // Footer
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(120, 120, 120);
  doc.text(
    `Thank you for shopping with ${settings.brandName}. Present this digital PDF verification upon delivery inspection or fit exchange.`,
    pageWidth / 2,
    pageHeight - 10,
    { align: 'center' }
  );

  return {
    doc,
    fileName: `aBOKI-Payment-Verification-${order.orderNumber}.pdf`,
    qrDataUrl,
    verificationUrl,
  };
}

export async function downloadPaymentVerificationPdf(
  order: OrderReceipt,
  settings: StoreSettings
): Promise<GeneratedVerificationBundle> {
  const bundle = await buildPaymentVerificationPdf(order, settings);
  bundle.doc.save(bundle.fileName);
  return bundle;
}
