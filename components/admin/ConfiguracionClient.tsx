'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { Save, Phone, Truck, ShoppingBag, MessageSquare, Power, Loader2, Percent } from 'lucide-react'

interface Settings {
  is_open:                     string
  whatsapp_number:             string
  delivery_cost:               string
  min_order:                   string
  closing_message:             string
  beverage_combo_discount_pct: string
  dessert_combo_discount_pct:  string
}

export default function ConfiguracionClient({ initial }: { initial: Settings }) {
  const [form,   setForm]   = useState(initial)
  const [saving, setSaving] = useState<string | null>(null)

  const update = (key: keyof Settings, value: string) => setForm(f => ({ ...f, [key]: value }))

  const save = async (key: keyof Settings) => {
    setSaving(key)
    const res = await fetch('/api/admin/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key, value: form[key] }),
    })
    if (res.ok) toast.success('Guardado')
    else toast.error('Error al guardar')
    setSaving(null)
  }

  const isOpen = form.is_open === 'true'

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-white text-2xl font-black">Configuración</h1>
        <p className="text-gray-500 text-sm mt-1">Ajustes generales del negocio</p>
      </div>

      {/* Estado del negocio */}
      <div className="bg-[#111] border border-[#2a2a2a] rounded-2xl p-6 space-y-4">
        <h2 className="text-white font-bold flex items-center gap-2"><Power size={18} className="text-amber-400" />Estado del negocio</h2>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-gray-300 text-sm font-medium">Recibir pedidos</p>
            <p className="text-gray-500 text-xs">Cuando está cerrado, el menú público muestra el mensaje de cierre</p>
          </div>
          <button
            onClick={() => { update('is_open', isOpen ? 'false' : 'true'); save('is_open') }}
            className={`relative w-12 h-6 rounded-full transition-colors ${isOpen ? 'bg-green-500' : 'bg-[#2a2a2a]'}`}
          >
            <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${isOpen ? 'translate-x-7' : 'translate-x-1'}`} />
          </button>
        </div>

        <div className="space-y-2">
          <label className="text-gray-400 text-xs font-medium flex items-center gap-1"><MessageSquare size={12} />Mensaje de cierre</label>
          <div className="flex gap-2">
            <input
              type="text"
              value={form.closing_message}
              onChange={e => update('closing_message', e.target.value)}
              className="flex-1 bg-[#0a0a0a] border border-[#2a2a2a] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-amber-400/50"
            />
            <button
              onClick={() => save('closing_message')}
              disabled={saving === 'closing_message'}
              className="px-3 py-2 bg-amber-400 text-black rounded-xl hover:bg-amber-300 transition-colors disabled:opacity-50"
            >
              {saving === 'closing_message' ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            </button>
          </div>
        </div>
      </div>

      {/* WhatsApp */}
      <div className="bg-[#111] border border-[#2a2a2a] rounded-2xl p-6 space-y-4">
        <h2 className="text-white font-bold flex items-center gap-2"><Phone size={18} className="text-green-400" />WhatsApp del negocio</h2>
        <p className="text-gray-500 text-xs">Número para que los clientes puedan contactarte. Formato: 5491112345678</p>
        <div className="flex gap-2">
          <input
            type="text"
            value={form.whatsapp_number}
            onChange={e => update('whatsapp_number', e.target.value)}
            placeholder="5491112345678"
            className="flex-1 bg-[#0a0a0a] border border-[#2a2a2a] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-amber-400/50 placeholder:text-gray-600"
          />
          <button
            onClick={() => save('whatsapp_number')}
            disabled={saving === 'whatsapp_number'}
            className="px-3 py-2 bg-amber-400 text-black rounded-xl hover:bg-amber-300 transition-colors disabled:opacity-50"
          >
            {saving === 'whatsapp_number' ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
          </button>
        </div>
      </div>

      {/* Descuentos combo */}
      <div className="bg-[#111] border border-[#2a2a2a] rounded-2xl p-6 space-y-4">
        <div>
          <h2 className="text-white font-bold flex items-center gap-2"><Percent size={18} className="text-amber-400" />Descuentos combo</h2>
          <p className="text-gray-500 text-xs mt-1">Porcentaje de descuento aplicado cuando el cliente agrega estos items junto con su hamburguesa</p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-gray-400 text-xs font-medium flex items-center gap-1">
              🥤 Descuento bebida combo (%)
            </label>
            <div className="flex gap-2">
              <input
                type="number"
                min="0"
                max="100"
                value={form.beverage_combo_discount_pct}
                onChange={e => update('beverage_combo_discount_pct', e.target.value)}
                className="flex-1 bg-[#0a0a0a] border border-[#2a2a2a] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-amber-400/50"
              />
              <button
                onClick={() => save('beverage_combo_discount_pct')}
                disabled={saving === 'beverage_combo_discount_pct'}
                className="px-3 py-2 bg-amber-400 text-black rounded-xl hover:bg-amber-300 transition-colors disabled:opacity-50"
              >
                {saving === 'beverage_combo_discount_pct' ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
              </button>
            </div>
            <p className="text-gray-600 text-xs">
              Ej: 20% → bebida de $1000 cuesta $800 en combo
            </p>
          </div>

          <div className="space-y-2">
            <label className="text-gray-400 text-xs font-medium flex items-center gap-1">
              🍮 Descuento postre combo (%)
            </label>
            <div className="flex gap-2">
              <input
                type="number"
                min="0"
                max="100"
                value={form.dessert_combo_discount_pct}
                onChange={e => update('dessert_combo_discount_pct', e.target.value)}
                className="flex-1 bg-[#0a0a0a] border border-[#2a2a2a] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-amber-400/50"
              />
              <button
                onClick={() => save('dessert_combo_discount_pct')}
                disabled={saving === 'dessert_combo_discount_pct'}
                className="px-3 py-2 bg-amber-400 text-black rounded-xl hover:bg-amber-300 transition-colors disabled:opacity-50"
              >
                {saving === 'dessert_combo_discount_pct' ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
              </button>
            </div>
            <p className="text-gray-600 text-xs">
              Ej: 15% → postre de $1000 cuesta $850 en combo
            </p>
          </div>
        </div>
      </div>

      {/* Envío y mínimo */}
      <div className="bg-[#111] border border-[#2a2a2a] rounded-2xl p-6 space-y-4">
        <h2 className="text-white font-bold flex items-center gap-2"><Truck size={18} className="text-blue-400" />Delivery</h2>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-gray-400 text-xs font-medium flex items-center gap-1"><Truck size={12} />Costo de envío ($)</label>
            <div className="flex gap-2">
              <input
                type="number"
                value={form.delivery_cost}
                onChange={e => update('delivery_cost', e.target.value)}
                className="flex-1 bg-[#0a0a0a] border border-[#2a2a2a] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-amber-400/50"
              />
              <button
                onClick={() => save('delivery_cost')}
                disabled={saving === 'delivery_cost'}
                className="px-3 py-2 bg-amber-400 text-black rounded-xl hover:bg-amber-300 transition-colors disabled:opacity-50"
              >
                {saving === 'delivery_cost' ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-gray-400 text-xs font-medium flex items-center gap-1"><ShoppingBag size={12} />Pedido mínimo ($)</label>
            <div className="flex gap-2">
              <input
                type="number"
                value={form.min_order}
                onChange={e => update('min_order', e.target.value)}
                className="flex-1 bg-[#0a0a0a] border border-[#2a2a2a] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-amber-400/50"
              />
              <button
                onClick={() => save('min_order')}
                disabled={saving === 'min_order'}
                className="px-3 py-2 bg-amber-400 text-black rounded-xl hover:bg-amber-300 transition-colors disabled:opacity-50"
              >
                {saving === 'min_order' ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
