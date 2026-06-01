-- =====================================================
-- BAJONERAS BURGER - Schema de Compras
-- Ejecutar DESPUES de stock_schema.sql
-- =====================================================

-- Cabecera de cada compra/gasto
CREATE TABLE IF NOT EXISTS purchases (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  supplier    text,                                 -- proveedor
  date        date NOT NULL DEFAULT CURRENT_DATE,
  total       numeric(10,2) NOT NULL DEFAULT 0,
  notes       text,
  invoice_url text,                                 -- URL de factura
  created_at  timestamptz DEFAULT now()
);

-- Ítems de cada compra (líneas)
CREATE TABLE IF NOT EXISTS purchase_items (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  purchase_id     uuid NOT NULL REFERENCES purchases(id) ON DELETE CASCADE,
  stock_item_id   uuid REFERENCES stock_items(id) ON DELETE SET NULL,
  product_name    text NOT NULL,        -- nombre denormalizado para historial
  quantity        numeric(10,3) NOT NULL,
  unit_cost       numeric(10,2) NOT NULL,
  created_at      timestamptz DEFAULT now()
);

-- RLS
ALTER TABLE purchases      ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "allow_all_purchases"      ON purchases;
DROP POLICY IF EXISTS "allow_all_purchase_items" ON purchase_items;

CREATE POLICY "allow_all_purchases"       ON purchases      FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "allow_all_purchase_items"  ON purchase_items FOR ALL USING (true) WITH CHECK (true);

-- =====================================================
-- STORAGE — Bucket para facturas
-- Hacer esto manualmente en el dashboard de Supabase:
--   Storage → New bucket → nombre: "facturas" → Public: ON
-- =====================================================
