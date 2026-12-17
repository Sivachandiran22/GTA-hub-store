/** Checks and tidies coupon input from the admin page. `full` requires code and percentage (create). */
export function cleanCouponInput(body: any, full: boolean) {
  const data: { code?: string; discountPercentage?: number; active?: boolean; expiresAt?: Date | null } = {};

  if (body?.code !== undefined || full) {
    const code = String(body?.code ?? '').trim().toUpperCase();
    if (!/^[A-Z0-9_-]{3,30}$/.test(code)) {
      return { error: 'Code must be 3 to 30 letters, numbers, - or _' } as const;
    }
    data.code = code;
  }

  if (body?.discountPercentage !== undefined || full) {
    const pct = Number(body?.discountPercentage);
    if (!Number.isFinite(pct) || pct < 1 || pct > 99) {
      return { error: 'Discount must be between 1 and 99 percent' } as const;
    }
    data.discountPercentage = Math.round(pct * 100) / 100;
  }

  if (body?.active !== undefined) data.active = Boolean(body.active);

  if (body?.expiresAt !== undefined) {
    if (body.expiresAt === null || body.expiresAt === '') {
      data.expiresAt = null;
    } else {
      // A date from the form means "valid through that day" (end of day, India time).
      const raw = String(body.expiresAt);
      const d = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? new Date(`${raw}T23:59:59+05:30`) : new Date(raw);
      if (Number.isNaN(d.getTime())) return { error: 'Expiry date is not valid' } as const;
      data.expiresAt = d;
    }
  }

  return { data } as const;
}
