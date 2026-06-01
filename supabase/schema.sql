-- =====================================================
-- BAJONERAS BURGER - Supabase Schema
-- Idempotente: se puede ejecutar varias veces sin error
-- =====================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =====================================================
-- TABLAS
-- =====================================================
CREATE TABLE IF NOT EXISTS categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  icon text,
  sort_order int DEFAULT 0,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid REFERENCES categories(id) ON DELETE SET NULL,
  name text NOT NULL,
  description text,
  image_url text,
  base_price numeric(10,2) NOT NULL,
  cost_price numeric(10,2) DEFAULT 0,
  stock int DEFAULT -1,
  is_featured boolean DEFAULT false,
  is_combo boolean DEFAULT false,
  is_active boolean DEFAULT true,
  sort_order int DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS product_variants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid REFERENCES products(id) ON DELETE CASCADE,
  name text NOT NULL,
  price_adjustment numeric(10,2) DEFAULT 0,
  sort_order int DEFAULT 0
);

CREATE TABLE IF NOT EXISTS extras (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  price numeric(10,2) NOT NULL DEFAULT 0,
  category text DEFAULT 'topping',
  is_active boolean DEFAULT true
);

CREATE TABLE IF NOT EXISTS product_extras (
  product_id uuid REFERENCES products(id) ON DELETE CASCADE,
  extra_id uuid REFERENCES extras(id) ON DELETE CASCADE,
  PRIMARY KEY (product_id, extra_id)
);

CREATE TABLE IF NOT EXISTS combos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  image_url text,
  combo_discount numeric(10,2) DEFAULT 0,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS combo_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  combo_id uuid REFERENCES combos(id) ON DELETE CASCADE,
  product_id uuid REFERENCES products(id),
  quantity int DEFAULT 1,
  sort_order int DEFAULT 0
);

CREATE TABLE IF NOT EXISTS beverages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  price numeric(10,2) NOT NULL,
  combo_price numeric(10,2),
  image_url text,
  is_active boolean DEFAULT true
);

CREATE TABLE IF NOT EXISTS customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  phone text,
  address text,
  between_streets text,
  building text,
  order_count int DEFAULT 0,
  total_spent numeric(10,2) DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid REFERENCES customers(id) ON DELETE SET NULL,
  customer_name text NOT NULL,
  address text NOT NULL,
  between_streets text,
  building text,
  phone text,
  payment_method text NOT NULL CHECK (payment_method IN ('efectivo', 'transferencia')),
  cash_amount numeric(10,2),
  subtotal numeric(10,2) NOT NULL,
  discount_total numeric(10,2) DEFAULT 0,
  total numeric(10,2) NOT NULL,
  status text DEFAULT 'pending' CHECK (status IN ('pending','confirmed','preparing','ready','delivered','cancelled')),
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid REFERENCES orders(id) ON DELETE CASCADE,
  product_id uuid REFERENCES products(id) ON DELETE SET NULL,
  product_name text NOT NULL,
  variant_name text,
  quantity int DEFAULT 1,
  unit_price numeric(10,2) NOT NULL,
  extras_json jsonb DEFAULT '[]',
  extras_price numeric(10,2) DEFAULT 0,
  beverage_name text,
  beverage_price numeric(10,2) DEFAULT 0,
  combo_discount numeric(10,2) DEFAULT 0,
  line_total numeric(10,2) NOT NULL
);

CREATE TABLE IF NOT EXISTS tracking_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id text,
  event_type text NOT NULL,
  product_id uuid REFERENCES products(id) ON DELETE SET NULL,
  metadata jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);

-- =====================================================
-- INDEXES (IF NOT EXISTS)
-- =====================================================
CREATE INDEX IF NOT EXISTS idx_products_category    ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_featured    ON products(is_featured) WHERE is_featured = true;
CREATE INDEX IF NOT EXISTS idx_orders_status        ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created       ON orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_tracking_session     ON tracking_events(session_id);
CREATE INDEX IF NOT EXISTS idx_tracking_event_type  ON tracking_events(event_type);
CREATE INDEX IF NOT EXISTS idx_order_items_order    ON order_items(order_id);

-- =====================================================
-- TRIGGERS (OR REPLACE para que no falle si ya existe)
-- =====================================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_products_updated  ON products;
DROP TRIGGER IF EXISTS trg_orders_updated    ON orders;
DROP TRIGGER IF EXISTS trg_customers_updated ON customers;

