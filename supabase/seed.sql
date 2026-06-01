-- =====================================================
-- BAJONERAS BURGER - Seed Data Completo
-- Idempotente: se puede ejecutar varias veces sin error
-- =====================================================

-- =====================================================
-- PRODUCTS
-- =====================================================
INSERT INTO products (id, category_id, name, description, base_price, cost_price, stock, is_featured, is_active, sort_order)
VALUES
  ('aaaaaaaa-0001-0001-0001-000000000001',
   (SELECT id FROM categories WHERE slug = 'hamburguesas'),
   'Clásica Bajonera',
   'Medallón de carne 120g, lechuga, tomate, cebolla, pepino y nuestra salsa secreta',
   2500, 900, -1, true, true, 1),

  ('aaaaaaaa-0001-0001-0001-000000000002',
   (SELECT id FROM categories WHERE slug = 'hamburguesas'),
   'Doble Cheese',
   'Doble medallón, doble queso cheddar, bacon crocante y salsa BBQ',
   3500, 1300, -1, true, true, 2),

  ('aaaaaaaa-0001-0001-0001-000000000003',
   (SELECT id FROM categories WHERE slug = 'hamburguesas'),
   'Crispy Chicken',
   'Pollo crocante rebozado, coleslaw casero, pepinillos y mayo de ajo',
   2800, 1000, -1, false, true, 3),

  ('aaaaaaaa-0001-0001-0001-000000000004',
   (SELECT id FROM categories WHERE slug = 'hamburguesas'),
   'Smoky BBQ',
   'Medallón 150g, panceta ahumada, aros de cebolla crocantes y salsa BBQ de autor',
   3200, 1200, -1, true, true, 4),

  ('aaaaaaaa-0001-0001-0001-000000000005',
   (SELECT id FROM categories WHERE slug = 'hamburguesas'),
   'Veggie Power',
   'Medallón de lentejas y quinoa, aguacate, tomate cherry, rúcula y salsa verde',
   2600, 900, -1, false, true, 5),

  ('aaaaaaaa-0001-0001-0001-000000000006',
   (SELECT id FROM categories WHERE slug = 'hamburguesas'),
   'La Bestia Triple',
   'Triple medallón 100g c/u, triple queso, bacon, huevo frito y todo el amor',
   4500, 1700, -1, true, true, 6),

  ('aaaaaaaa-0001-0001-0002-000000000001',
   (SELECT id FROM categories WHERE slug = 'postres'),
   'Brownie con Helado',
   'Brownie caliente de chocolate con helado de vainilla y salsa de caramelo salado',
   1500, 500, -1, true, true, 1),

  ('aaaaaaaa-0001-0001-0002-000000000002',
   (SELECT id FROM categories WHERE slug = 'postres'),
   'Cheesecake NY',
   'Cheesecake cremoso estilo Nueva York con coulis de frutos rojos',
   1800, 600, -1, false, true, 2),

  ('aaaaaaaa-0001-0001-0002-000000000003',
   (SELECT id FROM categories WHERE slug = 'postres'),
   'Sundae Chocolate',
   'Helado de chocolate premium, crema chantilly, almendras tostadas y chips de cacao',
   1200, 400, -1, false, true, 3)
ON CONFLICT (id) DO NOTHING;

-- =====================================================
-- PRODUCT VARIANTS (para hamburguesas)
-- =====================================================
INSERT INTO product_variants (product_id, name, price_adjustment, sort_order)
SELECT id, 'Simple', 0, 1 FROM products
WHERE name IN ('Clásica Bajonera','Doble Cheese','Crispy Chicken','Smoky BBQ','Veggie Power','La Bestia Triple')
  AND NOT EXISTS (
    SELECT 1 FROM product_variants pv WHERE pv.product_id = products.id AND pv.name = 'Simple'
  );

INSERT INTO product_variants (product_id, name, price_adjustment, sort_order)
SELECT id, 'Doble', 800, 2 FROM products
WHERE name IN ('Clásica Bajonera','Doble Cheese','Crispy Chicken','Smoky BBQ','Veggie Power','La Bestia Triple')
  AND NOT EXISTS (
    SELECT 1 FROM product_variants pv WHERE pv.product_id = products.id AND pv.name = 'Doble'
  );

