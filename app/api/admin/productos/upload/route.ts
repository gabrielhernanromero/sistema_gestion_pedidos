import { createAdminClient } from '@/lib/supabase'
import { NextRequest, NextResponse } from 'next/server'

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
const MAX_MB  = 5

export async function POST(req: NextRequest) {
  const form = await req.formData()
  const file = form.get('file') as File | null

  if (!file) return NextResponse.json({ error: 'No file' }, { status: 400 })
  if (!ALLOWED.includes(file.type)) return NextResponse.json({ error: 'Tipo no permitido' }, { status: 400 })
  if (file.size > MAX_MB * 1024 * 1024) return NextResponse.json({ error: `Máximo ${MAX_MB}MB` }, { status: 400 })

  const supabase = createAdminClient()
  const ext  = file.name.split('.').pop()
  const path = `${Date.now()}.${ext}`

  const { error } = await supabase.storage
    .from('productos')
    .upload(path, file, { upsert: true, contentType: file.type })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const { data } = supabase.storage.from('productos').getPublicUrl(path)
  return NextResponse.json({ url: data.publicUrl })
}
