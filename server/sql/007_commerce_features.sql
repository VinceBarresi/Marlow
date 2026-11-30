-- Gift message on orders (checkout optional note).
ALTER TABLE orders ADD COLUMN IF NOT EXISTS gift_message text;
