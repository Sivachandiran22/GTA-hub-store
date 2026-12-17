import { createHmac, timingSafeEqual } from 'crypto';
import { BRAND } from '@/lib/brand';
import { productImage } from '@/lib/media';

const site = () => BRAND.siteUrl.replace(/\/$/, '');

/** Signs an unsubscribe link so nobody can unsubscribe other people by guessing ids. */
function signature(userId: string): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET is missing');
  return createHmac('sha256', `unsubscribe:${secret}`).update(userId).digest('base64url');
}

export function unsubscribeUrl(userId: string): string {
  return `${site()}/unsubscribe?u=${encodeURIComponent(userId)}&s=${signature(userId)}`;
}

/** The address mail apps POST to for one-click unsubscribe (List-Unsubscribe-Post). */
export function oneClickUnsubscribeUrl(userId: string): string {
  return `${site()}/api/unsubscribe?u=${encodeURIComponent(userId)}&s=${signature(userId)}`;
}

export function checkUnsubscribe(userId: string, sig: string): boolean {
  if (!userId || !sig) return false;
  const a = Buffer.from(signature(userId));
  const b = Buffer.from(sig);
  return a.length === b.length && timingSafeEqual(a, b);
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

export interface MailProduct {
  id: string;
  title: string;
  slug: string;
  shortDescription: string;
  price: number;
  salePrice: number | null;
  priceInr: number | null;
  salePriceInr: number | null;
  isFree: boolean;
  updatedAt: Date;
}

function priceText(p: MailProduct): { now: string; was: string | null } {
  if (p.isFree || p.price === 0) return { now: 'Free', was: null };
  const usd = (n: number) => `$${n.toFixed(2)}`;
  const inr = (n: number | null) => (n ? ` · ₹${Math.round(n).toLocaleString('en-IN')}` : '');
  if (p.salePrice !== null) return { now: `${usd(p.salePrice)}${inr(p.salePriceInr)}`, was: usd(p.price) };
  return { now: `${usd(p.price)}${inr(p.priceInr)}`, was: null };
}

/** The email for one person. `firstName` and `unsubscribe` change per person. */
export function buildMarketingEmail(opts: {
  subject: string;
  message: string;
  products: MailProduct[];
  firstName: string;
  unsubscribe: string;
}) {
  const s = site();
  const paragraphs = opts.message
    .split(/\n{2,}/)
    .map((para) => para.trim())
    .filter(Boolean)
    .map((para) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#333333;">${escapeHtml(para).replace(/\n/g, '<br>')}</p>`)
    .join('');

  const cards = opts.products
    .map((p) => {
      const url = `${s}/product/${encodeURIComponent(p.slug)}`;
      const price = priceText(p);
      return `<tr><td style="padding:0 0 20px;">
  <a href="${url}" style="text-decoration:none;color:#111111;">
    <img src="${s}${productImage(p)}" width="504" alt="${escapeHtml(p.title)}" style="display:block;width:100%;max-width:504px;height:auto;border-radius:10px;border:0;">
  </a>
  <p style="margin:12px 0 4px;font-size:17px;font-weight:700;"><a href="${url}" style="color:#111111;text-decoration:none;">${escapeHtml(p.title)}</a></p>
  <p style="margin:0 0 8px;font-size:14px;line-height:1.5;color:#555555;">${escapeHtml(p.shortDescription.slice(0, 160))}</p>
  <p style="margin:0 0 10px;font-size:15px;color:#111111;"><strong style="color:#e8394d;">${price.now}</strong>${price.was ? ` <span style="color:#999999;text-decoration:line-through;">${price.was}</span>` : ''}</p>
  <a href="${url}" style="display:inline-block;background:#e8394d;color:#ffffff;font-size:14px;font-weight:700;text-decoration:none;padding:10px 18px;border-radius:8px;">View the mod</a>
</td></tr>`;
    })
    .join('');

  const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(opts.subject)}</title></head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:24px 12px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:12px;overflow:hidden;">
  <tr><td style="background:#0a0a0a;padding:20px 28px;font-size:20px;font-weight:700;color:#efefef;"><a href="${s}" style="color:#efefef;text-decoration:none;">${BRAND.name}</a></td></tr>
  <tr><td style="padding:28px;">
    <p style="margin:0 0 14px;font-size:15px;color:#333333;">Hi ${escapeHtml(opts.firstName)},</p>
    ${paragraphs}
    ${cards ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:10px;">${cards}</table>` : ''}
    <p style="margin:6px 0 0;font-size:15px;"><a href="${s}/shop" style="color:#e8394d;">Browse every mod</a></p>
  </td></tr>
  <tr><td style="padding:18px 28px;background:#fafafa;border-top:1px solid #eeeeee;font-size:12px;line-height:1.6;color:#888888;">
    You get this email because you have an account at ${BRAND.domain}.
    <a href="${opts.unsubscribe}" style="color:#888888;">Unsubscribe</a> from news emails. Order receipts still arrive.
  </td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;

  const text = [
    `Hi ${opts.firstName},`,
    '',
    opts.message.trim(),
    '',
    ...opts.products.map((p) => `${p.title} (${priceText(p).now}): ${s}/product/${p.slug}`),
    '',
    `Browse every mod: ${s}/shop`,
    '',
    `Unsubscribe: ${opts.unsubscribe}`,
  ].join('\n');

  return { html, text };
}

export interface Recipient {
  id: string;
  email: string;
  fullName: string;
}

/**
 * Sends one email per person through Resend's batch endpoint (100 per request).
 * Returns how many were accepted and how many failed.
 */
export async function sendMarketing(subject: string, message: string, products: MailProduct[], recipients: Recipient[]) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) throw new Error('Email is not set up (RESEND_API_KEY is missing).');
  const from = process.env.MARKETING_FROM || `${BRAND.name} <news@${BRAND.domain}>`;

  let sent = 0;
  let failed = 0;
  let lastError = '';
  for (let i = 0; i < recipients.length; i += 100) {
    const chunk = recipients.slice(i, i + 100);
    const emails = chunk.map((r) => {
      const unsubscribe = unsubscribeUrl(r.id);
      const firstName = (r.fullName || '').trim().split(/\s+/)[0] || 'there';
      const { html, text } = buildMarketingEmail({ subject, message, products, firstName, unsubscribe });
      return {
        from,
        to: [r.email],
        reply_to: BRAND.supportEmail,
        subject,
        html,
        text,
        headers: {
          'List-Unsubscribe': `<${oneClickUnsubscribeUrl(r.id)}>, <mailto:${BRAND.supportEmail}?subject=unsubscribe>`,
          'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
        },
      };
    });
    try {
      const res = await fetch('https://api.resend.com/emails/batch', {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(emails),
        signal: AbortSignal.timeout(30000),
      });
      if (res.ok) sent += chunk.length;
      else {
        failed += chunk.length;
        lastError = `${res.status} ${(await res.text().catch(() => '')).slice(0, 300)}`;
        console.error('Marketing batch failed:', lastError);
      }
    } catch (err) {
      failed += chunk.length;
      lastError = (err as Error).message;
      console.error('Marketing batch error:', err);
    }
  }
  return { sent, failed, lastError };
}
