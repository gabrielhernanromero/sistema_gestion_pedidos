-- =====================================================
-- MIGRACIÓN: Extras integrados al inventario
-- Los stock_items ahora pueden ser marcados como "extra"
-- disponible para que el cliente agregue al pedido.
-- Ejecutar después de stock_schema.sql
-- =====================================================

-- 1. Agregar columnas is_extra y extra_price a stock_items
ALTER TABLE stock_items
  ADD COLUMN IF NOT EXISTS is_extra boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS extra_price numeric(10,2) DEFAULT 0;

-- 2. Migrar extras existentes a stock_items (si los hay)
INSERT INTO stock_items (name, is_extra, extra_price, quantity, unit, cost_per_unit, min_quantity)
SELECT
  e.name,
  true,
  e.price,
  0,
  'unidad',
  0,
  0
FROM extras e
WHERE NOT EXISTS (
  SELECT 1 FROM stock_items si
  WHERE lower(si.name) = lower(e.name)
)
ON CONFLICT DO NOTHING;

-- Marcar como is_extra los stock_items que tengan nombre igual a algún extra
UPDATE stock_items si
SET is_extra = true, extra_price = e.price
FROM extras e
WHERE lower(si.name) = lower(e.name)
  AND si.is_extra = false;

-- 3. Reemplazar tabla product_extras para que referencie stock_items
DROP TABLE IF EXISTS product_extras;

CREATE TABLE IF NOT EXISTS product_extras (
  product_id   uuid REFERENCES products(id) ON DELETE CASCADE,
  stock_item_id uuid REFERENCES stock_items(id) ON DELETE CASCADE,
  PRIMARY KEY (product_id, stock_item_id)
);

ALTER TABLE product_extras ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "allow_all_product_extras" ON product_extras;
CREATE POLICY "allow_all_product_extras" ON product_extras
  FOR ALL USING (true) WITH CHECK (true);
