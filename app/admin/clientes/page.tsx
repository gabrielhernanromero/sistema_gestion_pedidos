import { createAdminClient } from '@/lib/supabase'
import ClientsClient from '@/components/admin/ClientsClient'

export const revalidate = 0

async function getData() {
  const supabase = createAdminClient()
  const { data: customers } = await supabase
    .from('customers')
    .select('*')
    .order('total_spent', { ascending: false })
  return { customers: customers ?? [] }
}

export default async function ClientesPage() {
  const data = await getData()
  return <ClientsClient {...data} />
}
