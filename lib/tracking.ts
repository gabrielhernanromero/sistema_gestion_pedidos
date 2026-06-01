import type { TrackingEventType } from './types'

// Genera o recupera session_id del navegador
function getSessionId(): string {
  if (typeof window === 'undefined') return 'ssr'
  let id = sessionStorage.getItem('bj_session')
  if (!id) {
    id = crypto.randomUUID()
    sessionStorage.setItem('bj_session', id)
  }
  return id
}

export async function track(
  event_type: TrackingEventType,
  product_id?: string,
  metadata?: Record<string, unknown>
) {
  try {
    await fetch('/api/tracking', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        session_id: getSessionId(),
        event_type,
        product_id,
        metadata,
      }),
    })
  } catch {
    // silent - no bloquear UX por analytics
  }
}
