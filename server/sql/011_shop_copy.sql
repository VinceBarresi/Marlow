-- Store notes and the help articles the assistant searches.

ALTER TABLE locations ADD COLUMN IF NOT EXISTS note text NOT NULL DEFAULT '';

UPDATE locations SET note = 'The Domain garage under the store is the place to park. Pickup is at the counter by the front door.'
WHERE slug = 'austin-domain' AND note = '';

UPDATE locations SET note = 'Street parking is along South Congress Avenue. The pickup counter is inside the front door.'
WHERE slug = 'austin-south-congress' AND note = '';

UPDATE locations SET note = 'The parking lot is behind the store on Madison. Pickup is at the side door.'
WHERE slug = 'dallas-bishop-arts' AND note = '';

UPDATE locations SET note = 'Park in the lot on West Magnolia Avenue. Pickup is at the counter just inside the door.'
WHERE slug = 'fort-worth-magnolia' AND note = '';

UPDATE locations SET note = 'The parking lot is on the corner of Yale and 19th. Pickup is at the back counter.'
WHERE slug = 'houston-heights' AND note = '';

UPDATE locations SET note = 'Park in the Pearl garage and walk over to the shop. Pickup is at the counter by the courtyard door.'
WHERE slug = 'san-antonio-pearl' AND note = '';

UPDATE locations SET note = 'Street parking is on North Mesa Street. Pickup is at the front counter.'
WHERE slug = 'el-paso-mesa' AND note = '';

UPDATE locations SET note = 'Park on Highland Avenue. The shop is closed Tuesday and Wednesday. Pickup is at the desk by the door.'
WHERE slug = 'marfa-highland' AND note = '';

CREATE TABLE IF NOT EXISTS shop_guides (
  slug text PRIMARY KEY,
  title text NOT NULL,
  body text NOT NULL,
  position integer NOT NULL
);

INSERT INTO shop_guides (slug, title, body, position)
VALUES
  (
    'gift-message',
    'Gift message',
    'The gift message limit is 200 characters. Checkout refuses a longer note.',
    1
  ),
  (
    'returns',
    'Returns',
    'A customer can request a return only after the order is delivered. Staff approve the return, which refunds the payment, or they deny it.',
    2
  ),
  (
    'shipping',
    'Shipping',
    'Shipping is $8.00 when the merchandise subtotal is under $75.00. Shipping is free at $75.00 and above. Pickup at a store has no shipping charge.',
    3
  ),
  (
    'pickup',
    'Pickup',
    'Pickup orders are collected at the store. They are not shipped. Choose a store at checkout.',
    4
  )
ON CONFLICT (slug) DO UPDATE
SET title = EXCLUDED.title, body = EXCLUDED.body, position = EXCLUDED.position;
