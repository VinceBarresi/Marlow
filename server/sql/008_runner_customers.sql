-- Runner customers isolate Redis cart/wishlist across parallel Cypress, Playwright,
-- and Appium workers. Password matches the seeded customer (`datalab`).
INSERT INTO users (id, email, password_hash, name, role)
SELECT v.id, v.email, u.password_hash, v.name, 'customer'
FROM users u
CROSS JOIN (
  VALUES
    ('5e2c9a14-8f6b-4d1e-a703-1c4b8e9d0a27'::uuid, 'cypress-api@marlow.test', 'Cypress API'),
    ('6f3d0b25-9a7c-5e2f-b814-2d5c9f0e1b38'::uuid, 'cypress-e2e@marlow.test', 'Cypress E2E'),
    ('7a4e1c36-0b8d-6f3a-c925-3e6d0a1f2c49'::uuid, 'playwright-1@marlow.test', 'Playwright One'),
    ('8b5f2d47-1c9e-7a4b-d036-4f7e1b2a3d5a'::uuid, 'playwright-2@marlow.test', 'Playwright Two'),
    ('9c6a3e58-2d0f-8b5c-e147-5a8f2c3b4e6b'::uuid, 'ios@marlow.test', 'iOS Runner'),
    ('0d7b4f69-3e1a-9c6d-f258-6b9a3d4c5f7c'::uuid, 'android@marlow.test', 'Android Runner')
) AS v(id, email, name)
WHERE u.email = 'customer@marlow.test'
ON CONFLICT (email) DO NOTHING;
