-- =====================================================
-- MIGRACIÓN: Mejoras en order_items
-- 1. Agrega created_at para filtrar por fecha en analytics
-- 2. Agrega dessert_name y dessert_price para persistir postre en pedido
-- Ejecutar después de schema.sql
-- =====================================================

ALTER TABLE order_items
  ADD COLUMN IF NOT EXISTS created_at    timestamptz   DEFAULT now(),
  ADD COLUMN IF NOT EXISTS dessert_name  text,
  ADD COLUMN IF NOT EXISTS dessert_price numeric(10,2) DEFAULT 0;

-- Índice para filtrar order_items por fecha (usado en analytics de ventas)
CREATE INDEX IF NOT EXISTS idx_order_items_created ON order_items(created_at DESC);
