import type pg from "pg";

export type Promo = {
  code: string;
  percentOff: number | null;
  amountOffCents: number | null;
  minSubtotalCents: number;
  staffOnly: boolean;
  expiresAt: Date | null;
  maxRedemptions: number | null;
  redemptionCount: number;
};

type PromoRow = {
  code: string;
  percent_off: number | null;
  amount_off_cents: number | null;
  min_subtotal_cents: number;
  staff_only: boolean;
  expires_at: Date | null;
  max_redemptions: number | null;
  redemption_count: number;
};

export function mapPromo(row: PromoRow): Promo {
  return {
    code: row.code,
    percentOff: row.percent_off,
    amountOffCents: row.amount_off_cents,
    minSubtotalCents: row.min_subtotal_cents,
    staffOnly: row.staff_only,
    expiresAt: row.expires_at,
    maxRedemptions: row.max_redemptions,
    redemptionCount: row.redemption_count,
  };
}

export function discountFor(subtotalCents: number, promo: Promo) {
  if (promo.percentOff) {
    return Math.min(subtotalCents, Math.round((subtotalCents * promo.percentOff) / 100));
  }
  if (promo.amountOffCents) return Math.min(subtotalCents, promo.amountOffCents);
  return 0;
}

export function promoError(promo: Promo | undefined, subtotalCents: number, role: string) {
  if (!promo) return "Promo code is not valid.";
  if (promo.expiresAt && promo.expiresAt.getTime() <= Date.now()) {
    return "This promo code has expired.";
  }
  if (promo.staffOnly && role === "customer") return "This promo code is for staff.";
  if (promo.maxRedemptions !== null && promo.redemptionCount >= promo.maxRedemptions) {
    return "This promo code has already been used.";
  }
  if (subtotalCents < promo.minSubtotalCents) {
    return "This order is below the minimum for that code.";
  }
  return null;
}

const promoSql = `select code, percent_off, amount_off_cents, min_subtotal_cents, staff_only,
                          expires_at, max_redemptions, redemption_count
                   from promo_codes where code = $1`;

export async function loadPromo(db: pg.Pool | pg.PoolClient, code: string) {
  const result = await db.query<PromoRow>(promoSql, [code.toUpperCase()]);
  const row = result.rows[0];
  return row ? mapPromo(row) : undefined;
}
