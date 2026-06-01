import { createAdminClient } from '@/lib/supabase'
import ConfiguracionClient from '@/components/admin/ConfiguracionClient'

export const revalidate = 0

const DEFAULTS = {
  is_open:                      'true',
  whatsapp_number:              '',
  delivery_cost:                '500',
  min_order:                    '2000',
  closing_message:              'Estamos cerrados. ¡Volvemos pronto!',
  beverage_combo_discount_pct:  '20',
  dessert_combo_discount_pct:   '15',
}

export default async function ConfiguracionPage() {
  const supabase = createAdminClient()
  const { data } = await supabase.from('settings').select('key, value')
  const settings = { ...DEFAULTS, ...Object.fromEntries((data ?? []).map(s => [s.key, s.value])) }

  return <ConfiguracionClient initial={settings as Parameters<typeof ConfiguracionClient>[0]['initial']} />
}