INSERT INTO product_variants (product_id, name, price_adjustment, sort_order)
SELECT id, 'Triple', 1500, 3 FROM products
WHERE name IN ('Clásica Bajonera','Doble Cheese','Crispy Chicken','Smoky BBQ','Veggie Power','La Bestia Triple')
  AND NOT EXISTS (
    SELECT 1 FROM product_variants pv WHERE pv.product_id = products.id AND pv.name = 'Triple'
  );

-- =====================================================
-- PRODUCT EXTRAS (asociar extras a hamburguesas)
-- =====================================================
INSERT INTO product_extras (product_id, extra_id)
SELECT p.id, e.id
FROM products p
CROSS JOIN extras e
WHERE p.category_id = (SELECT id FROM categories WHERE slug = 'hamburguesas')
  AND e.is_active = true
ON CONFLICT DO NOTHING;

-- =====================================================
-- CUSTOMERS
-- =====================================================
INSERT INTO customers (id, name, phone, address, between_streets, building, order_count, total_spent)
VALUES
  ('cccccccc-0001-0001-0001-000000000001', 'Martín García',      '11-4523-7890', 'Av. Corrientes 1234',   'Callao y Montevideo',     NULL,                 8,  42000),
  ('cccccccc-0001-0001-0001-000000000002', 'Valentina López',    '11-6721-3344', 'Thames 876',            'Honduras y El Salvador',  'Piso 3 Dto B',        5,  26500),
  ('cccccccc-0001-0001-0001-000000000003', 'Santiago Romero',    '11-5544-9921', 'Billinghurst 450',      'Güemes y Santa Fe',       NULL,                 12, 67800),
  ('cccccccc-0001-0001-0001-000000000004', 'Lucía Fernández',    '11-3312-6677', 'Av. Santa Fe 3200',     'Bulnes y Agüero',         'Edificio Olivos PB',  3, 14200),
  ('cccccccc-0001-0001-0001-000000000005', 'Nicolás Herrera',    '11-7788-2233', 'Serrano 1100',          'Soler y Güemes',          NULL,                  6,  31000),
  ('cccccccc-0001-0001-0001-000000000006', 'Camila Torres',      '11-9900-1122', 'Gurruchaga 567',        'Costa Rica y Nicaragua',  'Dto 1',               2,   8500),
  ('cccccccc-0001-0001-0001-000000000007', 'Joaquín Morales',    '11-4411-8899', 'Av. Rivadavia 5432',    'Castro Barros y Loria',   NULL,                 15, 89000),
  ('cccccccc-0001-0001-0001-000000000008', 'Florencia Díaz',     '11-6655-4433', 'Humboldt 2345',         'Cabrera y Niceto Vega',   NULL,                  4,  19500)
ON CONFLICT (id) DO NOTHING;

