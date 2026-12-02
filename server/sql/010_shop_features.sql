-- Returns, promo codes, reviews, saved addresses, and back-in-stock alerts.

ALTER TABLE orders ADD COLUMN IF NOT EXISTS discount_cents integer NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS promo_code text;

CREATE TABLE IF NOT EXISTS addresses (
  id text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  name text NOT NULL,
  line1 text NOT NULL,
  city text NOT NULL,
  region text NOT NULL,
  postal_code text NOT NULL,
  country text NOT NULL DEFAULT 'US',
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS addresses_user_id_idx ON addresses (user_id);

CREATE TABLE IF NOT EXISTS promo_codes (
  code text PRIMARY KEY,
  percent_off integer CHECK (percent_off IS NULL OR percent_off BETWEEN 1 AND 100),
  amount_off_cents integer CHECK (amount_off_cents IS NULL OR amount_off_cents > 0),
  min_subtotal_cents integer NOT NULL DEFAULT 0 CHECK (min_subtotal_cents >= 0),
  expires_at timestamptz,
  staff_only boolean NOT NULL DEFAULT false,
  max_redemptions integer CHECK (max_redemptions IS NULL OR max_redemptions >= 0),
  redemption_count integer NOT NULL DEFAULT 0 CHECK (redemption_count >= 0),
  CHECK (
    (percent_off IS NOT NULL AND amount_off_cents IS NULL)
    OR (percent_off IS NULL AND amount_off_cents IS NOT NULL)
  )
);

CREATE TABLE IF NOT EXISTS promo_redemptions (
  id text PRIMARY KEY,
  code text NOT NULL REFERENCES promo_codes (code),
  user_id uuid NOT NULL REFERENCES users (id),
  order_id uuid NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS product_reviews (
  id text PRIMARY KEY,
  sku text NOT NULL REFERENCES products (sku),
  user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 500),
  hidden boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (sku, user_id)
);

CREATE TABLE IF NOT EXISTS order_returns (
  id text PRIMARY KEY,
  order_id uuid NOT NULL UNIQUE REFERENCES orders (id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users (id),
  status text NOT NULL CHECK (status IN ('requested', 'approved', 'denied', 'refunded')),
  reason text NOT NULL CHECK (char_length(reason) BETWEEN 1 AND 500),
  refund_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS stock_alerts (
  user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  sku text NOT NULL REFERENCES products (sku),
  created_at timestamptz NOT NULL DEFAULT now(),
  notified_at timestamptz,
  PRIMARY KEY (user_id, sku)
);

CREATE TABLE IF NOT EXISTS notifications (
  id text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  kind text NOT NULL,
  title text NOT NULL,
  body text NOT NULL,
  sku text,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS notifications_user_id_idx ON notifications (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS payment_refunds (
  id text PRIMARY KEY,
  payment_intent_id text NOT NULL UNIQUE REFERENCES payment_intents (id),
  amount_cents integer NOT NULL CHECK (amount_cents >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO promo_codes (code, percent_off, amount_off_cents, min_subtotal_cents, expires_at, staff_only, max_redemptions, redemption_count)
VALUES
  ('WELCOME10', 10, NULL, 0, NULL, false, NULL, 0),
  ('SAVE5', NULL, 500, 2000, NULL, false, NULL, 0),
  ('EXPIRED', 20, NULL, 0, '2020-01-01T00:00:00Z', false, NULL, 0),
  ('STAFF20', 20, NULL, 0, NULL, true, NULL, 0),
  ('ONCE', 15, NULL, 0, NULL, false, 1, 1)
ON CONFLICT (code) DO NOTHING;
