-- =====================================================
-- BAJONERAS BURGER - Seed de Recetas
-- Idempotente: se puede ejecutar varias veces sin error
-- =====================================================

-- ─── Clásica Bajonera ────────────────────────────────────────────────────────
INSERT INTO recipes (product_id, stock_item_id, quantity_needed)
SELECT 'aaaaaaaa-0001-0001-0001-000000000001', id, 1 FROM stock_items WHERE name = 'Pan de hamburguesa' ON CONFLICT DO NOTHING;
INSERT INTO recipes (product_id, stock_item_id, quantity_needed)
SELECT 'aaaaaaaa-0001-0001-0001-000000000001', id, 1 FROM stock_items WHERE name = 'Medallón de carne' ON CONFLICT DO NOTHING;
INSERT INTO recipes (product_id, stock_item_id, quantity_needed)
SELECT 'aaaaaaaa-0001-0001-0001-000000000001', id, 2 FROM stock_items WHERE name = 'Feta de cheddar' ON CONFLICT DO NOTHING;

-- ─── Doble Cheese ────────────────────────────────────────────────────────────
INSERT INTO recipes (product_id, stock_item_id, quantity_needed)
SELECT 'aaaaaaaa-0001-0001-0001-000000000002', id, 1 FROM stock_items WHERE name = 'Pan de hamburguesa' ON CONFLICT DO NOTHING;
INSERT INTO recipes (product_id, stock_item_id, quantity_needed)
SELECT 'aaaaaaaa-0001-0001-0001-000000000002', id, 1 FROM stock_items WHERE name = 'Medallón de carne' ON CONFLICT DO NOTHING;
INSERT INTO recipes (product_id, stock_item_id, quantity_needed)
SELECT 'aaaaaaaa-0001-0001-0001-000000000002', id, 4 FROM stock_items WHERE name = 'Feta de cheddar' ON CONFLICT DO NOTHING;
INSERT INTO recipes (product_id, stock_item_id, quantity_needed)
SELECT 'aaaaaaaa-0001-0001-0001-000000000002', id, 2 FROM stock_items WHERE name = 'Feta de bacon' ON CONFLICT DO NOTHING;

-- ─── Crispy Chicken ──────────────────────────────────────────────────────────
INSERT INTO recipes (product_id, stock_item_id, quantity_needed)
SELECT 'aaaaaaaa-0001-0001-0001-000000000003', id, 1 FROM stock_items WHERE name = 'Pan de hamburguesa' ON CONFLICT DO NOTHING;
INSERT INTO recipes (product_id, stock_item_id, quantity_needed)
SELECT 'aaaaaaaa-0001-0001-0001-000000000003', id, 1 FROM stock_items WHERE name = 'Papas fritas' ON CONFLICT DO NOTHING;

-- ─── Smoky BBQ ───────────────────────────────────────────────────────────────
INSERT INTO recipes (product_id, stock_item_id, quantity_needed)
SELECT 'aaaaaaaa-0001-0001-0001-000000000004', id, 1 FROM stock_items WHERE name = 'Pan de hamburguesa' ON CONFLICT DO NOTHING;
INSERT INTO recipes (product_id, stock_item_id, quantity_needed)
SELECT 'aaaaaaaa-0001-0001-0001-000000000004', id, 1 FROM stock_items WHERE name = 'Medallón de carne' ON CONFLICT DO NOTHING;
INSERT INTO recipes (product_id, stock_item_id, quantity_needed)
SELECT 'aaaaaaaa-0001-0001-0001-000000000004', id, 2 FROM stock_items WHERE name = 'Feta de cheddar' ON CONFLICT DO NOTHING;
INSERT INTO recipes (product_id, stock_item_id, quantity_needed)
SELECT 'aaaaaaaa-0001-0001-0001-000000000004', id, 2 FROM stock_items WHERE name = 'Feta de bacon' ON CONFLICT DO NOTHING;
INSERT INTO recipes (product_id, stock_item_id, quantity_needed)
SELECT 'aaaaaaaa-0001-0001-0001-000000000004', id, 1 FROM stock_items WHERE name = 'Cheddar líquido' ON CONFLICT DO NOTHING;

-- ─── Veggie Power ────────────────────────────────────────────────────────────
INSERT INTO recipes (product_id, stock_item_id, quantity_needed)
SELECT 'aaaaaaaa-0001-0001-0001-000000000005', id, 1 FROM stock_items WHERE name = 'Pan de hamburguesa' ON CONFLICT DO NOTHING;
INSERT INTO recipes (product_id, stock_item_id, quantity_needed)
SELECT 'aaaaaaaa-0001-0001-0001-000000000005', id, 2 FROM stock_items WHERE name = 'Feta de cheddar' ON CONFLICT DO NOTHING;
INSERT INTO recipes (product_id, stock_item_id, quantity_needed)
SELECT 'aaaaaaaa-0001-0001-0001-000000000005', id, 1 FROM stock_items WHERE name = 'Queso crema' ON CONFLICT DO NOTHING;