-- =====================================================
-- ORDERS
-- =====================================================
INSERT INTO orders (id, customer_id, customer_name, address, between_streets, phone, payment_method, cash_amount, subtotal, discount_total, total, status, notes, created_at)
VALUES
  ('eeeeeeee-0001-0001-0001-000000000001',
   'cccccccc-0001-0001-0001-000000000006', 'Camila Torres',
   'Gurruchaga 567', 'Costa Rica y Nicaragua', '11-9900-1122',
   'efectivo', 5000, 4300, 0, 4300, 'pending', NULL, now() - interval '5 minutes'),

  ('eeeeeeee-0001-0001-0001-000000000002',
   'cccccccc-0001-0001-0001-000000000004', 'Lucía Fernández',
   'Av. Santa Fe 3200', 'Bulnes y Agüero', '11-3312-6677',
   'transferencia', NULL, 5300, 800, 4500, 'pending', 'Sin cebolla por favor', now() - interval '12 minutes'),

  ('eeeeeeee-0001-0001-0001-000000000003',
   'cccccccc-0001-0001-0001-000000000001', 'Martín García',
   'Av. Corrientes 1234', 'Callao y Montevideo', '11-4523-7890',
   'efectivo', 10000, 7200, 0, 7200, 'confirmed', NULL, now() - interval '25 minutes'),

  ('eeeeeeee-0001-0001-0001-000000000004',
   'cccccccc-0001-0001-0001-000000000005', 'Nicolás Herrera',
   'Serrano 1100', 'Soler y Güemes', '11-7788-2233',
   'transferencia', NULL, 6100, 800, 5300, 'preparing', 'Extra picante', now() - interval '40 minutes'),

  ('eeeeeeee-0001-0001-0001-000000000005',
   'cccccccc-0001-0001-0001-000000000002', 'Valentina López',
   'Thames 876', 'Honduras y El Salvador', '11-6721-3344',
   'efectivo', 6000, 5300, 800, 4500, 'ready', NULL, now() - interval '55 minutes'),

  ('eeeeeeee-0001-0001-0001-000000000006',
   'cccccccc-0001-0001-0001-000000000003', 'Santiago Romero',
   'Billinghurst 450', 'Güemes y Santa Fe', '11-5544-9921',
   'transferencia', NULL, 9500, 0, 9500, 'delivered', NULL, now() - interval '2 hours'),

  ('eeeeeeee-0001-0001-0001-000000000007',
   'cccccccc-0001-0001-0001-000000000007', 'Joaquín Morales',
   'Av. Rivadavia 5432', 'Castro Barros y Loria', '11-4411-8899',
   'efectivo', 10000, 8700, 800, 7900, 'delivered', NULL, now() - interval '3 hours'),

  ('eeeeeeee-0001-0001-0001-000000000008',
   'cccccccc-0001-0001-0001-000000000008', 'Florencia Díaz',
   'Humboldt 2345', 'Cabrera y Niceto Vega', '11-6655-4433',
   'transferencia', NULL, 3200, 0, 3200, 'delivered', 'Timbre roto, llamar al llegar', now() - interval '4 hours'),

  ('eeeeeeee-0001-0001-0001-000000000009',
   'cccccccc-0001-0001-0001-000000000001', 'Martín García',
   'Av. Corrientes 1234', 'Callao y Montevideo', '11-4523-7890',
   'efectivo', 5000, 4300, 0, 4300, 'cancelled', NULL, now() - interval '1 day'),

  ('eeeeeeee-0001-0001-0002-000000000001',
   'cccccccc-0001-0001-0001-000000000003', 'Santiago Romero',
   'Billinghurst 450', 'Güemes y Santa Fe', '11-5544-9921',
   'transferencia', NULL, 7800, 800, 7000, 'delivered', NULL, now() - interval '1 day'),

  ('eeeeeeee-0001-0001-0002-000000000002',
   'cccccccc-0001-0001-0001-000000000007', 'Joaquín Morales',
   'Av. Rivadavia 5432', 'Castro Barros y Loria', '11-4411-8899',
   'efectivo', 10000, 9200, 0, 9200, 'delivered', NULL, now() - interval '1 day'),

  ('eeeeeeee-0001-0001-0002-000000000003',
   'cccccccc-0001-0001-0001-000000000002', 'Valentina López',
   'Thames 876', 'Honduras y El Salvador', '11-6721-3344',
   'transferencia', NULL, 5600, 800, 4800, 'delivered', NULL, now() - interval '2 days'),

  ('eeeeeeee-0001-0001-0002-000000000004',
   'cccccccc-0001-0001-0001-000000000005', 'Nicolás Herrera',
   'Serrano 1100', 'Soler y Güemes', '11-7788-2233',
   'efectivo', 5000, 4200, 0, 4200, 'delivered', NULL, now() - interval '2 days'),

  ('eeeeeeee-0001-0001-0002-000000000005',
   'cccccccc-0001-0001-0001-000000000001', 'Martín García',
   'Av. Corrientes 1234', 'Callao y Montevideo', '11-4523-7890',
   'transferencia', NULL, 6800, 800, 6000, 'delivered', NULL, now() - interval '3 days'),

  ('eeeeeeee-0001-0001-0002-000000000006',
   'cccccccc-0001-0001-0001-000000000003', 'Santiago Romero',
   'Billinghurst 450', 'Güemes y Santa Fe', '11-5544-9921',
   'efectivo', 10000, 8300, 0, 8300, 'delivered', NULL, now() - interval '4 days'),

  ('eeeeeeee-0001-0001-0002-000000000007',
   'cccccccc-0001-0001-0001-000000000007', 'Joaquín Morales',
   'Av. Rivadavia 5432', 'Castro Barros y Loria', '11-4411-8899',
   'transferencia', NULL, 11200, 800, 10400, 'delivered', NULL, now() - interval '5 days'),

  ('eeeeeeee-0001-0001-0002-000000000008',
   'cccccccc-0001-0001-0001-000000000004', 'Lucía Fernández',
   'Av. Santa Fe 3200', 'Bulnes y Agüero', '11-3312-6677',
   'efectivo', 5000, 4700, 0, 4700, 'delivered', NULL, now() - interval '6 days'),

  ('eeeeeeee-0001-0001-0002-000000000009',
   'cccccccc-0001-0001-0001-000000000008', 'Florencia Díaz',
   'Humboldt 2345', 'Cabrera y Niceto Vega', '11-6655-4433',
   'transferencia', NULL, 5300, 800, 4500, 'delivered', NULL, now() - interval '6 days')
