import prisma from '@/lib/db';
import { BRAND } from '@/lib/brand';

const METHOD_LABEL: Record<string, string> = {
  RAZORPAY: 'Razorpay (card, UPI, netbanking)',
  PAYPAL: 'PayPal',
  UPI: 'UPI',
  USDT: 'USDT',
  FREE: 'Free download',
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const usd = (n: number) => (n === 0 ? 'Free' : `$${n.toFixed(2)}`);

function charged(amount: number | null, currency: string | null): string | null {
  if (amount === null || !currency || currency === 'USD') return null;
  try {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}

/**
 * Sends the buyer an order confirmation with a link to their downloads page.
 * Uses the Resend API (RESEND_API_KEY). Without a key it does nothing, so the
 * shop keeps working before email is set up. Never throws.
 */
export async function sendOrderConfirmation(orderId: string): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return;

  try {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        user: { select: { fullName: true, email: true } },
        orderItems: { include: { product: { select: { title: true, slug: true } } } },
      },
    });
    if (!order?.user?.email) return;

    const site = BRAND.siteUrl.replace(/\/$/, '');
    const downloadsUrl = `${site}/dashboard`;
    const firstName = (order.user.fullName || '').trim().split(/\s+/)[0] || 'there';
    const date = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'Asia/Kolkata' }).format(order.createdAt);
    const method = METHOD_LABEL[order.paymentMethod] ?? order.paymentMethod;
    const chargedText = charged(order.paidAmount, order.paidCurrency);
    const isFree = order.netAmount === 0;

    const rows = order.orderItems
      .map(
        (item) => `<tr>
  <td style="padding:10px 0;border-bottom:1px solid #eeeeee;font-size:15px;color:#111111;">
    <a href="${site}/product/${encodeURIComponent(item.product.slug)}" style="color:#111111;text-decoration:none;">${escapeHtml(item.product.title)}</a>
  </td>
  <td style="padding:10px 0;border-bottom:1px solid #eeeeee;font-size:15px;color:#111111;text-align:right;white-space:nowrap;">${usd(item.price)}</td>
</tr>`
      )
      .join('');

    const summaryRows: [string, string][] = [];
    if (order.discountAmount > 0) summaryRows.push(['Discount', `−${usd(order.discountAmount)}`]);
    summaryRows.push(['Total', usd(order.netAmount)]);
    if (chargedText) summaryRows.push(['Charged', chargedText]);
    summaryRows.push(['Payment', method]);
    if (order.paymentRef) summaryRows.push(['Payment ID', escapeHtml(order.paymentRef)]);

    const summary = summaryRows
      .map(
        ([label, value]) => `<tr>
  <td style="padding:4px 0;font-size:14px;color:#666666;">${label}</td>
  <td style="padding:4px 0;font-size:14px;color:#111111;text-align:right;${label === 'Total' ? 'font-weight:700;' : ''}">${value}</td>
</tr>`
      )
      .join('');

    const subject = isFree
      ? `Your free download from ${BRAND.name} (#${order.orderNumber})`
      : `Your ${BRAND.name} order #${order.orderNumber} is confirmed`;

    const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:24px 12px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:12px;overflow:hidden;">
  <tr><td style="background:#0a0a0a;padding:20px 28px;font-size:20px;font-weight:700;color:#efefef;">${BRAND.name}</td></tr>
  <tr><td style="padding:28px;">
    <p style="margin:0 0 8px;font-size:22px;font-weight:700;color:#111111;">Thanks, ${escapeHtml(firstName)}. Your files are ready.</p>
    <p style="margin:0 0 20px;font-size:15px;line-height:1.5;color:#444444;">Order <strong>#${order.orderNumber}</strong> · ${date}</p>
    <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 24px;"><tr><td style="background:#e8394d;border-radius:8px;">
      <a href="${downloadsUrl}" style="display:inline-block;padding:13px 24px;font-size:15px;font-weight:700;color:#ffffff;text-decoration:none;">Download your files</a>
    </td></tr></table>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}</table>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:12px;">${summary}</table>
    <p style="margin:24px 0 0;font-size:14px;line-height:1.6;color:#444444;">Sign in with <strong>${escapeHtml(order.user.email)}</strong> to download. Each download link works for a few minutes, and you can get a fresh one from your account whenever you need it.</p>
    <p style="margin:12px 0 0;font-size:14px;line-height:1.6;color:#444444;">Need help installing? Reply to this email or write to <a href="mailto:${BRAND.supportEmail}" style="color:#e8394d;">${BRAND.supportEmail}</a>.</p>
  </td></tr>
  <tr><td style="padding:18px 28px;background:#fafafa;border-top:1px solid #eeeeee;font-size:12px;line-height:1.6;color:#888888;">
    Digital goods are delivered instantly, so payments are not refundable once files are delivered. If you paid and received nothing, contact us for a full refund.<br>
    <a href="${site}/terms" style="color:#888888;">Terms</a> · <a href="${site}/privacy" style="color:#888888;">Privacy</a> · ${BRAND.domain}
  </td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;

    const text = [
      `Thanks, ${firstName}. Your files are ready.`,
      `Order #${order.orderNumber} · ${date}`,
      '',
      ...order.orderItems.map((i) => `- ${i.product.title}: ${usd(i.price)}`),
      '',
      `Total: ${usd(order.netAmount)}${chargedText ? ` (charged ${chargedText})` : ''}`,
      `Payment: ${method}`,
      '',
      `Download your files: ${downloadsUrl}`,
      `Sign in with ${order.user.email} to download.`,
      '',
      `Help: ${BRAND.supportEmail}`,
      'Digital goods are not refundable once files are delivered. If you paid and received nothing, contact us for a full refund.',
    ].join('\n');

    const storeCopy = (process.env.ORDER_COPY_EMAIL || BRAND.supportEmail).trim();

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': `order-confirmation-${order.id}`,
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || `${BRAND.name} <orders@${BRAND.domain}>`,
        to: [order.user.email],
        // Store copy of every receipt; hidden from the customer.
        ...(storeCopy && storeCopy.toLowerCase() !== order.user.email.toLowerCase()
          ? { bcc: [storeCopy] }
          : {}),
        reply_to: BRAND.supportEmail,
        subject,
        html,
        text,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      console.error('Order email failed:', res.status, await res.text().catch(() => ''));
    }
  } catch (err) {
    console.error('Order email error:', err);
  }
}

