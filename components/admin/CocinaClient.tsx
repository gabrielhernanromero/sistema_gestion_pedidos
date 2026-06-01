'use client'

import { useState, useEffect } from 'react'
import type { Order } from '@/lib/types'
import { supabase } from '@/lib/supabase'
import { Clock, ChefHat, CheckCircle2, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'

const ACTIVE = ['pending', 'confirmed', 'preparing'] as const

const STATUS_LABEL: Record<string, string>  = { pending: 'Pendiente', confirmed: 'Confirmado', preparing: 'Preparando' }
const STATUS_COLOR: Record<string, string>  = {
  pending:   'border-yellow-400 bg-yellow-400/10 text-yellow-400',
  confirmed: 'border-blue-400   bg-blue-400/10   text-blue-400',
  preparing: 'border-orange-400 bg-orange-400/10 text-orange-400',
}
const NEXT_STATUS: Record<string, string>       = { pending: 'confirmed', confirmed: 'preparing', preparing: 'ready' }
const NEXT_LABEL:  Record<string, string>       = { pending: 'Confirmar', confirmed: 'Preparando', preparing: '✓ Listo' }
const NEXT_COLOR:  Record<string, string>       = {
  pending:   'bg-blue-500   hover:bg-blue-400',
  confirmed: 'bg-orange-500 hover:bg-orange-400',
  preparing: 'bg-green-500  hover:bg-green-400',
}

function elapsed(created_at: string) {
  const mins = Math.floor((Date.now() - new Date(created_at).getTime()) / 60000)
  if (mins < 1) return '< 1 min'
  if (mins === 1) return '1 min'
  return `${mins} min`
}

export default function CocinaClient({ initial }: { initial: Order[] }) {
  const [orders,   setOrders]   = useState(initial)
  const [updating, setUpdating] = useState<string | null>(null)
  const [tick,     setTick]     = useState(0)   // para re-renderizar el tiempo transcurrido

  // Tick cada 30s para actualizar "X min"
  useEffect(() => {
    const id = setInterval(() => setTick(t => t + 1), 30_000)
    return () => clearInterval(id)
  }, [])

  // Realtime: refetch cuando cambia algo en orders
  useEffect(() => {
    const channel = supabase
      .channel('cocina-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, fetchOrders)
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [])

  const fetchOrders = async () => {
    const { data } = await supabase
      .from('orders')
      .select('*, order_items(*)')
      .in('status', ACTIVE)
      .order('created_at', { ascending: true })
    if (data) setOrders(data as Order[])
  }

  const advance = async (id: string, nextStatus: string) => {
    setUpdating(id)
    try {
      const res = await fetch('/api/orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: nextStatus }),
      })
      if (!res.ok) { toast.error('Error al actualizar pedido'); return }
      if (nextStatus === 'ready') {
        setOrders(prev => prev.filter(o => o.id !== id))
      } else {
        setOrders(prev => prev.map(o => o.id === id ? { ...o, status: nextStatus as Order['status'] } : o))
      }
    } catch {
      toast.error('Error de conexión')
    } finally {
      setUpdating(null)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-white text-2xl font-black flex items-center gap-2">
            <ChefHat size={24} className="text-amber-400" />
            Vista de Cocina
          </h1>
          <p className="text-gray-500 text-sm mt-0.5">{orders.length} pedidos activos · actualización en tiempo real</p>
        </div>
        <button
          onClick={fetchOrders}
          className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#1a1a1a] border border-[#2a2a2a] text-gray-400 hover:text-white text-sm transition-colors"
        >
          <RefreshCw size={14} />
          Refrescar
        </button>
      </div>

      {orders.length === 0 ? (
        <div className="text-center py-24">
          <ChefHat size={48} className="mx-auto text-gray-700 mb-4" />
          <p className="text-gray-500 text-lg font-medium">No hay pedidos activos</p>
          <p className="text-gray-600 text-sm mt-1">Los nuevos pedidos aparecen aquí automáticamente</p>
        </div>
      ) : (
        <div className="grid gap-4 grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
          {orders.map(order => {
            const mins = Math.floor((Date.now() - new Date(order.created_at).getTime()) / 60000)
            const isUrgent = mins >= 20
            return (
              <div
                key={order.id}
                className={`border-2 rounded-2xl p-5 flex flex-col gap-4 transition-all ${STATUS_COLOR[order.status]} ${
                  isUrgent ? 'ring-2 ring-red-500 ring-offset-2 ring-offset-[#0a0a0a]' : ''
                }`}
              >
                {/* Header */}
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-white font-black text-lg leading-tight">{order.customer_name}</p>
                    <p className="text-gray-400 text-xs mt-0.5 truncate">{order.address}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className={`text-xs px-2 py-1 rounded-full border font-medium ${STATUS_COLOR[order.status]}`}>
                      {STATUS_LABEL[order.status]}
                    </span>
                    <div className={`flex items-center gap-1 mt-1 justify-end text-xs ${isUrgent ? 'text-red-400 font-bold' : 'text-gray-500'}`}>
                      <Clock size={10} />
                      {elapsed(order.created_at)}
                      {isUrgent && ' ⚠'}
                    </div>
                  </div>
                </div>

                {/* Items */}
                <div className="space-y-2 flex-1">
                  {order.order_items?.map(item => (
                    <div key={item.id} className="bg-black/20 rounded-xl p-3">
                      <p className="text-white font-bold text-sm">
                        <span className="text-amber-400">{item.quantity}x</span>{' '}
                        {item.product_name}
                        {item.variant_name && <span className="text-gray-400 font-normal"> · {item.variant_name}</span>}
                      </p>
                      {item.extras_json?.length > 0 && (
                        <p className="text-gray-400 text-xs mt-1">+ {item.extras_json.map(e => e.name).join(', ')}</p>
                      )}
                      {item.beverage_name && (
                        <p className="text-gray-400 text-xs">🥤 {item.beverage_name}</p>
                      )}
                    </div>
                  ))}
                </div>

                {/* Nota */}
                {order.notes && (
                  <div className="bg-yellow-400/10 border border-yellow-400/30 rounded-xl p-3">
                    <p className="text-yellow-400 text-xs font-bold">⚠ Nota</p>
                    <p className="text-yellow-200 text-sm mt-0.5">{order.notes}</p>
                  </div>
                )}

                {/* Pago */}
                <div className="text-xs text-gray-500 flex items-center justify-between">
                  <span>{order.payment_method === 'efectivo' ? '💵 Efectivo' : '📲 Transferencia'}</span>
                  <span className="text-white font-bold">${Number(order.total).toLocaleString('es-AR')}</span>
                </div>

                {/* Botón avanzar */}
                {NEXT_STATUS[order.status] && (
                  <button
                    onClick={() => advance(order.id, NEXT_STATUS[order.status])}
                    disabled={updating === order.id}
                    className={`w-full py-3 rounded-xl text-white font-bold text-sm transition-colors ${NEXT_COLOR[order.status]} disabled:opacity-50`}
                  >
                    {updating === order.id ? 'Actualizando...' : NEXT_LABEL[order.status]}
                  </button>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
