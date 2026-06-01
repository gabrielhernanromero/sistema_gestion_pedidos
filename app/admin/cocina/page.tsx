import { createAdminClient } from '@/lib/supabase'
import CocinaClient from '@/components/admin/CocinaClient'
import type { Order } from '@/lib/types'

export const revalidate = 0

export default async function CocinaPage() {
  const supabase = createAdminClient()

  const { data } = await supabase
    .from('orders')
    .select('*, order_items(*)')
    .in('status', ['pending', 'confirmed', 'preparing'])
    .order('created_at', { ascending: true })

  return <CocinaClient initial={(data ?? []) as Order[]} />
}
