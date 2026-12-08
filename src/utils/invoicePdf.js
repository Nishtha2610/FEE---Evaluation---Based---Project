import { jsPDF } from 'jspdf';

/**
 * Generates and downloads a royal-themed itemized Tax Invoice PDF in the browser.
 * @param {Object} invoiceData
 */
export function downloadOrderInvoicePdf({
  invoiceId,
  tableNumber,
  guestName,
  guestPhone,
  items = [],
  subtotal = 0,
  gstTax = 0,
  serviceCharge = 10,
  couponCode = '',
  discountAmount = 0,
  grandTotal = 0,
  splitCount = 1,
  paymentMethod = 'Pending / Counter',
  placedAt,
  deliveredAt,
  paidAt
}) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 48;

  // Royal Dark Header Band
  doc.setFillColor(24, 15, 8);
  doc.rect(0, 0, pageWidth, 108, 'F');

  // Gold accent bar
  doc.setFillColor(245, 158, 11);
  doc.rect(0, 104, pageWidth, 4, 'F');

  doc.setTextColor(251, 191, 36);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text("QUEEN'S KITCHEN", 40, 44);

  doc.setTextColor(254, 243, 199);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('Royal Hospitality & Digital Table Dining • Chitkara University Campus', 40, 64);
  doc.text('GSTIN: 03AABCU9603R1ZM  |  SAC: 996331', 40, 80);

  doc.setTextColor(251, 191, 36);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('TAX INVOICE', pageWidth - 40, 44, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(255, 255, 255);
  doc.text(`Invoice #: ${invoiceId || 'QK-' + Date.now().toString().slice(-6)}`, pageWidth - 40, 64, { align: 'right' });
  doc.text(`Table #: ${tableNumber || 1}`, pageWidth - 40, 80, { align: 'right' });

  y = 134;

  // Guest & Timestamps Metadata Box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(40, y, pageWidth - 80, 74, 6, 6, 'FD');

  doc.setTextColor(30, 41, 59);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(`Guest: ${guestName || 'Valued Guest'}`, 54, y + 20);
  doc.text(`Contact: ${guestPhone || 'N/A'}`, 54, y + 38);
  doc.text(`Payment Mode: ${paymentMethod}`, 54, y + 56);

  const fmtTime = (ts) => {
    if (!ts) return 'Recorded at counter';
    try {
      return new Date(ts).toLocaleString('en-IN', {
        day: '2-digit', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit', second: '2-digit'
      });
    } catch {
      return String(ts);
    }
  };

  doc.setFont('helvetica', 'normal');
  doc.text(`Order Placed: ${fmtTime(placedAt)}`, pageWidth - 54, y + 20, { align: 'right' });
  doc.text(`Order Delivered: ${fmtTime(deliveredAt)}`, pageWidth - 54, y + 38, { align: 'right' });
  doc.text(`Billed / Paid: ${fmtTime(paidAt || Date.now())}`, pageWidth - 54, y + 56, { align: 'right' });

  y += 98;

  // Items Table Header
  doc.setFillColor(30, 41, 59);
  doc.rect(40, y, pageWidth - 80, 26, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('#', 50, y + 17);
  doc.text('Dish Name', 75, y + 17);
  doc.text('Qty', 345, y + 17, { align: 'right' });
  doc.text('Rate', 425, y + 17, { align: 'right' });
  doc.text('Amount', pageWidth - 50, y + 17, { align: 'right' });

  y += 26;

  // Items Rows
  doc.setFont('helvetica', 'normal');
  const safeItems = Array.isArray(items) ? items : [];
  safeItems.forEach((item, idx) => {
    if (y > 720) {
      doc.addPage();
      y = 48;
    }
    const qty = Number(item.quantity || 1);
    const price = Number(item.price || 0);
    const lineTotal = qty * price;

    if (idx % 2 === 0) {
      doc.setFillColor(249, 250, 251);
      doc.rect(40, y, pageWidth - 80, 24, 'F');
    }
    doc.setTextColor(30, 41, 59);
    doc.text(String(idx + 1), 50, y + 16);
    doc.text(String(item.name || 'Dish').slice(0, 42), 75, y + 16);
    doc.text(String(qty), 345, y + 16, { align: 'right' });
    doc.text(`INR ${price.toFixed(2)}`, 425, y + 16, { align: 'right' });
    doc.text(`INR ${lineTotal.toFixed(2)}`, pageWidth - 50, y + 16, { align: 'right' });
    y += 24;
  });

  y += 14;
  doc.setDrawColor(203, 213, 225);
  doc.line(40, y, pageWidth - 40, y);
  y += 22;

  // Totals Summary (right aligned)
  const labelX = pageWidth - 220;
  const valX = pageWidth - 50;

  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  doc.text('Subtotal:', labelX, y);
  doc.text(`INR ${Number(subtotal).toFixed(2)}`, valX, y, { align: 'right' });
  y += 18;

  doc.text('GST (5%):', labelX, y);
  doc.text(`INR ${Number(gstTax).toFixed(2)}`, valX, y, { align: 'right' });
  y += 18;

  doc.text('Service Charge:', labelX, y);
  doc.text(`INR ${Number(serviceCharge).toFixed(2)}`, valX, y, { align: 'right' });
  y += 18;

  if (discountAmount > 0) {
    doc.setTextColor(22, 163, 74);
    doc.text(`Offer (${couponCode || 'PROMO'}):`, labelX, y);
    doc.text(`-INR ${Number(discountAmount).toFixed(2)}`, valX, y, { align: 'right' });
    y += 18;
    doc.setTextColor(71, 85, 105);
  }
  y -= 6;

  doc.setDrawColor(245, 158, 11);
  doc.setLineWidth(1.2);
  doc.line(labelX, y, valX, y);
  y += 20;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  doc.text('Grand Total:', labelX, y);
  doc.text(`INR ${Number(grandTotal).toFixed(2)}`, valX, y, { align: 'right' });

  if (splitCount > 1) {
    y += 18;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(180, 83, 9);
    doc.text(`Split (${splitCount} Guests):`, labelX, y);
    doc.text(`INR ${(Number(grandTotal) / splitCount).toFixed(2)} / person`, valX, y, { align: 'right' });
  }

  // Footer
  y += 44;
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(9.5);
  doc.setTextColor(100, 116, 139);
  doc.text("Thank you for dining at Queen's Kitchen! More than just food... a royal treat.", pageWidth / 2, y, { align: 'center' });

  const fileName = `Queens_Kitchen_Invoice_${invoiceId || Date.now()}.pdf`;
  doc.save(fileName);
  return fileName;
}
