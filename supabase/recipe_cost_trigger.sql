-- =====================================================
-- BAJONERAS BURGER - Trigger: Receta → cost_price del producto
-- Ejecutar DESPUES de stock_schema.sql
--
-- Cada vez que se INSERT/UPDATE/DELETE una línea de receta,
-- se recalcula automáticamente el cost_price del producto.
-- =====================================================

CREATE OR REPLACE FUNCTION fn_update_product_cost()
RETURNS TRIGGER AS $$
DECLARE
  v_product_id uuid;
  v_new_cost   numeric(10,2);
BEGIN
  -- Determinar qué producto recalcular
  IF TG_OP = 'DELETE' THEN
    v_product_id := OLD.product_id;
  ELSE
    v_product_id := NEW.product_id;
  END IF;

  -- Sumar cost_per_unit × quantity_needed de todos los ingredientes
  SELECT COALESCE(SUM(r.quantity_needed * s.cost_per_unit), 0)
    INTO v_new_cost
    FROM recipes r
    JOIN stock_items s ON s.id = r.stock_item_id
   WHERE r.product_id = v_product_id;

  -- Actualizar el cost_price del producto
  UPDATE products
     SET cost_price  = v_new_cost,
         updated_at  = now()
   WHERE id = v_product_id;

  -- Si se cambió de producto (UPDATE que mueve un ingrediente a otro producto)
  IF TG_OP = 'UPDATE' AND OLD.product_id IS DISTINCT FROM NEW.product_id THEN
    SELECT COALESCE(SUM(r.quantity_needed * s.cost_per_unit), 0)
      INTO v_new_cost
      FROM recipes r
      JOIN stock_items s ON s.id = r.stock_item_id
     WHERE r.product_id = OLD.product_id;

    UPDATE products
       SET cost_price  = v_new_cost,
           updated_at  = now()
     WHERE id = OLD.product_id;
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Trigger: se dispara con cada cambio en la tabla recipes
DROP TRIGGER IF EXISTS trg_recipe_update_cost ON recipes;

CREATE TRIGGER trg_recipe_update_cost
  AFTER INSERT OR UPDATE OR DELETE ON recipes
  FOR EACH ROW
  EXECUTE FUNCTION fn_update_product_cost();

-- =====================================================
-- También recalcular cuando cambia cost_per_unit de un stock_item
-- =====================================================
CREATE OR REPLACE FUNCTION fn_stock_cost_changed()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.cost_per_unit IS DISTINCT FROM NEW.cost_per_unit THEN
    UPDATE products p
       SET cost_price = sub.total_cost,
           updated_at = now()
      FROM (
        SELECT r.product_id,
               COALESCE(SUM(r.quantity_needed * s.cost_per_unit), 0) AS total_cost
          FROM recipes r
          JOIN stock_items s ON s.id = r.stock_item_id
         WHERE r.product_id IN (
           SELECT product_id FROM recipes WHERE stock_item_id = NEW.id
         )
         GROUP BY r.product_id
      ) sub
     WHERE p.id = sub.product_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_stock_cost_changed ON stock_items;

CREATE TRIGGER trg_stock_cost_changed
  AFTER UPDATE ON stock_items
  FOR EACH ROW
  EXECUTE FUNCTION fn_stock_cost_changed();
