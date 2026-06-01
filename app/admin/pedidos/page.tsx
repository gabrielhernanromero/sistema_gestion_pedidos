import { createAdminClient } from '@/lib/supabase'
import OrdersClient from '@/components/admin/OrdersClient'

export const revalidate = 0

async function getData() {
  const supabase = createAdminClient()
  const { data: orders } = await supabase
    .from('orders')
    .select('*, order_items(*)')
    .order('created_at', { ascending: false })
    .limit(100)
  return { orders: orders ?? [] }
}

export default async function PedidosPage() {
  const data = await getData()
  return <OrdersClient {...data} />
}
