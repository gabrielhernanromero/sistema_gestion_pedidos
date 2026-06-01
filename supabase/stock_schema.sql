-- =====================================================
-- BAJONERAS BURGER - Stock & Recetas
-- Ejecutar DESPUES del schema.sql principal
-- Idempotente: se puede ejecutar varias veces sin error
-- =====================================================

CREATE TABLE IF NOT EXISTS stock_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  quantity numeric(10,2) DEFAULT 0,
  unit text DEFAULT 'unidad',
  cost_per_unit numeric(10,2) DEFAULT 0,
  min_quantity numeric(10,2) DEFAULT 5,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS recipes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid REFERENCES products(id) ON DELETE CASCADE,
  stock_item_id uuid REFERENCES stock_items(id) ON DELETE CASCADE,
  quantity_needed numeric(10,2) NOT NULL DEFAULT 1,
  UNIQUE(product_id, stock_item_id)
);

DROP TRIGGER IF EXISTS trg_stock_items_updated ON stock_items;
CREATE TRIGGER trg_stock_items_updated BEFORE UPDATE ON stock_items
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- RLS
ALTER TABLE stock_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE recipes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "allow_all_stock_items" ON stock_items;
DROP POLICY IF EXISTS "allow_all_recipes"     ON recipes;

CREATE POLICY "allow_all_stock_items" ON stock_items FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "allow_all_recipes"     ON recipes     FOR ALL USING (true) WITH CHECK (true);

-- =====================================================
-- SEED - Ingredientes iniciales
-- =====================================================
INSERT INTO stock_items (name, quantity, unit, cost_per_unit, min_quantity) VALUES
  ('Pan de hamburguesa',   50,  'unidad',    150,  10),
  ('Medallón de carne',    60,  'unidad',    400,  10),
  ('Feta de cheddar',      120, 'unidad',    80,   20),
  ('Feta de bacon',        100, 'unidad',    120,  20),
  ('Cheddar líquido',      30,  'porciones', 60,   5),
  ('Papas fritas',         40,  'porciones', 200,  10),
  ('Coca-Cola 500ml',      48,  'unidad',    300,  12),
  ('Sprite 500ml',         24,  'unidad',    300,  6),
  ('Cerveza IPA',          18,  'unidad',    600,  6),
  ('Cerveza Roja',         18,  'unidad',    600,  6),
  ('Cerveza Rubia',        24,  'unidad',    500,  6),
  ('Chocotorta',           10,  'unidad',    800,  3),
  ('Chocolinas',           5,   'paquetes',  500,  2),
  ('Dulce de leche',       8,   'kg',        900,  2),
  ('Queso crema',          6,   'kg',        700,  2)
ON CONFLICT DO NOTHING;