CREATE TRIGGER trg_products_updated  BEFORE UPDATE ON products  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_orders_updated    BEFORE UPDATE ON orders    FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_customers_updated BEFORE UPDATE ON customers FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- =====================================================
-- ROW LEVEL SECURITY
-- =====================================================
ALTER TABLE categories      ENABLE ROW LEVEL SECURITY;
ALTER TABLE products        ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE extras          ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_extras  ENABLE ROW LEVEL SECURITY;
ALTER TABLE combos          ENABLE ROW LEVEL SECURITY;
ALTER TABLE combo_items     ENABLE ROW LEVEL SECURITY;
ALTER TABLE beverages       ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers       ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders          ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items     ENABLE ROW LEVEL SECURITY;
ALTER TABLE tracking_events ENABLE ROW LEVEL SECURITY;

-- Drop policies antes de recrear (idempotente)
DROP POLICY IF EXISTS "public_read_categories"   ON categories;
DROP POLICY IF EXISTS "public_read_products"     ON products;
DROP POLICY IF EXISTS "public_read_variants"     ON product_variants;
DROP POLICY IF EXISTS "public_read_extras"       ON extras;
DROP POLICY IF EXISTS "public_read_product_extras" ON product_extras;
DROP POLICY IF EXISTS "public_read_combos"       ON combos;
DROP POLICY IF EXISTS "public_read_combo_items"  ON combo_items;
DROP POLICY IF EXISTS "public_read_beverages"    ON beverages;
DROP POLICY IF EXISTS "anon_insert_orders"       ON orders;
DROP POLICY IF EXISTS "anon_insert_order_items"  ON order_items;
DROP POLICY IF EXISTS "anon_insert_customers"    ON customers;
DROP POLICY IF EXISTS "anon_insert_tracking"     ON tracking_events;
DROP POLICY IF EXISTS "anon_read_own_orders"     ON orders;

CREATE POLICY "public_read_categories"    ON categories      FOR SELECT USING (is_active = true);
CREATE POLICY "public_read_products"      ON products        FOR SELECT USING (is_active = true);
CREATE POLICY "public_read_variants"      ON product_variants FOR SELECT USING (true);
CREATE POLICY "public_read_extras"        ON extras          FOR SELECT USING (is_active = true);
CREATE POLICY "public_read_product_extras" ON product_extras  FOR SELECT USING (true);
CREATE POLICY "public_read_combos"        ON combos          FOR SELECT USING (is_active = true);
CREATE POLICY "public_read_combo_items"   ON combo_items     FOR SELECT USING (true);
CREATE POLICY "public_read_beverages"     ON beverages       FOR SELECT USING (is_active = true);
CREATE POLICY "anon_insert_orders"        ON orders          FOR INSERT WITH CHECK (true);
CREATE POLICY "anon_insert_order_items"   ON order_items     FOR INSERT WITH CHECK (true);
CREATE POLICY "anon_insert_customers"     ON customers       FOR INSERT WITH CHECK (true);
CREATE POLICY "anon_insert_tracking"      ON tracking_events FOR INSERT WITH CHECK (true);
CREATE POLICY "anon_read_own_orders"      ON orders          FOR SELECT USING (true);

-- =====================================================
-- SEED DATA (INSERT IF NOT EXISTS via ON CONFLICT DO NOTHING)
-- =====================================================
INSERT INTO categories (name, slug, icon, sort_order) VALUES
  ('Hamburguesas', 'hamburguesas', 'burger', 1),
  ('Postres', 'postres', 'cake', 2),
  ('Bebidas', 'bebidas', 'cup', 3)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO extras (name, price, category) VALUES
  ('Bacon Extra', 500, 'topping'),
  ('Queso Extra', 300, 'topping'),
  ('Cebolla Caramelizada', 300, 'topping'),
  ('Jalapeños', 200, 'topping'),
  ('Huevo', 400, 'topping'),
  ('Papas Fritas', 600, 'papa'),
  ('Papas con Cheddar', 900, 'papa'),
  ('Papas con Bacon y Cheddar', 1200, 'papa')
ON CONFLICT DO NOTHING;

INSERT INTO beverages (name, price, combo_price) VALUES
  ('Coca-Cola 500ml', 1000, 800),
  ('Sprite 500ml', 1000, 800),
  ('Fanta Naranja 500ml', 1000, 800),
  ('Agua Mineral', 700, 600),
  ('Jugo de Naranja', 1200, 900),
  ('Cerveza Artesanal', 1800, 1500)
ON CONFLICT DO NOTHING;
