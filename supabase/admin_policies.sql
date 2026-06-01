-- =====================================================
-- BAJONERAS BURGER - Admin Policies
-- Ejecutar en Supabase SQL Editor para habilitar
-- todas las operaciones del panel de administración.
--
-- El panel usa el service role key (createAdminClient)
-- que ya bypasea RLS, pero estas políticas son
-- necesarias para operaciones de imagen en storage.
-- =====================================================

-- ── Storage: bucket de imágenes de productos ─────────────────────────────────
-- Crear el bucket si no existe
INSERT INTO storage.buckets (id, name, public)
VALUES ('productos', 'productos', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- Política de lectura pública
DROP POLICY IF EXISTS "public_read_productos" ON storage.objects;
CREATE POLICY "public_read_productos" ON storage.objects
  FOR SELECT USING (bucket_id = 'productos');

-- Política de upload (el service role key lo bypasea, pero por si acaso)
DROP POLICY IF EXISTS "admin_upload_productos" ON storage.objects;
CREATE POLICY "admin_upload_productos" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'productos');

DROP POLICY IF EXISTS "admin_update_productos" ON storage.objects;
CREATE POLICY "admin_update_productos" ON storage.objects
  FOR UPDATE USING (bucket_id = 'productos');

DROP POLICY IF EXISTS "admin_delete_productos" ON storage.objects;
CREATE POLICY "admin_delete_productos" ON storage.objects
  FOR DELETE USING (bucket_id = 'productos');