-- ─── La Bestia Triple ────────────────────────────────────────────────────────
INSERT INTO recipes (product_id, stock_item_id, quantity_needed)
SELECT 'aaaaaaaa-0001-0001-0001-000000000006', id, 1 FROM stock_items WHERE name = 'Pan de hamburguesa' ON CONFLICT DO NOTHING;
INSERT INTO recipes (product_id, stock_item_id, quantity_needed)
SELECT 'aaaaaaaa-0001-0001-0001-000000000006', id, 3 FROM stock_items WHERE name = 'Medallón de carne' ON CONFLICT DO NOTHING;
INSERT INTO recipes (product_id, stock_item_id, quantity_needed)
SELECT 'aaaaaaaa-0001-0001-0001-000000000006', id, 6 FROM stock_items WHERE name = 'Feta de cheddar' ON CONFLICT DO NOTHING;
INSERT INTO recipes (product_id, stock_item_id, quantity_needed)
SELECT 'aaaaaaaa-0001-0001-0001-000000000006', id, 3 FROM stock_items WHERE name = 'Feta de bacon' ON CONFLICT DO NOTHING;
INSERT INTO recipes (product_id, stock_item_id, quantity_needed)
SELECT 'aaaaaaaa-0001-0001-0001-000000000006', id, 1 FROM stock_items WHERE name = 'Cheddar líquido' ON CONFLICT DO NOTHING;

-- ─── Brownie con Helado ──────────────────────────────────────────────────────
INSERT INTO recipes (product_id, stock_item_id, quantity_needed)
SELECT 'aaaaaaaa-0001-0001-0002-000000000001', id, 0.5 FROM stock_items WHERE name = 'Dulce de leche' ON CONFLICT DO NOTHING;
INSERT INTO recipes (product_id, stock_item_id, quantity_needed)
SELECT 'aaaaaaaa-0001-0001-0002-000000000001', id, 0.5 FROM stock_items WHERE name = 'Chocolinas' ON CONFLICT DO NOTHING;

-- ─── Cheesecake NY ───────────────────────────────────────────────────────────
INSERT INTO recipes (product_id, stock_item_id, quantity_needed)
SELECT 'aaaaaaaa-0001-0001-0002-000000000002', id, 0.5 FROM stock_items WHERE name = 'Queso crema' ON CONFLICT DO NOTHING;
INSERT INTO recipes (product_id, stock_item_id, quantity_needed)
SELECT 'aaaaaaaa-0001-0001-0002-000000000002', id, 0.3 FROM stock_items WHERE name = 'Dulce de leche' ON CONFLICT DO NOTHING;

-- ─── Sundae Chocolate ────────────────────────────────────────────────────────
INSERT INTO recipes (product_id, stock_item_id, quantity_needed)
SELECT 'aaaaaaaa-0001-0001-0002-000000000003', id, 0.3 FROM stock_items WHERE name = 'Chocolinas' ON CONFLICT DO NOTHING;
INSERT INTO recipes (product_id, stock_item_id, quantity_needed)
SELECT 'aaaaaaaa-0001-0001-0002-000000000003', id, 0.2 FROM stock_items WHERE name = 'Dulce de leche' ON CONFLICT DO NOTHING;

-- =====================================================
-- Actualizar cantidades de stock (siempre se aplica)
-- =====================================================
UPDATE stock_items SET quantity = 50 WHERE name = 'Pan de hamburguesa';
UPDATE stock_items SET quantity = 60 WHERE name = 'Medallón de carne';
UPDATE stock_items SET quantity = 30 WHERE name = 'Feta de cheddar';
UPDATE stock_items SET quantity = 8  WHERE name = 'Feta de bacon';
UPDATE stock_items SET quantity = 12 WHERE name = 'Cheddar líquido';
UPDATE stock_items SET quantity = 40 WHERE name = 'Papas fritas';
UPDATE stock_items SET quantity = 48 WHERE name = 'Coca-Cola 500ml';
UPDATE stock_items SET quantity = 6  WHERE name = 'Sprite 500ml';
UPDATE stock_items SET quantity = 18 WHERE name = 'Cerveza IPA';
UPDATE stock_items SET quantity = 4  WHERE name = 'Cerveza Roja';
UPDATE stock_items SET quantity = 24 WHERE name = 'Cerveza Rubia';
UPDATE stock_items SET quantity = 10 WHERE name = 'Chocotorta';
UPDATE stock_items SET quantity = 3  WHERE name = 'Chocolinas';
UPDATE stock_items SET quantity = 5  WHERE name = 'Dulce de leche';
UPDATE stock_items SET quantity = 4  WHERE name = 'Queso crema';