/**
 * Sends a "reset your password" link. Returns false when email is not set up or sending failed.
 * Never throws.
 */
export async function sendPasswordResetEmail(to: string, fullName: string, resetUrl: string): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return false;
  try {
    const firstName = (fullName || '').trim().split(/\s+/)[0] || 'there';
    const subject = `Reset your ${BRAND.name} password`;
    const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:24px 12px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:12px;overflow:hidden;">
  <tr><td style="background:#0a0a0a;padding:20px 28px;font-size:20px;font-weight:700;color:#efefef;">${BRAND.name}</td></tr>
  <tr><td style="padding:28px;">
    <p style="margin:0 0 8px;font-size:22px;font-weight:700;color:#111111;">Hi ${escapeHtml(firstName)}, reset your password</p>
    <p style="margin:0 0 20px;font-size:15px;line-height:1.5;color:#444444;">Someone asked to reset the password for <strong>${escapeHtml(to)}</strong>. The link works once, for 30 minutes.</p>
    <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 24px;"><tr><td style="background:#e8394d;border-radius:8px;">
      <a href="${resetUrl}" style="display:inline-block;padding:13px 24px;font-size:15px;font-weight:700;color:#ffffff;text-decoration:none;">Choose a new password</a>
    </td></tr></table>
    <p style="margin:0;font-size:14px;line-height:1.6;color:#444444;">If you did not ask for this, ignore this email. Your password stays the same.</p>
  </td></tr>
  <tr><td style="padding:18px 28px;background:#fafafa;border-top:1px solid #eeeeee;font-size:12px;line-height:1.6;color:#888888;">${BRAND.domain}</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
    const text = [
      `Hi ${firstName}, reset your password`,
      `Someone asked to reset the password for ${to}. The link works once, for 30 minutes.`,
      '',
      `Choose a new password: ${resetUrl}`,
      '',
      'If you did not ask for this, ignore this email. Your password stays the same.',
    ].join('\n');

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || `${BRAND.name} <orders@${BRAND.domain}>`,
        to: [to],
        reply_to: BRAND.supportEmail,
        subject,
        html,
        text,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      console.error('Password reset email failed:', res.status, await res.text().catch(() => ''));
      return false;
    }
    return true;
  } catch (err) {
    console.error('Password reset email error:', err);
    return false;
  }
}