ON CONFLICT (id) DO NOTHING;

-- =====================================================
-- ORDER ITEMS
-- =====================================================
INSERT INTO order_items (order_id, product_id, product_name, variant_name, quantity, unit_price, extras_json, extras_price, beverage_name, beverage_price, combo_discount, line_total)
SELECT * FROM (VALUES
  ('eeeeeeee-0001-0001-0001-000000000001'::uuid, 'aaaaaaaa-0001-0001-0001-000000000001'::uuid, 'Clásica Bajonera', 'Simple', 1, 2500::numeric, '[{"name":"Bacon Extra","price":500}]'::jsonb, 500::numeric, 'Coca-Cola 500ml', 800::numeric, 200::numeric, 3600::numeric),
  ('eeeeeeee-0001-0001-0001-000000000001'::uuid, 'aaaaaaaa-0001-0001-0002-000000000001'::uuid, 'Brownie con Helado', NULL, 1, 1500::numeric, '[]'::jsonb, 0::numeric, NULL, 0::numeric, 0::numeric, 1500::numeric),
  ('eeeeeeee-0001-0001-0001-000000000002'::uuid, 'aaaaaaaa-0001-0001-0001-000000000002'::uuid, 'Doble Cheese', 'Simple', 1, 3500::numeric, '[{"name":"Jalapeños","price":200}]'::jsonb, 200::numeric, 'Sprite 500ml', 800::numeric, 200::numeric, 4300::numeric),
  ('eeeeeeee-0001-0001-0001-000000000002'::uuid, 'aaaaaaaa-0001-0001-0001-000000000001'::uuid, 'Clásica Bajonera', 'Simple', 1, 2500::numeric, '[]'::jsonb, 0::numeric, NULL, 0::numeric, 0::numeric, 2500::numeric),
  ('eeeeeeee-0001-0001-0001-000000000003'::uuid, 'aaaaaaaa-0001-0001-0001-000000000004'::uuid, 'Smoky BBQ', 'Doble', 1, 4000::numeric, '[{"name":"Queso Extra","price":300},{"name":"Bacon Extra","price":500}]'::jsonb, 800::numeric, 'Cerveza Artesanal', 1500::numeric, 300::numeric, 6000::numeric),
  ('eeeeeeee-0001-0001-0001-000000000003'::uuid, 'aaaaaaaa-0001-0001-0001-000000000001'::uuid, 'Clásica Bajonera', 'Simple', 1, 2500::numeric, '[]'::jsonb, 0::numeric, NULL, 0::numeric, 0::numeric, 2500::numeric),
  ('eeeeeeee-0001-0001-0001-000000000004'::uuid, 'aaaaaaaa-0001-0001-0001-000000000006'::uuid, 'La Bestia Triple', 'Simple', 1, 4500::numeric, '[{"name":"Huevo","price":400}]'::jsonb, 400::numeric, 'Coca-Cola 500ml', 800::numeric, 200::numeric, 5500::numeric),
  ('eeeeeeee-0001-0001-0001-000000000004'::uuid, 'aaaaaaaa-0001-0001-0002-000000000001'::uuid, 'Brownie con Helado', NULL, 1, 1500::numeric, '[]'::jsonb, 0::numeric, NULL, 0::numeric, 0::numeric, 1500::numeric),
  ('eeeeeeee-0001-0001-0001-000000000005'::uuid, 'aaaaaaaa-0001-0001-0001-000000000003'::uuid, 'Crispy Chicken', 'Simple', 1, 2800::numeric, '[{"name":"Papas Fritas","price":600}]'::jsonb, 600::numeric, 'Fanta Naranja 500ml', 800::numeric, 200::numeric, 4000::numeric),
  ('eeeeeeee-0001-0001-0001-000000000005'::uuid, 'aaaaaaaa-0001-0001-0002-000000000002'::uuid, 'Cheesecake NY', NULL, 1, 1800::numeric, '[]'::jsonb, 0::numeric, NULL, 0::numeric, 0::numeric, 1800::numeric),
  ('eeeeeeee-0001-0001-0001-000000000006'::uuid, 'aaaaaaaa-0001-0001-0001-000000000006'::uuid, 'La Bestia Triple', 'Triple', 1, 6000::numeric, '[{"name":"Papas con Bacon y Cheddar","price":1200}]'::jsonb, 1200::numeric, 'Cerveza Artesanal', 1500::numeric, 300::numeric, 8400::numeric),
  ('eeeeeeee-0001-0001-0001-000000000006'::uuid, 'aaaaaaaa-0001-0001-0002-000000000003'::uuid, 'Sundae Chocolate', NULL, 1, 1200::numeric, '[]'::jsonb, 0::numeric, NULL, 0::numeric, 0::numeric, 1200::numeric),
  ('eeeeeeee-0001-0001-0001-000000000007'::uuid, 'aaaaaaaa-0001-0001-0001-000000000002'::uuid, 'Doble Cheese', 'Doble', 2, 4300::numeric, '[{"name":"Bacon Extra","price":500}]'::jsonb, 500::numeric, 'Coca-Cola 500ml', 800::numeric, 200::numeric, 9600::numeric),
  ('eeeeeeee-0001-0001-0001-000000000007'::uuid, 'aaaaaaaa-0001-0001-0002-000000000001'::uuid, 'Brownie con Helado', NULL, 1, 1500::numeric, '[]'::jsonb, 0::numeric, NULL, 0::numeric, 0::numeric, 1500::numeric),
  ('eeeeeeee-0001-0001-0001-000000000008'::uuid, 'aaaaaaaa-0001-0001-0001-000000000001'::uuid, 'Clásica Bajonera', 'Simple', 1, 2500::numeric, '[]'::jsonb, 0::numeric, 'Agua Mineral', 600::numeric, 100::numeric, 3000::numeric),
  ('eeeeeeee-0001-0001-0001-000000000008'::uuid, 'aaaaaaaa-0001-0001-0002-000000000002'::uuid, 'Cheesecake NY', NULL, 1, 1800::numeric, '[]'::jsonb, 0::numeric, NULL, 0::numeric, 0::numeric, 1800::numeric),
  ('eeeeeeee-0001-0001-0002-000000000001'::uuid, 'aaaaaaaa-0001-0001-0001-000000000004'::uuid, 'Smoky BBQ', 'Doble', 1, 4000::numeric, '[]'::jsonb, 0::numeric, 'Cerveza Artesanal', 1500::numeric, 300::numeric, 5200::numeric),
  ('eeeeeeee-0001-0001-0002-000000000001'::uuid, 'aaaaaaaa-0001-0001-0001-000000000002'::uuid, 'Doble Cheese', 'Simple', 1, 3500::numeric, '[]'::jsonb, 0::numeric, NULL, 0::numeric, 0::numeric, 3500::numeric),
  ('eeeeeeee-0001-0001-0002-000000000002'::uuid, 'aaaaaaaa-0001-0001-0001-000000000006'::uuid, 'La Bestia Triple', 'Simple', 2, 4500::numeric, '[{"name":"Papas con Cheddar","price":900}]'::jsonb, 900::numeric, 'Coca-Cola 500ml', 800::numeric, 200::numeric, 10000::numeric),
  ('eeeeeeee-0001-0001-0002-000000000003'::uuid, 'aaaaaaaa-0001-0001-0001-000000000001'::uuid, 'Clásica Bajonera', 'Simple', 1, 2500::numeric, '[{"name":"Papas Fritas","price":600}]'::jsonb, 600::numeric, 'Sprite 500ml', 800::numeric, 200::numeric, 3700::numeric),
  ('eeeeeeee-0001-0001-0002-000000000003'::uuid, 'aaaaaaaa-0001-0001-0002-000000000001'::uuid, 'Brownie con Helado', NULL, 1, 1500::numeric, '[]'::jsonb, 0::numeric, NULL, 0::numeric, 0::numeric, 1500::numeric),
  ('eeeeeeee-0001-0001-0002-000000000004'::uuid, 'aaaaaaaa-0001-0001-0001-000000000003'::uuid, 'Crispy Chicken', 'Simple', 1, 2800::numeric, '[]'::jsonb, 0::numeric, 'Jugo de Naranja', 900::numeric, 300::numeric, 3400::numeric),
  ('eeeeeeee-0001-0001-0002-000000000004'::uuid, 'aaaaaaaa-0001-0001-0002-000000000003'::uuid, 'Sundae Chocolate', NULL, 1, 1200::numeric, '[]'::jsonb, 0::numeric, NULL, 0::numeric, 0::numeric, 1200::numeric),
  ('eeeeeeee-0001-0001-0002-000000000005'::uuid, 'aaaaaaaa-0001-0001-0001-000000000005'::uuid, 'Veggie Power', 'Simple', 1, 2600::numeric, '[{"name":"Queso Extra","price":300}]'::jsonb, 300::numeric, 'Agua Mineral', 600::numeric, 100::numeric, 3400::numeric),
  ('eeeeeeee-0001-0001-0002-000000000005'::uuid, 'aaaaaaaa-0001-0001-0001-000000000002'::uuid, 'Doble Cheese', 'Simple', 1, 3500::numeric, '[]'::jsonb, 0::numeric, 'Cerveza Artesanal', 1500::numeric, 300::numeric, 4700::numeric),
  ('eeeeeeee-0001-0001-0002-000000000006'::uuid, 'aaaaaaaa-0001-0001-0001-000000000004'::uuid, 'Smoky BBQ', 'Triple', 1, 4700::numeric, '[{"name":"Papas con Bacon y Cheddar","price":1200}]'::jsonb, 1200::numeric, 'Cerveza Artesanal', 1500::numeric, 300::numeric, 7100::numeric),
  ('eeeeeeee-0001-0001-0002-000000000006'::uuid, 'aaaaaaaa-0001-0001-0001-000000000001'::uuid, 'Clásica Bajonera', 'Simple', 1, 2500::numeric, '[]'::jsonb, 0::numeric, NULL, 0::numeric, 0::numeric, 2500::numeric),
  ('eeeeeeee-0001-0001-0002-000000000007'::uuid, 'aaaaaaaa-0001-0001-0001-000000000006'::uuid, 'La Bestia Triple', 'Doble', 2, 5300::numeric, '[{"name":"Huevo","price":400},{"name":"Bacon Extra","price":500}]'::jsonb, 900::numeric, 'Coca-Cola 500ml', 800::numeric, 200::numeric, 11400::numeric),
  ('eeeeeeee-0001-0001-0002-000000000008'::uuid, 'aaaaaaaa-0001-0001-0001-000000000002'::uuid, 'Doble Cheese', 'Simple', 1, 3500::numeric, '[]'::jsonb, 0::numeric, 'Sprite 500ml', 800::numeric, 200::numeric, 4100::numeric),
  ('eeeeeeee-0001-0001-0002-000000000008'::uuid, 'aaaaaaaa-0001-0001-0002-000000000002'::uuid, 'Cheesecake NY', NULL, 1, 1800::numeric, '[]'::jsonb, 0::numeric, NULL, 0::numeric, 0::numeric, 1800::numeric),
  ('eeeeeeee-0001-0001-0002-000000000009'::uuid, 'aaaaaaaa-0001-0001-0001-000000000001'::uuid, 'Clásica Bajonera', 'Simple', 1, 2500::numeric, '[{"name":"Jalapeños","price":200}]'::jsonb, 200::numeric, 'Fanta Naranja 500ml', 800::numeric, 200::numeric, 3300::numeric),
  ('eeeeeeee-0001-0001-0002-000000000009'::uuid, 'aaaaaaaa-0001-0001-0001-000000000003'::uuid, 'Crispy Chicken', 'Simple', 1, 2800::numeric, '[]'::jsonb, 0::numeric, NULL, 0::numeric, 0::numeric, 2800::numeric)
) AS v(order_id, product_id, product_name, variant_name, quantity, unit_price, extras_json, extras_price, beverage_name, beverage_price, combo_discount, line_total)
WHERE NOT EXISTS (
  SELECT 1 FROM order_items oi WHERE oi.order_id = v.order_id AND oi.product_id = v.product_id
);

