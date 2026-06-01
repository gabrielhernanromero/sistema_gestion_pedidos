import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase'
import type { TrackingEvent } from '@/lib/types'

export async function POST(req: NextRequest) {
  try {
    const body: TrackingEvent = await req.json()

    if (!body.event_type) {
      return NextResponse.json({ error: 'event_type requerido' }, { status: 400 })
    }

    const supabase = createAdminClient()
    await supabase.from('tracking_events').insert({
      session_id: body.session_id,
      event_type: body.event_type,
      product_id: body.product_id ?? null,
      metadata: body.metadata ?? {},
    })

    return NextResponse.json({ ok: true })
  } catch (err) {
    // No bloquear UX por errores de tracking
    console.error('Tracking error:', err)
    return NextResponse.json({ ok: false })
  }
}

export async function GET(req: NextRequest) {
  const supabase = createAdminClient()
  const { searchParams } = new URL(req.url)
  const event_type = searchParams.get('event_type')
  const days = parseInt(searchParams.get('days') ?? '7')

  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString()

  let query = supabase
    .from('tracking_events')
    .select('event_type, product_id, created_at, metadata')
    .gte('created_at', since)
    .order('created_at', { ascending: false })

  if (event_type) query = query.eq('event_type', event_type)

  const { data, error } = await query.limit(500)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}
