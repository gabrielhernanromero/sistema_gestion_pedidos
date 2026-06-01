import { createAdminClient } from '@/lib/supabase'
import { NextRequest, NextResponse } from 'next/server'

// Bucket: "facturas" (crear en Supabase Storage → New bucket → nombre: facturas → Public)
const BUCKET = 'facturas'

const ALLOWED_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
const MAX_SIZE_BYTES = 10 * 1024 * 1024 // 10 MB

export async function POST(req: NextRequest) {
  const formData = await req.formData()
  const file = formData.get('file') as File | null

  if (!file) return NextResponse.json({ error: 'No se recibió archivo' }, { status: 400 })

  if (!ALLOWED_TYPES.includes(file.type)) {
    return NextResponse.json({ error: 'Tipo de archivo no permitido. Solo PDF, JPG, PNG o WEBP.' }, { status: 400 })
  }

  if (file.size > MAX_SIZE_BYTES) {
    return NextResponse.json({ error: 'El archivo supera el límite de 10 MB.' }, { status: 400 })
  }

  const ext      = file.name.split('.').pop() ?? 'bin'
  const safeName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`
  const buffer   = Buffer.from(await file.arrayBuffer())
  const supabase = createAdminClient()

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(safeName, buffer, { contentType: file.type, upsert: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const { data: { publicUrl } } = supabase.storage.from(BUCKET).getPublicUrl(safeName)

  return NextResponse.json({ url: publicUrl, name: file.name })
}