-- =====================================================
-- TRACKING EVENTS (solo insertar si hay pocos)
-- =====================================================
INSERT INTO tracking_events (session_id, event_type, product_id, metadata, created_at)
SELECT 'sess-test-00' || (gs % 8 + 1)::text, 'product_view', NULL, '{}', now() - (random() * interval '7 days')
FROM generate_series(1, 120) gs
WHERE (SELECT COUNT(*) FROM tracking_events WHERE event_type = 'product_view') < 10;

INSERT INTO tracking_events (session_id, event_type, product_id, metadata, created_at)
SELECT 'sess-test-00' || (gs % 8 + 1)::text, 'modal_open',
  (ARRAY['aaaaaaaa-0001-0001-0001-000000000001','aaaaaaaa-0001-0001-0001-000000000002','aaaaaaaa-0001-0001-0001-000000000004','aaaaaaaa-0001-0001-0001-000000000006']::uuid[])[(gs % 4) + 1],
  '{}', now() - (random() * interval '7 days')
FROM generate_series(1, 80) gs
WHERE (SELECT COUNT(*) FROM tracking_events WHERE event_type = 'modal_open') < 10;

INSERT INTO tracking_events (session_id, event_type, product_id, metadata, created_at)
SELECT 'sess-test-00' || (gs % 8 + 1)::text, 'cart_add',
  (ARRAY['aaaaaaaa-0001-0001-0001-000000000001','aaaaaaaa-0001-0001-0001-000000000002','aaaaaaaa-0001-0001-0001-000000000004','aaaaaaaa-0001-0001-0001-000000000006']::uuid[])[(gs % 4) + 1],
  '{}', now() - (random() * interval '7 days')
