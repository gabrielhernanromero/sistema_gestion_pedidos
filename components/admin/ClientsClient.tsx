'use client'

import { useState } from 'react'
import type { Customer } from '@/lib/types'
import { formatPrice } from '@/lib/cart'
import { supabase } from '@/lib/supabase'
import { toast } from 'sonner'
import {
  Search, Trophy, X, Phone, MapPin, ShoppingBag,
  ChevronRight, Package, Clock, Plus, Pencil, UserPlus,
} from 'lucide-react'

// ─── Types ────────────────────────────────────────────────────────────────────

interface OrderItem {
  id: string
  product_name: string
  variant_name: string | null
  quantity: number
  unit_price: number
  extras_price: number
  beverage_name: string | null
  beverage_price: number
  combo_discount: number
  line_total: number
}

interface Order {
  id: string
  total: number
  subtotal: number
  discount_total: number
  status: string
  payment_method: string
  notes: string | null
  created_at: string
  order_items: OrderItem[]
}

// ─── Status helpers ───────────────────────────────────────────────────────────

const STATUS_LABEL: Record<string, string> = {
  pending: 'Pendiente',
  confirmed: 'Confirmado',
  preparing: 'Preparando',
  ready: 'Listo',
  delivered: 'Entregado',
  cancelled: 'Cancelado',
}

