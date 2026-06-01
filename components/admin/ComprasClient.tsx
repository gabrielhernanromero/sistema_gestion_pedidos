'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRef } from 'react'
import {
  ShoppingCart, Plus, Trash2, ExternalLink,
  ChevronDown, ChevronUp, AlertTriangle, Package,
  Receipt, X, Check, RefreshCw, ClipboardList,
  Upload, FileText, Loader2,
} from 'lucide-react'
import { formatPrice } from '@/lib/cart'

type Tab    = 'gastos' | 'lista'
type Period = 'week' | 'month' | 'quarter' | 'year'

interface PurchaseItem {
  id?:            string
  stock_item_id:  string | null
  product_name:   string
  quantity:       number
  unit_cost:      number
}
interface Purchase {
  id:             string
  supplier:       string | null
  date:           string
  total:          number
  notes:          string | null
  invoice_url:    string | null
  created_at:     string
  purchase_items: PurchaseItem[]
}
interface ShoppingItem {
  id:           string
  name:         string
  unit:         string
  quantity:     number
  min_quantity: number
  cost_per_unit: number
}
interface StockOption {
  id:           string
  name:         string
  unit:         string
  cost_per_unit: number
}

const PERIODS: { key: Period; label: string }[] = [
  { key: 'week',    label: '7 días' },
  { key: 'month',   label: '30 días' },
  { key: 'quarter', label: '3 meses' },
  { key: 'year',    label: '1 año' },
]

const BLANK: PurchaseItem = { stock_item_id: null, product_name: '', quantity: 1, unit_cost: 0 }