FROM generate_series(1, 55) gs
WHERE (SELECT COUNT(*) FROM tracking_events WHERE event_type = 'cart_add') < 10;

INSERT INTO tracking_events (session_id, event_type, product_id, metadata, created_at)
SELECT 'sess-test-00' || (gs % 8 + 1)::text, 'cart_abandon',
  (ARRAY['aaaaaaaa-0001-0001-0001-000000000001','aaaaaaaa-0001-0001-0001-000000000003','aaaaaaaa-0001-0001-0001-000000000005']::uuid[])[(gs % 3) + 1],
  '{}', now() - (random() * interval '7 days')
FROM generate_series(1, 25) gs
WHERE (SELECT COUNT(*) FROM tracking_events WHERE event_type = 'cart_abandon') < 10;

INSERT INTO tracking_events (session_id, event_type, product_id, metadata, created_at)
SELECT 'sess-test-00' || (gs % 8 + 1)::text, 'checkout_start', NULL, '{}', now() - (random() * interval '7 days')
FROM generate_series(1, 35) gs
WHERE (SELECT COUNT(*) FROM tracking_events WHERE event_type = 'checkout_start') < 10;

INSERT INTO tracking_events (session_id, event_type, product_id, metadata, created_at)
SELECT 'sess-test-00' || (gs % 8 + 1)::text, 'order_complete', NULL, '{}', now() - (random() * interval '7 days')
FROM generate_series(1, 18) gs
WHERE (SELECT COUNT(*) FROM tracking_events WHERE event_type = 'order_complete') < 10;
