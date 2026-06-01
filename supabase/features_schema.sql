-- =====================================================
-- BAJONERAS BURGER - Features Schema
-- Ejecutar DESPUES de schema.sql
-- Idempotente: se puede ejecutar varias veces
-- =====================================================

-- Tabla de configuración del negocio (key-value)
CREATE TABLE IF NOT EXISTS settings (
  key        text PRIMARY KEY,
  value      text NOT NULL DEFAULT '',
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "allow_all_settings" ON settings;
CREATE POLICY "allow_all_settings" ON settings FOR ALL USING (true) WITH CHECK (true);

-- Valores por defecto
INSERT INTO settings (key, value) VALUES
  ('is_open',                      'true'),
  ('whatsapp_number',              ''),
  ('delivery_cost',                '500'),
  ('min_order',                    '2000'),
  ('closing_message',              'Estamos cerrados por ahora. ¡Volvemos pronto!'),
  ('beverage_combo_discount_pct',  '20'),
  ('dessert_combo_discount_pct',   '15')
ON CONFLICT (key) DO NOTHING;

-- Política UPDATE para orders (necesaria para status updates desde el cliente)
DROP POLICY IF EXISTS "allow_update_orders" ON orders;
CREATE POLICY "allow_update_orders" ON orders FOR UPDATE USING (true) WITH CHECK (true);