const STATUS_COLOR: Record<string, string> = {
  pending: 'text-yellow-400 bg-yellow-400/10',
  confirmed: 'text-blue-400 bg-blue-400/10',
  preparing: 'text-orange-400 bg-orange-400/10',
  ready: 'text-green-400 bg-green-400/10',
  delivered: 'text-gray-400 bg-gray-400/10',
  cancelled: 'text-red-400 bg-red-400/10',
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function ClientsClient({ customers: initialCustomers }: { customers: Customer[] }) {
  const [customers, setCustomers] = useState<Customer[]>(initialCustomers)
  const [search, setSearch] = useState('')
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)
  const [orders, setOrders] = useState<Order[]>([])
  const [loadingOrders, setLoadingOrders] = useState(false)
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null)
  const [showForm, setShowForm] = useState(false)

  const filtered = customers.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.phone?.includes(search) ||
      c.address?.toLowerCase().includes(search.toLowerCase())
  )

  const openProfile = async (customer: Customer) => {
    setSelectedCustomer(customer)
    setOrders([])
    setLoadingOrders(true)
    const { data } = await supabase
      .from('orders')
      .select('*, order_items(*)')
      .eq('customer_id', customer.id)
      .order('created_at', { ascending: false })
    setOrders((data as Order[]) ?? [])
    setLoadingOrders(false)
  }

  const closeProfile = () => {
    setSelectedCustomer(null)
    setOrders([])
  }

  const openNewForm = () => {
    setEditingCustomer(null)
    setShowForm(true)
  }

  const openEditForm = (customer: Customer) => {
    setEditingCustomer(customer)
    setShowForm(true)
  }

  const handleSaved = (saved: Customer) => {
    setCustomers((prev) => {
      const exists = prev.find((c) => c.id === saved.id)
      if (exists) return prev.map((c) => (c.id === saved.id ? saved : c))
      return [saved, ...prev]
    })
    // Si el perfil está abierto y era el editado, actualizar también
    if (selectedCustomer?.id === saved.id) setSelectedCustomer(saved)
    setShowForm(false)
    setEditingCustomer(null)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-white text-2xl font-black">Clientes</h1>
          <p className="text-gray-500 text-sm">{customers.length} clientes registrados</p>
        </div>
        <button
          onClick={openNewForm}
          className="shrink-0 flex items-center gap-2 bg-amber-400 hover:bg-amber-300 text-black font-bold px-4 py-2.5 rounded-xl transition-colors text-sm"
        >
          <UserPlus size={16} /> Agregar cliente
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por nombre, telefono o direccion..."
          className="w-full bg-[#111] border border-[#2a2a2a] focus:border-amber-400 rounded-xl pl-10 pr-4 py-3 text-white text-sm outline-none transition-colors"
        />
      </div>

      {/* Ranking top clientes */}
      {!search && (
        <div className="bg-[#111] border border-[#2a2a2a] rounded-2xl p-5">
          <h2 className="text-white font-bold mb-4 flex items-center gap-2">
            <Trophy size={18} className="text-amber-400" />
            Top clientes
          </h2>
          <div className="space-y-3">
            {customers.slice(0, 5).map((c, i) => (
              <button
                key={c.id}
                onClick={() => openProfile(c)}
                className="w-full flex items-center gap-3 hover:bg-[#1a1a1a] rounded-xl p-1.5 -mx-1.5 transition-colors text-left"
              >
                <span
                  className={`w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${
                    i === 0 ? 'bg-amber-400 text-black'
                    : i === 1 ? 'bg-gray-300 text-black'
                    : i === 2 ? 'bg-orange-600 text-white'
                    : 'bg-[#2a2a2a] text-gray-400'
                  }`}
                >
                  {i + 1}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-white text-sm font-medium">{c.name}</p>
                  <p className="text-gray-500 text-xs">{c.order_count} pedidos</p>
                </div>
                <span className="text-amber-400 font-bold text-sm">{formatPrice(c.total_spent)}</span>
                <ChevronRight size={14} className="text-gray-600 shrink-0" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Full list */}
      <div className="bg-[#111] border border-[#2a2a2a] rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#2a2a2a]">
                <th className="text-left p-4 text-gray-500 text-xs font-semibold uppercase">Cliente</th>
                <th className="text-left p-4 text-gray-500 text-xs font-semibold uppercase hidden md:table-cell">Direccion</th>
                <th className="text-right p-4 text-gray-500 text-xs font-semibold uppercase">Pedidos</th>
                <th className="text-right p-4 text-gray-500 text-xs font-semibold uppercase">Total gastado</th>
                <th className="p-4 w-8" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => (
                <tr
                  key={c.id}
                  onClick={() => openProfile(c)}
                  className="border-b border-[#1a1a1a] hover:bg-[#1a1a1a] transition-colors cursor-pointer"
                >
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-amber-400/10 rounded-full flex items-center justify-center text-amber-400 font-bold text-sm">
                        {c.name[0].toUpperCase()}
                      </div>
                      <div>
                        <p className="text-white font-medium text-sm">{c.name}</p>
                        <p className="text-gray-500 text-xs">{c.phone ?? 'Sin telefono'}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-4 hidden md:table-cell">
                    <p className="text-gray-400 text-sm">{c.address ?? '-'}</p>
                  </td>
                  <td className="p-4 text-right">
                    <span className="text-white font-semibold">{c.order_count}</span>
                  </td>
                  <td className="p-4 text-right">
                    <span className="text-amber-400 font-bold">{formatPrice(c.total_spent)}</span>
                  </td>
                  <td className="p-4">
                    <ChevronRight size={14} className="text-gray-600" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <p className="text-gray-500 text-center py-12">No se encontraron clientes</p>
          )}
        </div>
      </div>

      {/* ── PANEL: Perfil del cliente ──────────────────────────────── */}
      {selectedCustomer && (
        <CustomerProfile
          customer={selectedCustomer}
          orders={orders}
          loading={loadingOrders}
          onClose={closeProfile}
          onEdit={() => openEditForm(selectedCustomer)}
        />
      )}

      {/* ── MODAL: Agregar / Editar cliente ───────────────────────── */}
      {showForm && (
        <CustomerForm
          customer={editingCustomer}
          onClose={() => { setShowForm(false); setEditingCustomer(null) }}
          onSaved={handleSaved}
        />
      )}
    </div>
  )
}

// ─── Customer Profile Panel ───────────────────────────────────────────────────

function CustomerProfile({
  customer,
  orders,
  loading,
  onClose,
  onEdit,
}: {
  customer: Customer
  orders: Order[]
  loading: boolean
  onClose: () => void
  onEdit: () => void
}) {
  const totalReal = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + o.total, 0)

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/60" onClick={onClose} />
      <div className="fixed inset-y-0 right-0 z-50 w-full max-w-lg bg-[#0d0d0d] border-l border-[#2a2a2a] flex flex-col overflow-hidden">

        {/* Header */}
        <div className="p-5 border-b border-[#2a2a2a] flex items-center gap-4">
          <div className="w-12 h-12 bg-amber-400/10 rounded-full flex items-center justify-center text-amber-400 font-black text-lg shrink-0">
            {customer.name[0].toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-white font-bold text-lg leading-tight">{customer.name}</h2>
            <p className="text-gray-500 text-xs">
              Cliente desde {new Date(customer.created_at ?? '').toLocaleDateString('es-AR', { month: 'long', year: 'numeric' })}
            </p>
          </div>
          <button
            onClick={onEdit}
            className="p-2 text-gray-400 hover:text-amber-400 transition-colors"
            title="Editar cliente"
          >
            <Pencil size={16} />
          </button>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-white transition-colors">
            <X size={20} />
          </button>
        </div>

        {/* Datos + KPIs */}
        <div className="p-5 border-b border-[#2a2a2a] space-y-4">
          <div className="space-y-2">
            {customer.phone && (
              <div className="flex items-center gap-2 text-gray-400 text-sm">
                <Phone size={14} className="text-gray-600 shrink-0" />
                {customer.phone}
              </div>
            )}
            {customer.address && (
              <div className="flex items-start gap-2 text-gray-400 text-sm">
                <MapPin size={14} className="text-gray-600 shrink-0 mt-0.5" />
                <span>
                  {customer.address}
                  {customer.between_streets && <span className="text-gray-600"> · entre {customer.between_streets}</span>}
                  {customer.building && <span className="text-gray-600"> · {customer.building}</span>}
                </span>
              </div>
            )}
            {!customer.phone && !customer.address && (
              <p className="text-gray-600 text-xs italic">Sin datos de contacto cargados</p>
            )}
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="bg-[#1a1a1a] rounded-xl p-3 text-center">
              <p className="text-white font-black text-xl">{customer.order_count}</p>
              <p className="text-gray-500 text-xs mt-0.5">Pedidos</p>
            </div>
            <div className="bg-[#1a1a1a] rounded-xl p-3 text-center">
              <p className="text-amber-400 font-black text-xl">{formatPrice(totalReal)}</p>
              <p className="text-gray-500 text-xs mt-0.5">Total gastado</p>
            </div>
            <div className="bg-[#1a1a1a] rounded-xl p-3 text-center">
              <p className="text-white font-black text-xl">
                {customer.order_count > 0 ? formatPrice(totalReal / customer.order_count) : '$0'}
              </p>
              <p className="text-gray-500 text-xs mt-0.5">Ticket prom.</p>
            </div>
          </div>
        </div>

        {/* Lista de pedidos */}
        <div className="flex-1 overflow-y-auto">
          <div className="p-5">
            <h3 className="text-white font-bold text-sm mb-3 flex items-center gap-2">
              <ShoppingBag size={15} className="text-amber-400" />
              Historial de pedidos
            </h3>

            {loading && (
              <div className="text-center py-10">
                <div className="w-6 h-6 border-2 border-amber-400 border-t-transparent rounded-full animate-spin mx-auto" />
              </div>
            )}

            {!loading && orders.length === 0 && (
              <div className="text-center py-10">
                <Package size={36} className="text-gray-700 mx-auto mb-2" />
                <p className="text-gray-500 text-sm">Sin pedidos registrados</p>
              </div>
            )}

            {!loading && orders.length > 0 && (
              <div className="space-y-3">
                {orders.map((order) => (
                  <OrderCard key={order.id} order={order} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  )
}

// ─── Customer Form (Agregar / Editar) ─────────────────────────────────────────

function CustomerForm({
  customer,
  onClose,
  onSaved,
}: {
  customer: Customer | null
  onClose: () => void
  onSaved: (c: Customer) => void
}) {
  const [form, setForm] = useState({
    name: customer?.name ?? '',
    phone: customer?.phone ?? '',
    address: customer?.address ?? '',
    between_streets: customer?.between_streets ?? '',
    building: customer?.building ?? '',
  })
  const [loading, setLoading] = useState(false)

  const set = (key: string, val: string) => setForm((f) => ({ ...f, [key]: val }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim()) { toast.error('El nombre es obligatorio'); return }
    setLoading(true)
    try {
      const payload = {
        name: form.name.trim(),
        phone: form.phone.trim() || null,
        address: form.address.trim() || null,
        between_streets: form.between_streets.trim() || null,
        building: form.building.trim() || null,
      }
      if (customer) {
        const { data, error } = await supabase
          .from('customers').update(payload).eq('id', customer.id).select().single()
        if (error) throw error
        toast.success('Cliente actualizado')
        onSaved(data as Customer)
      } else {
        const { data, error } = await supabase
          .from('customers').insert({ ...payload, order_count: 0, total_spent: 0 }).select().single()
        if (error) throw error
        toast.success('Cliente agregado')
        onSaved(data as Customer)
      }
    } catch {
      toast.error('Error al guardar')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70" onClick={onClose} />
      <div className="relative w-full max-w-md bg-[#111] border border-[#2a2a2a] rounded-2xl overflow-hidden">
        <div className="p-5 border-b border-[#2a2a2a] flex items-center justify-between">
          <h2 className="text-white font-bold">
            {customer ? 'Editar cliente' : 'Nuevo cliente'}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white"><X size={18} /></button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <Field label="Nombre *" value={form.name} onChange={(v) => set('name', v)} required />
          <Field label="Teléfono" value={form.phone} onChange={(v) => set('phone', v)} type="tel" />

          <div className="border-t border-[#2a2a2a] pt-4 space-y-3">
            <p className="text-gray-500 text-xs font-medium uppercase">Dirección de entrega</p>
            <Field label="Calle y número" value={form.address} onChange={(v) => set('address', v)} />
            <Field label="Entre calles" value={form.between_streets} onChange={(v) => set('between_streets', v)} />
            <Field label="Edificio / Piso / Depto" value={form.building} onChange={(v) => set('building', v)} />
          </div>

          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 h-11 bg-[#1a1a1a] border border-[#2a2a2a] text-gray-400 rounded-xl hover:text-white transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading || !form.name.trim()}
              className="flex-1 h-11 bg-amber-400 hover:bg-amber-300 disabled:bg-gray-600 text-black font-bold rounded-xl transition-colors"
            >
              {loading ? 'Guardando...' : customer ? 'Guardar cambios' : 'Agregar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ─── Order Card ───────────────────────────────────────────────────────────────

function OrderCard({ order }: { order: Order }) {
  const [open, setOpen] = useState(false)
  const date = new Date(order.created_at)

  return (
    <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl overflow-hidden">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full p-4 flex items-center gap-3 text-left hover:bg-[#222] transition-colors"
      >
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${STATUS_COLOR[order.status] ?? 'text-gray-400 bg-gray-400/10'}`}>
              {STATUS_LABEL[order.status] ?? order.status}
            </span>
            <span className="text-gray-600 text-xs">{order.payment_method}</span>
          </div>
          <div className="flex items-center gap-2 text-gray-500 text-xs">
            <Clock size={11} />
            {date.toLocaleDateString('es-AR', { day: '2-digit', month: 'short', year: 'numeric' })}
            {' · '}
            {date.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}
          </div>
        </div>
        <div className="text-right shrink-0">
          <p className="text-amber-400 font-bold">{formatPrice(order.total)}</p>
          <p className="text-gray-600 text-xs">{order.order_items.length} ítem{order.order_items.length !== 1 ? 's' : ''}</p>
        </div>
        <ChevronRight
          size={14}
          className={`text-gray-600 shrink-0 transition-transform ${open ? 'rotate-90' : ''}`}
        />
      </button>

      {open && (
        <div className="border-t border-[#2a2a2a] p-4 space-y-2">
          {order.order_items.map((item) => (
            <div key={item.id} className="flex items-start justify-between gap-2 text-xs">
              <div className="text-gray-400 flex-1 min-w-0">
                <span className="font-medium text-gray-300">
                  {item.quantity}× {item.product_name}
                </span>
                {item.variant_name && (
                  <span className="text-gray-600"> ({item.variant_name})</span>
                )}
                {item.beverage_name && (
                  <span className="text-gray-600"> + {item.beverage_name}</span>
                )}
              </div>
              <span className="text-gray-400 shrink-0">{formatPrice(item.line_total)}</span>
            </div>
          ))}

          <div className="pt-2 mt-2 border-t border-[#2a2a2a] space-y-1">
            {order.discount_total > 0 && (
              <div className="flex justify-between text-xs">
                <span className="text-gray-600">Descuento</span>
                <span className="text-red-400">-{formatPrice(order.discount_total)}</span>
              </div>
            )}
            <div className="flex justify-between text-xs font-bold">
              <span className="text-gray-300">Total del pedido</span>
              <span className="text-amber-400">{formatPrice(order.total)}</span>
            </div>
          </div>

          {order.notes && (
            <p className="text-gray-600 text-xs italic mt-1">Nota: {order.notes}</p>
          )}
        </div>
      )}
    </div>
  )
}

// ─── Field ────────────────────────────────────────────────────────────────────

function Field({
  label, value, onChange, type = 'text', required,
}: {
  label: string; value: string; onChange: (v: string) => void; type?: string; required?: boolean
}) {
  return (
    <div>
      <label className="block text-gray-400 text-xs font-medium mb-1">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        className="w-full bg-[#1a1a1a] border border-[#2a2a2a] focus:border-amber-400 rounded-xl px-4 py-2.5 text-white text-sm outline-none transition-colors"
      />
    </div>
  )
}