export default function ComprasClient() {
  const [tab, setTab]           = useState<Tab>('gastos')
  const [period, setPeriod]     = useState<Period>('month')
  const [purchases, setPurchases] = useState<Purchase[]>([])
  const [shopping, setShopping] = useState<ShoppingItem[]>([])
  const [stockOptions, setStockOptions] = useState<StockOption[]>([])
  const [loading, setLoading]   = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [expanded, setExpanded] = useState<Set<string>>(new Set())
  const [saving, setSaving]         = useState(false)
  const [uploading, setUploading]   = useState(false)
  const fileRef                     = useRef<HTMLInputElement>(null)

  // form
  const [supplier, setSupplier]       = useState('')
  const [date, setDate]               = useState(today())
  const [notes, setNotes]             = useState('')
  const [invoiceUrl, setInvoiceUrl]   = useState('')
  const [invoiceName, setInvoiceName] = useState('')
  const [items, setItems]             = useState<PurchaseItem[]>([{ ...BLANK }])

  const formTotal = items.reduce((s, it) => s + it.quantity * it.unit_cost, 0)

  function today() { return new Date().toISOString().slice(0, 10) }

  const fetchPurchases = useCallback(async () => {
    setLoading(true)
    try {
      const r = await fetch(`/api/compras?period=${period}`)
      setPurchases(await r.json())
    } finally {
      setLoading(false)
    }
  }, [period])

  const fetchShopping = useCallback(async () => {
    const r = await fetch('/api/compras/lista')
    setShopping(await r.json())
  }, [])

  const fetchOptions = useCallback(async () => {
    const r = await fetch('/api/compras/lista?all=true')
    setStockOptions(await r.json())
  }, [])

  useEffect(() => { fetchPurchases(); fetchShopping(); fetchOptions() }, [fetchPurchases, fetchShopping, fetchOptions])

  function openForm() {
    setSupplier(''); setDate(today()); setNotes('')
    setInvoiceUrl(''); setInvoiceName('')
    setItems([{ ...BLANK }])
    setShowForm(true)
  }

  async function uploadFile(file: File) {
    setUploading(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res  = await fetch('/api/compras/upload', { method: 'POST', body: fd })
      const json = await res.json()
      if (json.url) { setInvoiceUrl(json.url); setInvoiceName(json.name) }
    } finally {
      setUploading(false)
    }
  }

  function addRow()          { setItems(p => [...p, { ...BLANK }]) }
  function removeRow(i: number) { setItems(p => p.filter((_, k) => k !== i)) }
  function patchRow(i: number, patch: Partial<PurchaseItem>) {
    setItems(p => p.map((it, k) => k === i ? { ...it, ...patch } : it))
  }
  function pickStock(i: number, id: string) {
    const opt = stockOptions.find(o => o.id === id)
    if (!opt) { patchRow(i, { stock_item_id: null, product_name: '', unit_cost: 0 }); return }
    patchRow(i, { stock_item_id: opt.id, product_name: opt.name, unit_cost: opt.cost_per_unit })
  }

  async function save() {
    const validItems = items.filter(it => it.product_name)
    if (!validItems.length) return
    setSaving(true)
    try {
      await fetch('/api/compras', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ supplier, date, notes, invoice_url: invoiceUrl, items: validItems }),
      })
      setShowForm(false)
      fetchPurchases()
      fetchShopping()
    } finally {
      setSaving(false)
    }
  }

  async function del(id: string) {
    if (!confirm('¿Eliminar esta compra?')) return
    await fetch(`/api/compras?id=${id}`, { method: 'DELETE' })
    setPurchases(p => p.filter(x => x.id !== id))
  }

  const totalSpent   = purchases.reduce((s, p) => s + Number(p.total), 0)
  const shoppingCost = shopping.reduce((s, it) => {
    const deficit = Math.max(0, it.min_quantity - it.quantity)
    return s + deficit * it.cost_per_unit
  }, 0)

  return (
    <div className="space-y-6">
      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-white text-2xl font-black">Compras</h1>
          <p className="text-gray-500 text-sm mt-0.5">Gastos y reabastecimiento</p>
        </div>
        {tab === 'gastos' && (
          <button
            onClick={openForm}
            className="flex items-center gap-2 px-4 py-2.5 bg-amber-400 text-black font-bold rounded-xl hover:bg-amber-300 transition-colors text-sm"
          >
            <Plus size={16} />
            Nueva compra
          </button>
        )}
      </div>

      {/* ── Tabs ── */}
      <div className="flex gap-1 bg-[#1a1a1a] rounded-xl p-1 w-fit">
        {[
          { key: 'gastos', label: 'Gastos',           Icon: Receipt,      badge: 0 },
          { key: 'lista',  label: 'Lista de compras', Icon: ClipboardList, badge: shopping.length },
        ].map(({ key, label, Icon, badge }) => (
          <button
            key={key}
            onClick={() => setTab(key as Tab)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              tab === key ? 'bg-[#2a2a2a] text-white' : 'text-gray-500 hover:text-white'
            }`}
          >
            <Icon size={15} />
            {label}
            {badge > 0 && (
              <span className="w-5 h-5 bg-red-500 text-white text-[10px] font-black rounded-full flex items-center justify-center">
                {badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* ══════════════════════════════════════════
          TAB: GASTOS
      ══════════════════════════════════════════ */}
      {tab === 'gastos' && (
        <div className="space-y-5">
          {/* Period + refresh */}
          <div className="flex items-center gap-2 flex-wrap">
            {PERIODS.map(({ key, label }) => (
              <button
                key={key}
                onClick={() => setPeriod(key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  period === key
                    ? 'bg-amber-400 text-black'
                    : 'bg-[#111] border border-[#2a2a2a] text-gray-400 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
            <button
              onClick={fetchPurchases}
              disabled={loading}
              className="ml-auto w-8 h-8 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg flex items-center justify-center text-gray-500 hover:text-white transition-colors"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            </button>
          </div>

          {/* KPIs */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Total gastado', value: formatPrice(totalSpent) },
              { label: 'Compras',       value: String(purchases.length) },
              { label: 'Promedio',      value: formatPrice(purchases.length > 0 ? totalSpent / purchases.length : 0) },
            ].map(({ label, value }) => (
              <div key={label} className="bg-[#111] border border-[#2a2a2a] rounded-2xl p-4">
                <p className="text-gray-500 text-xs mb-1">{label}</p>
                <p className="text-white font-black text-xl">{value}</p>
              </div>
            ))}
          </div>

          {/* List */}
          {loading ? (
            <div className="space-y-3 animate-pulse">
              {[...Array(3)].map((_, i) => <div key={i} className="bg-[#111] border border-[#2a2a2a] rounded-2xl h-20" />)}
            </div>
          ) : purchases.length === 0 ? (
            <div className="bg-[#111] border border-[#2a2a2a] rounded-2xl p-14 flex flex-col items-center gap-3">
              <div className="w-14 h-14 rounded-full bg-[#1a1a1a] flex items-center justify-center">
                <Receipt size={24} className="text-gray-700" />
              </div>
              <p className="text-gray-500 text-sm">Sin compras en este período</p>
              <button onClick={openForm} className="text-amber-400 text-sm font-medium hover:text-amber-300 transition-colors">
                + Registrar primera compra
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {purchases.map(p => {
                const open = expanded.has(p.id)
                const toggle = () => setExpanded(prev => {
                  const next = new Set(prev)
                  open ? next.delete(p.id) : next.add(p.id)
                  return next
                })
                return (
                  <div key={p.id} className="bg-[#111] border border-[#2a2a2a] rounded-2xl overflow-hidden">
                    {/* Row */}
                    <div
                      onClick={toggle}
                      className="flex items-center gap-4 p-4 cursor-pointer hover:bg-[#1a1a1a] transition-colors select-none"
                    >
                      <div className="w-10 h-10 rounded-xl bg-amber-400/10 flex items-center justify-center shrink-0">
                        <Receipt size={18} className="text-amber-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-white font-semibold truncate">{p.supplier || 'Sin proveedor'}</p>
                        <p className="text-gray-500 text-xs">
                          {new Date(p.date + 'T12:00:00').toLocaleDateString('es-AR', {
                            weekday: 'long', day: 'numeric', month: 'long',
                          })}
                          {p.purchase_items?.length > 0 &&
                            ` · ${p.purchase_items.length} ítem${p.purchase_items.length !== 1 ? 's' : ''}`}
                        </p>
                      </div>
                      <p className="text-amber-400 font-black text-lg shrink-0">{formatPrice(p.total)}</p>
                      {open
                        ? <ChevronUp   size={16} className="text-gray-600 shrink-0" />
                        : <ChevronDown size={16} className="text-gray-600 shrink-0" />}
                    </div>

                    {/* Detail */}
                    {open && (
                      <div className="border-t border-[#2a2a2a] p-4 space-y-3">
                        {p.purchase_items?.length > 0 && (
                          <div className="space-y-1.5">
                            {p.purchase_items.map((it, i) => (
                              <div key={it.id ?? i} className="flex items-center justify-between text-sm">
                                <span className="text-gray-300 flex-1 truncate">{it.product_name}</span>
                                <span className="text-gray-600 mx-3 text-xs">
                                  {it.quantity} × {formatPrice(it.unit_cost)}
                                </span>
                                <span className="text-white font-semibold">
                                  {formatPrice(it.quantity * it.unit_cost)}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                        {p.notes && (
                          <p className="text-gray-500 text-xs italic border-t border-[#1a1a1a] pt-2">"{p.notes}"</p>
                        )}
                        <div className="flex items-center gap-4 pt-1">
                          {p.invoice_url && (
                            <a
                              href={p.invoice_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-1.5 text-xs text-blue-400 hover:text-blue-300 transition-colors"
                            >
                              <ExternalLink size={12} /> Ver factura
                            </a>
                          )}
                          <button
                            onClick={() => del(p.id)}
                            className="flex items-center gap-1.5 text-xs text-red-400 hover:text-red-300 transition-colors ml-auto"
                          >
                            <Trash2 size={12} /> Eliminar
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════
          TAB: LISTA DE COMPRAS
      ══════════════════════════════════════════ */}
      {tab === 'lista' && (
        <div className="space-y-4">
          {shopping.length === 0 ? (
            <div className="bg-[#111] border border-[#2a2a2a] rounded-2xl p-14 flex flex-col items-center gap-3">
              <div className="w-14 h-14 rounded-full bg-green-400/10 flex items-center justify-center">
                <Check size={24} className="text-green-400" />
              </div>
              <p className="text-white font-bold">Todo en orden</p>
              <p className="text-gray-500 text-sm">Ningún ingrediente está bajo el mínimo</p>
            </div>
          ) : (
            <>
              {/* Banner resumen */}
              <div className="bg-amber-400/10 border border-amber-400/30 rounded-2xl p-4 flex items-center gap-4">
                <AlertTriangle size={20} className="text-amber-400 shrink-0" />
                <div className="flex-1">
                  <p className="text-amber-300 font-bold text-sm">
                    {shopping.length} ingrediente{shopping.length !== 1 ? 's' : ''} para reponer
                  </p>
                  <p className="text-amber-400/60 text-xs">
                    Ordenados por urgencia · precios según último costo
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-gray-500 text-xs">Estimado</p>
                  <p className="text-white font-black text-xl">{formatPrice(shoppingCost)}</p>
                </div>
              </div>

              {/* Items ordenados por urgencia (menor %) */}
              <div className="space-y-2">
                {[...shopping]
                  .sort((a, b) => (a.quantity / a.min_quantity) - (b.quantity / b.min_quantity))
                  .map(it => {
                    const deficit   = Math.ceil(Math.max(0, it.min_quantity - it.quantity))
                    const pct       = Math.min(Math.round((it.quantity / it.min_quantity) * 100), 100)
                    const urgent    = pct === 0
                    const low       = pct <= 30
                    const estimated = deficit * it.cost_per_unit

                    const barColor = urgent ? 'bg-red-500' : low ? 'bg-orange-400' : 'bg-amber-400/60'
                    const borderColor = urgent ? 'border-red-500/40' : low ? 'border-orange-400/20' : 'border-[#2a2a2a]'
                    const iconColor   = urgent ? 'text-red-400 bg-red-500/10' : low ? 'text-orange-400 bg-orange-400/10' : 'text-gray-500 bg-[#1a1a1a]'
                    const badge       = urgent ? '🔴 Sin stock' : low ? '🟡 Stock bajo' : null

                    return (
                      <div key={it.id} className={`bg-[#111] border rounded-2xl p-4 ${borderColor}`}>
                        <div className="flex items-start gap-3 mb-3">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${iconColor}`}>
                            <Package size={18} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="text-white font-semibold">{it.name}</p>
                              {badge && <span className="text-[10px] font-bold text-gray-400">{badge}</span>}
                            </div>
                            <p className="text-gray-500 text-xs mt-0.5">
                              Stock actual: <span className={urgent ? 'text-red-400 font-bold' : 'text-white'}>{it.quantity}</span>
                              {' / '}mínimo {it.min_quantity} {it.unit}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="text-white font-black text-base">{formatPrice(estimated)}</p>
                            <p className="text-gray-600 text-xs">
                              {deficit} {it.unit} × {formatPrice(it.cost_per_unit)}
                            </p>
                          </div>
                        </div>

                        {/* Progress bar */}
                        <div className="flex items-center gap-3">
                          <div className="flex-1 bg-[#1a1a1a] rounded-full h-2 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${barColor}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className={`text-xs font-bold w-8 text-right shrink-0 ${urgent ? 'text-red-400' : low ? 'text-orange-400' : 'text-gray-500'}`}>
                            {pct}%
                          </span>
                        </div>
                      </div>
                    )
                  })}
              </div>

              {/* Total footer */}
              <div className="bg-[#111] border border-[#2a2a2a] rounded-2xl p-5 flex items-center justify-between">
                <div>
                  <p className="text-white font-bold">Total estimado</p>
                  <p className="text-gray-600 text-xs mt-0.5">
                    {shopping.length} productos · precios según último costo registrado
                  </p>
                </div>
                <p className="text-amber-400 font-black text-2xl">{formatPrice(shoppingCost)}</p>
              </div>
            </>
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════
          SLIDE PANEL — Nueva compra
      ══════════════════════════════════════════ */}
      {showForm && (
        <>
          <div className="fixed inset-0 bg-black/60 z-40" onClick={() => setShowForm(false)} />
          <div className="fixed right-0 top-0 bottom-0 w-full max-w-lg bg-[#111] border-l border-[#2a2a2a] z-50 flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between p-5 border-b border-[#2a2a2a] shrink-0">
              <div>
                <h2 className="text-white font-black text-lg">Nueva compra</h2>
                <p className="text-gray-500 text-xs mt-0.5">El stock se actualiza automáticamente</p>
              </div>
              <button
                onClick={() => setShowForm(false)}
                className="w-8 h-8 rounded-xl bg-[#2a2a2a] flex items-center justify-center text-gray-400 hover:text-white transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {/* Proveedor + Fecha */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-gray-400 text-xs font-medium block mb-1.5">Proveedor</label>
                  <input
                    type="text"
                    value={supplier}
                    onChange={e => setSupplier(e.target.value)}
                    placeholder="Nombre o empresa"
                    className="w-full bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl px-3 py-2.5 text-white text-sm placeholder:text-gray-600 focus:outline-none focus:border-amber-400 transition-colors"
                  />
                </div>
                <div>
                  <label className="text-gray-400 text-xs font-medium block mb-1.5">Fecha</label>
                  <input
                    type="date"
                    value={date}
                    onChange={e => setDate(e.target.value)}
                    className="w-full bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-amber-400 transition-colors"
                  />
                </div>
              </div>

              {/* Factura — upload o URL */}
              <div>
                <label className="text-gray-400 text-xs font-medium block mb-1.5">
                  Factura / comprobante <span className="text-gray-600 font-normal">(opcional)</span>
                </label>

                {/* Input oculto */}
                <input
                  ref={fileRef}
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.webp"
                  className="hidden"
                  onChange={e => { const f = e.target.files?.[0]; if (f) uploadFile(f) }}
                />

                {invoiceUrl ? (
                  /* Archivo subido — preview */
                  <div className="flex items-center gap-3 bg-[#1a1a1a] border border-green-500/30 rounded-xl px-3 py-2.5">
                    <FileText size={16} className="text-green-400 shrink-0" />
                    <span className="text-white text-sm truncate flex-1">
                      {invoiceName || 'Factura adjunta'}
                    </span>
                    <a
                      href={invoiceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-400 hover:text-blue-300 shrink-0"
                    >
                      <ExternalLink size={14} />
                    </a>
                    <button
                      onClick={() => { setInvoiceUrl(''); setInvoiceName('') }}
                      className="text-gray-500 hover:text-red-400 shrink-0 transition-colors"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ) : (
                  /* Zona de carga */
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    disabled={uploading}
                    className="w-full flex flex-col items-center gap-2 py-5 bg-[#1a1a1a] border-2 border-dashed border-[#2a2a2a] rounded-xl hover:border-amber-400/50 hover:bg-amber-400/5 transition-all disabled:opacity-60"
                  >
                    {uploading
                      ? <Loader2 size={22} className="text-amber-400 animate-spin" />
                      : <Upload size={22} className="text-gray-500" />}
                    <span className="text-gray-500 text-xs">
                      {uploading
                        ? 'Subiendo...'
                        : 'Subir factura desde la PC'}
                    </span>
                    {!uploading && (
                      <span className="text-gray-700 text-[10px]">PDF, JPG, PNG</span>
                    )}
                  </button>
                )}
              </div>

              {/* Ítems */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-gray-400 text-xs font-medium">Ítems comprados</label>
                  <button
                    onClick={addRow}
                    className="flex items-center gap-1 text-amber-400 text-xs font-medium hover:text-amber-300 transition-colors"
                  >
                    <Plus size={12} /> Agregar ítem
                  </button>
                </div>

                <div className="space-y-2">
                  {items.map((it, i) => (
                    <div key={i} className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-3 space-y-2">
                      {/* Stock selector + delete */}
                      <div className="flex items-center gap-2">
                        <select
                          value={it.stock_item_id ?? ''}
                          onChange={e => e.target.value ? pickStock(i, e.target.value) : patchRow(i, { stock_item_id: null, product_name: '' })}
                          className="flex-1 bg-[#111] border border-[#2a2a2a] rounded-lg px-2 py-2 text-white text-xs focus:outline-none focus:border-amber-400 transition-colors"
                        >
                          <option value="">Del stock...</option>
                          {stockOptions.map(o => (
                            <option key={o.id} value={o.id}>{o.name} ({o.unit})</option>
                          ))}
                        </select>
                        {items.length > 1 && (
                          <button
                            onClick={() => removeRow(i)}
                            className="w-8 h-8 rounded-lg bg-red-500/10 text-red-400 flex items-center justify-center hover:bg-red-500/20 transition-colors shrink-0"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>

                      {/* Nombre libre si no hay stock item */}
                      {!it.stock_item_id && (
                        <input
                          type="text"
                          value={it.product_name}
                          onChange={e => patchRow(i, { product_name: e.target.value })}
                          placeholder="Nombre del producto"
                          className="w-full bg-[#111] border border-[#2a2a2a] rounded-lg px-2 py-2 text-white text-xs placeholder:text-gray-600 focus:outline-none focus:border-amber-400 transition-colors"
                        />
                      )}

                      {/* Cantidad / Precio / Subtotal */}
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="text-gray-600 text-[10px] block mb-1">Cantidad</label>
                          <input
                            type="number"
                            value={it.quantity}
                            min={0.01}
                            step={0.01}
                            onChange={e => patchRow(i, { quantity: Number(e.target.value) })}
                            className="w-full bg-[#111] border border-[#2a2a2a] rounded-lg px-2 py-2 text-white text-xs focus:outline-none focus:border-amber-400 transition-colors"
                          />
                        </div>
                        <div>
                          <label className="text-gray-600 text-[10px] block mb-1">Precio unit. $</label>
                          <input
                            type="number"
                            value={it.unit_cost}
                            min={0}
                            step={0.01}
                            onChange={e => patchRow(i, { unit_cost: Number(e.target.value) })}
                            className="w-full bg-[#111] border border-[#2a2a2a] rounded-lg px-2 py-2 text-white text-xs focus:outline-none focus:border-amber-400 transition-colors"
                          />
                        </div>
                        <div>
                          <label className="text-gray-600 text-[10px] block mb-1">Subtotal</label>
                          <div className="bg-[#0d0d0d] border border-[#1a1a1a] rounded-lg px-2 py-2 text-amber-400 text-xs font-bold">
                            {formatPrice(it.quantity * it.unit_cost)}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Notas */}
              <div>
                <label className="text-gray-400 text-xs font-medium block mb-1.5">
                  Notas <span className="text-gray-600 font-normal">(opcional)</span>
                </label>
                <textarea
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder="Observaciones, número de remito..."
                  rows={2}
                  className="w-full bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl px-3 py-2.5 text-white text-sm placeholder:text-gray-600 focus:outline-none focus:border-amber-400 resize-none transition-colors"
                />
              </div>
            </div>

            {/* Footer */}
            <div className="p-5 border-t border-[#2a2a2a] shrink-0 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-gray-400 text-sm">Total de la compra</span>
                <span className="text-white font-black text-2xl">{formatPrice(formTotal)}</span>
              </div>
              <button
                onClick={save}
                disabled={saving || items.every(it => !it.product_name)}
                className="w-full py-3 bg-amber-400 text-black font-black rounded-xl hover:bg-amber-300 transition-colors disabled:opacity-40 disabled:cursor-not-allowed text-sm"
              >
                {saving ? 'Guardando...' : 'Guardar compra'}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
