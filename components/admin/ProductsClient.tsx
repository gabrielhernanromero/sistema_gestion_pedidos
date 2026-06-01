'use client'

import { useRef, useState } from 'react'
import {
  Plus, Pencil, Trash2, ToggleLeft, ToggleRight, Star,
  ImagePlus, Loader2, Copy, ArrowUpDown, Search,
} from 'lucide-react'
import type { Product, Category, Extra, Combo } from '@/lib/types'
import { formatPrice, calculateSalePrice, calculateMargin } from '@/lib/cart'
import { toast } from 'sonner'
import Image from 'next/image'

// ── Admin API helpers (service role key, bypasa RLS) ─────────────────────────
const adminFetch = async (url: string, method: string, body: Record<string, unknown>) => {
  const res  = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  const json = await res.json()
  if (!res.ok) throw new Error(json.error ?? 'Error del servidor')
  return json
}

interface RecipeRow {
  product_id: string
  quantity_needed: number
  stock_item: { id: string; name: string; cost_per_unit: number; unit: string } | null
}

interface Props {
  products: Product[]
  categories: Category[]
  extras: Extra[]
  combos: Combo[]
  recipeProductIds: string[]
  stockItems: { id: string; name: string; cost_per_unit: number; unit: string }[]
  recipes: RecipeRow[]
}

type SortKey = 'name' | 'base_price' | 'margin' | 'stock'
type SortDir = 'asc' | 'desc'

// ── Confirm dialog propio ──────────────────────────────────────────────────
function ConfirmDialog({
  message,
  onConfirm,
  onCancel,
}: {
  message: string
  onConfirm: () => void
  onCancel: () => void
}) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70" onClick={onCancel} />
      <div className="relative bg-[#111] border border-[#2a2a2a] rounded-2xl p-6 max-w-sm w-full space-y-4">
        <p className="text-white text-sm">{message}</p>
        <div className="flex gap-3">
          <button onClick={onCancel} className="flex-1 h-10 bg-[#1a1a1a] border border-[#2a2a2a] text-gray-400 rounded-xl text-sm hover:text-white transition-colors">
            Cancelar
          </button>
          <button onClick={onConfirm} className="flex-1 h-10 bg-red-500 hover:bg-red-400 text-white font-bold rounded-xl text-sm transition-colors">
            Eliminar
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Edición inline de stock ────────────────────────────────────────────────
function StockCell({ product, onUpdate }: { product: Product; onUpdate: (id: string, stock: number) => void }) {
  const [editing, setEditing] = useState(false)
  const [val, setVal] = useState(product.stock.toString())

  const commit = async () => {
    const n = parseInt(val)
    if (isNaN(n)) { setEditing(false); setVal(product.stock.toString()); return }
    try {
      await adminFetch('/api/admin/productos', 'PATCH', { id: product.id, action: 'stock', stock: n })
      onUpdate(product.id, n)
      setEditing(false)
    } catch { toast.error('Error al actualizar stock') }
    toast.success('Stock actualizado')
  }

  if (editing) {
    return (
      <input
        autoFocus
        type="number"
        value={val}
        onChange={(e) => setVal(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => { if (e.key === 'Enter') commit(); if (e.key === 'Escape') setEditing(false) }}
        className="w-20 bg-[#1a1a1a] border border-amber-400 rounded-lg px-2 py-1 text-white text-sm outline-none text-center"
      />
    )
  }

  return (
    <button
      onClick={() => setEditing(true)}
      className="text-gray-400 text-sm hover:text-white transition-colors px-2 py-1 rounded hover:bg-[#2a2a2a]"
      title="Click para editar"
    >
      {product.stock === -1 ? '∞' : product.stock}
    </button>
  )
}

// ── Componente principal ───────────────────────────────────────────────────
export default function ProductsClient({ products: initial, categories, extras, combos: initialCombos, recipeProductIds, stockItems, recipes: initialRecipes }: Props) {
  const [products, setProducts] = useState(initial)
  const [combos, setCombos] = useState(initialCombos)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Product | null>(null)
  const [showRecipePicker, setShowRecipePicker] = useState(false)
  const [showComboForm, setShowComboForm] = useState(false)
  const [editingCombo, setEditingCombo] = useState<Combo | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)
  const [confirmDeleteCombo, setConfirmDeleteCombo] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [catFilter, setCatFilter] = useState<string>('all')
  const [activeFilter, setActiveFilter] = useState<'all' | 'active' | 'inactive'>('all')
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir }>({ key: 'name', dir: 'asc' })

  // Products with recipes that are NOT yet in the products list (available to add)
  const availableRecipeProducts = recipeProductIds
    .map((id) => {
      const existing = products.find((p) => p.id === id)
      return existing ? { id, name: existing.name, alreadyInMenu: true } : null
    })
    .filter(Boolean) as { id: string; name: string; alreadyInMenu: boolean }[]

  const showingCombos = catFilter === 'combos'

  const handleDeleteCombo = async (id: string) => {
    try {
      await adminFetch('/api/admin/combos', 'DELETE', { id })
      setCombos((prev) => prev.filter((c) => c.id !== id))
      toast.success('Combo eliminado')
    } catch { toast.error('Error al eliminar combo') }
    setConfirmDeleteCombo(null)
  }

  const handleToggleCombo = async (combo: Combo) => {
    try {
      await adminFetch('/api/admin/combos', 'PATCH', { id: combo.id, action: 'toggle', is_active: !combo.is_active })
      setCombos((prev) => prev.map((c) => (c.id === combo.id ? { ...c, is_active: !c.is_active } : c)))
    } catch { toast.error('Error al cambiar estado') }
  }

  const handleComboSaved = (combo: Combo) => {
    setCombos((prev) => {
      const exists = prev.find((c) => c.id === combo.id)
      return exists ? prev.map((c) => (c.id === combo.id ? combo : c)) : [combo, ...prev]
    })
    setShowComboForm(false)
    setEditingCombo(null)
  }

  const handleEdit = (p: Product) => { setEditing(p); setShowForm(true) }

  const handleDelete = async (id: string) => {
    try {
      await adminFetch('/api/admin/productos', 'DELETE', { id })
      setProducts((prev) => prev.filter((p) => p.id !== id))
      toast.success('Producto eliminado')
    } catch { toast.error('Error al eliminar producto') }
    setConfirmDelete(null)
  }

  const handleToggle = async (product: Product) => {
    try {
      await adminFetch('/api/admin/productos', 'PATCH', { id: product.id, action: 'toggle', is_active: !product.is_active })
      setProducts((prev) => prev.map((p) => (p.id === product.id ? { ...p, is_active: !p.is_active } : p)))
    } catch { toast.error('Error al cambiar estado') }
  }

  const handleDuplicate = async (product: Product) => {
    try {
      const data = await adminFetch('/api/admin/productos', 'POST', {
        name: `${product.name} (copia)`,
        description: product.description,
        category_id: product.category_id,
        image_url: product.image_url,
        base_price: product.base_price,
        cost_price: product.cost_price,
        stock: product.stock,
        is_featured: false,
        is_active: false,
        sort_order: product.sort_order,
      })
      setProducts((prev) => [data as Product, ...prev])
      toast.success('Producto duplicado (inactivo)')
    } catch { toast.error('Error al duplicar') }
  }

  const handleSaved = (product: Product) => {
    setProducts((prev) => {
      const exists = prev.find((p) => p.id === product.id)
      return exists ? prev.map((p) => (p.id === product.id ? product : p)) : [product, ...prev]
    })
    setShowForm(false)
    setEditing(null)
  }

  const handleStockUpdate = (id: string, stock: number) => {
    setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, stock } : p)))
  }

  const toggleSort = (key: SortKey) => {
    setSort((s) => s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' })
  }

  // KPIs
  const active = products.filter((p) => p.is_active)
  const margins = products.map((p) => calculateMargin(p.cost_price, p.base_price))
  const avgMargin = margins.length ? Math.round(margins.reduce((a, b) => a + b, 0) / margins.length) : 0
  const bestMargin = margins.length ? Math.max(...margins) : 0

  // Filtros
  const filtered = products
    .filter((p) => {
      if (search && !p.name.toLowerCase().includes(search.toLowerCase())) return false
      if (catFilter !== 'all' && p.category_id !== catFilter) return false
      if (activeFilter === 'active' && !p.is_active) return false
      if (activeFilter === 'inactive' && p.is_active) return false
      return true
    })
    .sort((a, b) => {
      let va: number | string = 0, vb: number | string = 0
      if (sort.key === 'name') { va = a.name; vb = b.name }
      if (sort.key === 'base_price') { va = a.base_price; vb = b.base_price }
      if (sort.key === 'margin') { va = calculateMargin(a.cost_price, a.base_price); vb = calculateMargin(b.cost_price, b.base_price) }
      if (sort.key === 'stock') { va = a.stock; vb = b.stock }
      if (va < vb) return sort.dir === 'asc' ? -1 : 1
      if (va > vb) return sort.dir === 'asc' ? 1 : -1
      return 0
    })

  const SortBtn = ({ col }: { col: SortKey }) => (
    <button onClick={() => toggleSort(col)} className="inline-flex items-center gap-1 hover:text-white transition-colors">
      <ArrowUpDown size={11} className={sort.key === col ? 'text-amber-400' : ''} />
    </button>
  )

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-white text-2xl font-black">Productos</h1>
          <p className="text-gray-500 text-sm">{products.length} productos · {active.length} activos · {combos.length} combos</p>
        </div>
        {showingCombos ? (
          <button
            onClick={() => { setEditingCombo(null); setShowComboForm(true) }}
            className="flex items-center gap-2 bg-amber-400 hover:bg-amber-300 text-black font-bold px-4 py-2.5 rounded-xl transition-colors"
          >
            <Plus size={18} /> Nuevo combo
          </button>
        ) : (
          <button
            onClick={() => {
              if (recipeProductIds.length === 0) {
                toast.error('Primero creá una receta en Stock → Recetas')
                return
              }
              setShowRecipePicker(true)
            }}
            className="flex items-center gap-2 bg-amber-400 hover:bg-amber-300 text-black font-bold px-4 py-2.5 rounded-xl transition-colors"
          >
            <Plus size={18} /> Nuevo producto
          </button>
        )}
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-4 gap-3">
        <div className="bg-[#111] border border-[#2a2a2a] rounded-2xl p-4">
          <p className="text-gray-500 text-xs font-medium">Total</p>
          <p className="text-white text-xl font-black mt-1">{products.length}</p>
          <p className="text-gray-600 text-xs">productos</p>
        </div>
        <div className="bg-[#111] border border-[#2a2a2a] rounded-2xl p-4">
          <p className="text-gray-500 text-xs font-medium">Activos</p>
          <p className="text-green-400 text-xl font-black mt-1">{active.length}</p>
          <p className="text-gray-600 text-xs">en el menú</p>
        </div>
        <div className="bg-[#111] border border-[#2a2a2a] rounded-2xl p-4">
          <p className="text-gray-500 text-xs font-medium">Margen promedio</p>
          <p className={`text-xl font-black mt-1 ${avgMargin >= 60 ? 'text-green-400' : avgMargin >= 40 ? 'text-yellow-400' : 'text-red-400'}`}>
            {avgMargin}%
          </p>
          <p className="text-gray-600 text-xs">de rentabilidad</p>
        </div>
        <div className="bg-[#111] border border-[#2a2a2a] rounded-2xl p-4">
          <p className="text-gray-500 text-xs font-medium">Mejor margen</p>
          <p className="text-amber-400 text-xl font-black mt-1">{bestMargin}%</p>
          <p className="text-gray-600 text-xs">producto top</p>
        </div>
      </div>

      {/* Búsqueda + filtros */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
          <input
            type="text"
            placeholder="Buscar producto..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-[#111] border border-[#2a2a2a] rounded-xl pl-9 pr-4 py-2.5 text-sm text-white placeholder:text-gray-600 focus:outline-none focus:border-amber-400/50"
          />
        </div>
        <div className="flex gap-2">
          {(['all', 'active', 'inactive'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setActiveFilter(f)}
              className={`px-3 py-2 rounded-xl text-sm font-medium transition-colors border ${
                activeFilter === f ? 'bg-amber-400 text-black border-amber-400' : 'bg-[#111] text-gray-400 border-[#2a2a2a] hover:text-white'
              }`}
            >
              {f === 'all' ? 'Todos' : f === 'active' ? 'Activos' : 'Inactivos'}
            </button>
          ))}
        </div>
      </div>

      {/* Filtro por categoría + Combos */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        <button
          onClick={() => setCatFilter('all')}
          className={`shrink-0 px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
            catFilter === 'all' ? 'bg-amber-400 text-black' : 'bg-[#1a1a1a] text-gray-400 border border-[#2a2a2a] hover:text-white'
          }`}
        >
          Todas ({products.length})
        </button>
        {categories.map((c) => {
          const count = products.filter((p) => p.category_id === c.id).length
          return (
            <button
              key={c.id}
              onClick={() => setCatFilter(c.id)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                catFilter === c.id ? 'bg-amber-400 text-black' : 'bg-[#1a1a1a] text-gray-400 border border-[#2a2a2a] hover:text-white'
              }`}
            >
              {c.icon} {c.name} ({count})
            </button>
          )
        })}
        {/* Combos al final */}
        <button
          onClick={() => setCatFilter('combos')}
          className={`shrink-0 px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
            catFilter === 'combos' ? 'bg-amber-400 text-black' : 'bg-[#1a1a1a] text-gray-400 border border-[#2a2a2a] hover:text-white'
          }`}
        >
          🍟 Combos ({combos.length})
        </button>
      </div>

      {/* Vista combos */}
      {showingCombos && (
        <div className="space-y-3">
          {combos.length === 0 && (
            <p className="text-gray-500 text-center py-16">No hay combos todavía</p>
          )}
          {combos.map((combo) => {
            const subtotal = combo.combo_items?.reduce((sum, ci) => {
              const prod = ci.product as unknown as { base_price: number } | undefined
              return sum + (prod?.base_price ?? 0) * ci.quantity
            }, 0) ?? 0
            const finalPrice = subtotal - (combo.combo_discount ?? 0)
            return (
              <div key={combo.id} className={`bg-[#111] border border-[#2a2a2a] rounded-2xl p-4 ${!combo.is_active ? 'opacity-50' : ''}`}>
                <div className="flex items-start gap-4">
                  <div className="relative w-14 h-14 rounded-xl overflow-hidden bg-[#2a2a2a] shrink-0">
                    {combo.image_url ? (
                      <Image src={combo.image_url} alt={combo.name} fill className="object-cover" sizes="56px" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-2xl">🍔</div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-white font-bold">{combo.name}</p>
                      <span className={`text-xs px-2 py-0.5 rounded-full border ${combo.is_active ? 'border-green-400/30 text-green-400 bg-green-400/10' : 'border-gray-600 text-gray-500 bg-gray-600/10'}`}>
                        {combo.is_active ? 'Activo' : 'Inactivo'}
                      </span>
                    </div>
                    {combo.description && <p className="text-gray-500 text-xs mt-0.5">{combo.description}</p>}
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {combo.combo_items?.map((ci) => {
                        const prod = ci.product as unknown as { name: string } | undefined
                        return (
                          <span key={ci.id} className="text-xs bg-[#2a2a2a] text-gray-300 px-2 py-1 rounded-lg">
                            {ci.quantity}x {prod?.name ?? 'Producto'}
                          </span>
                        )
                      })}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-amber-400 font-black text-lg">{formatPrice(finalPrice)}</p>
                    {combo.combo_discount > 0 && (
                      <>
                        <p className="text-gray-500 text-xs line-through">{formatPrice(subtotal)}</p>
                        <p className="text-green-400 text-xs">-{formatPrice(combo.combo_discount)}</p>
                      </>
                    )}
                  </div>
                  <div className="flex flex-col gap-1 shrink-0">
                    <button onClick={() => handleToggleCombo(combo)}>
                      {combo.is_active ? <ToggleRight size={24} className="text-green-400" /> : <ToggleLeft size={24} className="text-gray-600" />}
                    </button>
                    <button onClick={() => { setEditingCombo(combo); setShowComboForm(true) }} className="p-1 text-gray-400 hover:text-amber-400 transition-colors">
                      <Pencil size={15} />
                    </button>
                    <button onClick={() => setConfirmDeleteCombo(combo.id)} className="p-1 text-gray-400 hover:text-red-400 transition-colors">
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Tabla productos (oculta cuando se ven combos) */}
      {!showingCombos && <div className="bg-[#111] border border-[#2a2a2a] rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#2a2a2a]">
                <th className="text-left p-4 text-gray-500 text-xs font-semibold uppercase">
                  <span className="flex items-center gap-1">Producto <SortBtn col="name" /></span>
                </th>
                <th className="text-left p-4 text-gray-500 text-xs font-semibold uppercase hidden md:table-cell">Categoría</th>
                <th className="text-right p-4 text-gray-500 text-xs font-semibold uppercase">
                  <span className="flex items-center gap-1 justify-end">Precio <SortBtn col="base_price" /></span>
                </th>
                <th className="text-right p-4 text-gray-500 text-xs font-semibold uppercase hidden sm:table-cell">Costo</th>
                <th className="text-right p-4 text-gray-500 text-xs font-semibold uppercase hidden sm:table-cell">
                  <span className="flex items-center gap-1 justify-end">Margen <SortBtn col="margin" /></span>
                </th>
                <th className="text-center p-4 text-gray-500 text-xs font-semibold uppercase hidden lg:table-cell">
                  <span className="flex items-center gap-1 justify-center">Stock <SortBtn col="stock" /></span>
                </th>
                <th className="text-center p-4 text-gray-500 text-xs font-semibold uppercase">Activo</th>
                <th className="p-4" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => {
                const margin = calculateMargin(p.cost_price, p.base_price)
                const profit = p.base_price - p.cost_price
                const cat = categories.find((c) => c.id === p.category_id)
                return (
                  <tr key={p.id} className={`border-b border-[#1a1a1a] hover:bg-[#1a1a1a] transition-colors ${!p.is_active ? 'opacity-50' : ''}`}>
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="relative w-10 h-10 rounded-lg overflow-hidden bg-[#2a2a2a] shrink-0">
                          {p.image_url ? (
                            <Image src={p.image_url} alt={p.name} fill className="object-cover" sizes="40px" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-lg">🍔</div>
                          )}
                        </div>
                        <div>
                          <p className="text-white font-semibold text-sm flex items-center gap-1">
                            {p.name}
                            {p.is_featured && <Star size={12} className="text-amber-400 fill-amber-400" />}
                          </p>
                          {p.product_variants && p.product_variants.length > 0 && (
                            <p className="text-gray-600 text-xs">
                              {p.product_variants.map((v) => v.name).join(' · ')}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="p-4 hidden md:table-cell">
                      <span className="text-gray-400 text-sm">{cat ? `${cat.icon} ${cat.name}` : '-'}</span>
                    </td>
                    <td className="p-4 text-right">
                      <span className="text-amber-400 font-bold">{formatPrice(p.base_price)}</span>
                    </td>
                    <td className="p-4 text-right hidden sm:table-cell">
                      <span className="text-gray-500 text-sm">{formatPrice(p.cost_price)}</span>
                    </td>
                    <td className="p-4 text-right hidden sm:table-cell">
                      <div className="flex flex-col items-end">
                        <span className={`text-sm font-bold ${margin >= 60 ? 'text-green-400' : margin >= 40 ? 'text-yellow-400' : 'text-red-400'}`}>
                          {margin}%
                        </span>
                        <span className="text-gray-600 text-xs">{formatPrice(profit)}</span>
                      </div>
                    </td>
                    <td className="p-4 text-center hidden lg:table-cell">
                      <StockCell product={p} onUpdate={handleStockUpdate} />
                    </td>
                    <td className="p-4 text-center">
                      <button onClick={() => handleToggle(p)}>
                        {p.is_active
                          ? <ToggleRight size={24} className="text-green-400" />
                          : <ToggleLeft size={24} className="text-gray-600" />}
                      </button>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-1 justify-end">
                        <button onClick={() => handleDuplicate(p)} className="p-1.5 text-gray-400 hover:text-blue-400 transition-colors" title="Duplicar">
                          <Copy size={15} />
                        </button>
                        <button onClick={() => handleEdit(p)} className="p-1.5 text-gray-400 hover:text-amber-400 transition-colors" title="Editar">
                          <Pencil size={15} />
                        </button>
                        <button onClick={() => setConfirmDelete(p.id)} className="p-1.5 text-gray-400 hover:text-red-400 transition-colors" title="Eliminar">
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <p className="text-gray-500 text-center py-12">
              {search || catFilter !== 'all' || activeFilter !== 'all' ? 'Sin resultados para este filtro' : 'No hay productos todavía'}
            </p>
          )}
        </div>
      </div>}

      {/* Modal producto */}
      {showForm && (
        <ProductForm
          product={editing}
          categories={categories}
          extras={extras}
          products={products}
          recipes={initialRecipes}
          onClose={() => { setShowForm(false); setEditing(null) }}
          onSaved={handleSaved}
        />
      )}

      {/* Recipe picker para nuevo producto */}
      {showRecipePicker && (
        <RecipePicker
          recipeProducts={availableRecipeProducts}
          recipes={initialRecipes}
          onSelect={(productId) => {
            const product = products.find((p) => p.id === productId) ?? null
            setShowRecipePicker(false)
            setEditing(product)
            setShowForm(true)
          }}
          onClose={() => setShowRecipePicker(false)}
        />
      )}

      {/* Confirm delete producto */}
      {confirmDelete && (
        <ConfirmDialog
          message="¿Eliminar este producto? Esta acción no se puede deshacer."
          onConfirm={() => handleDelete(confirmDelete)}
          onCancel={() => setConfirmDelete(null)}
        />
      )}

      {/* Modal combo */}
      {showComboForm && (
        <ComboForm
          combo={editingCombo}
          products={products}
          onClose={() => { setShowComboForm(false); setEditingCombo(null) }}
          onSaved={handleComboSaved}
        />
      )}

      {/* Confirm delete combo */}
      {confirmDeleteCombo && (
        <ConfirmDialog
          message="¿Eliminar este combo? Esta acción no se puede deshacer."
          onConfirm={() => handleDeleteCombo(confirmDeleteCombo)}
          onCancel={() => setConfirmDeleteCombo(null)}
        />
      )}
    </div>
  )
}

// =====================================================
// RECIPE PICKER - seleccionar producto con receta
// =====================================================
function RecipePicker({
  recipeProducts, recipes, onSelect, onClose,
}: {
  recipeProducts: { id: string; name: string; alreadyInMenu: boolean }[]
  recipes: RecipeRow[]
  onSelect: (productId: string) => void
  onClose: () => void
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70" onClick={onClose} />
      <div className="relative w-full max-w-md bg-[#111] border border-[#2a2a2a] rounded-2xl overflow-hidden max-h-[80vh] flex flex-col">
        <div className="p-5 border-b border-[#2a2a2a] flex items-center justify-between">
          <div>
            <h2 className="text-white font-bold">Agregar producto al menú</h2>
            <p className="text-gray-500 text-xs mt-0.5">Seleccioná un producto con receta definida</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white">✕</button>
        </div>
        <div className="overflow-y-auto p-3 space-y-2 flex-1">
          {recipeProducts.length === 0 && (
            <p className="text-gray-500 text-center py-8 text-sm">No hay productos con receta definida.<br/>Andá a Stock → Recetas para crear una.</p>
          )}
          {recipeProducts.map((rp) => {
            const productRecipes = recipes.filter((r) => r.product_id === rp.id)
            const totalCost = productRecipes.reduce(
              (sum, r) => sum + r.quantity_needed * (r.stock_item?.cost_per_unit ?? 0), 0
            )
            return (
              <button
                key={rp.id}
                onClick={() => onSelect(rp.id)}
                className="w-full text-left bg-[#1a1a1a] hover:bg-[#222] border border-[#2a2a2a] hover:border-amber-400/40 rounded-xl p-4 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span className="text-white font-semibold text-sm">{rp.name}</span>
                  <span className="text-amber-400 font-bold text-sm">${totalCost.toFixed(0)}</span>
                </div>
                <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                  {productRecipes.map((r, i) => (
                    <span key={i} className="text-xs bg-[#2a2a2a] text-gray-400 px-2 py-0.5 rounded-lg">
                      {r.quantity_needed} {r.stock_item?.unit} {r.stock_item?.name}
                    </span>
                  ))}
                </div>
                {rp.alreadyInMenu && (
                  <span className="text-xs text-gray-600 mt-1 block">Ya configurado en el menú — click para editar</span>
                )}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

// =====================================================
// PRODUCT FORM
// =====================================================
interface FormProps {
  product: Product | null
  categories: Category[]
  extras: Extra[]
  products: Product[]
  recipes: RecipeRow[]
  onClose: () => void
  onSaved: (p: Product) => void
}

function ProductForm({ product, categories, extras, products, recipes, onClose, onSaved }: FormProps) {
  // Calculate recipe cost for this product
  const productRecipes = product ? recipes.filter((r) => r.product_id === product.id) : []
  const recipeCost = productRecipes.reduce(
    (sum, r) => sum + r.quantity_needed * (r.stock_item?.cost_per_unit ?? 0), 0
  )
  const hasRecipe = productRecipes.length > 0
  const effectiveCost = hasRecipe ? recipeCost : (product?.cost_price ?? 0)

  const [form, setForm] = useState({
    name: product?.name ?? '',
    description: product?.description ?? '',
    category_id: product?.category_id ?? categories[0]?.id ?? '',
    image_url: product?.image_url ?? '',
    base_price: product?.base_price ?? calculateSalePrice(effectiveCost, 60),
    cost_price: effectiveCost,
    profit_pct: product ? calculateMargin(effectiveCost, product.base_price) : 60,
    stock: product?.stock ?? -1,
    is_featured: product?.is_featured ?? false,
    is_active: product?.is_active ?? true,
  })
  // Calcula los defaults de variantes basándose en el costo de ingredientes clave
  const getDefaultVariants = () => {
    if (product?.product_variants && product.product_variants.length > 0) {
      return product.product_variants.map((v) => ({ name: v.name, price_adjustment: v.price_adjustment }))
    }
    // Buscar medallón y cheddar en la receta del producto
    const medallon = productRecipes.find((r) =>
      r.stock_item?.name?.toLowerCase().includes('medall')
    )
    const cheddar = productRecipes.find((r) =>
      r.stock_item?.name?.toLowerCase().includes('cheddar') ||
      r.stock_item?.name?.toLowerCase().includes('feta') ||
      r.stock_item?.name?.toLowerCase().includes('queso')
    )
    const medallonCost = medallon?.stock_item?.cost_per_unit ?? 0
    const cheddarCost = cheddar?.stock_item?.cost_per_unit ?? 0
    // Simple = precio base (sin ajuste)
    // Doble  = Simple + costo de 1 medallón + 2 fetas de cheddar
    // Triple = Simple + costo de 2 medallones + 4 fetas de cheddar
    const dobleAdjust = Math.round((medallonCost * 1) + (cheddarCost * 2))
    const tripleAdjust = Math.round((medallonCost * 2) + (cheddarCost * 4))
    return [
      { name: 'Simple', price_adjustment: 0 },
      { name: 'Doble',  price_adjustment: dobleAdjust },
      { name: 'Triple', price_adjustment: tripleAdjust },
    ]
  }

  const [variants, setVariants] = useState<{ name: string; price_adjustment: number }[]>(getDefaultVariants())
  const [selectedExtraIds, setSelectedExtraIds] = useState<string[]>(
    product?.product_extras?.map((pe) => (pe as { stock_item: Extra }).stock_item.id) ?? []
  )
  const [loading, setLoading] = useState(false)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string>(product?.image_url ?? '')
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setImageFile(file)
    setImagePreview(URL.createObjectURL(file))
  }

  const uploadImage = async (): Promise<string | null> => {
    if (!imageFile) return form.image_url || null
    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', imageFile)
      const res  = await fetch('/api/admin/productos/upload', { method: 'POST', body: formData })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error)
      return json.url
    } catch {
      toast.error('Error al subir la imagen')
      return null
    } finally {
      setUploading(false)
    }
  }

  const suggestedPrice = calculateSalePrice(form.cost_price, form.profit_pct)
  const profit = form.base_price - form.cost_price
  const currentMargin = calculateMargin(form.cost_price, form.base_price)

  const set = (key: string, val: unknown) => setForm((f) => ({ ...f, [key]: val }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim()) { toast.error('El nombre es requerido'); return }
    setLoading(true)
    try {
      const uploadedUrl = await uploadImage()
      const payload = {
        name:        form.name.trim(),
        description: form.description || null,
        category_id: form.category_id || null,
        image_url:   uploadedUrl,
        base_price:  form.base_price,
        cost_price:  form.cost_price,
        stock:       form.stock,
        is_featured: form.is_featured,
        is_active:   form.is_active,
      }

      const savedProduct: Product = product
        ? await adminFetch('/api/admin/productos', 'PATCH', { id: product.id, ...payload, variants, stock_item_ids: selectedExtraIds })
        : await adminFetch('/api/admin/productos', 'POST', { ...payload, variants, stock_item_ids: selectedExtraIds })

      toast.success(product ? 'Producto actualizado' : 'Producto creado')
      onSaved(savedProduct)
    } catch (err) {
      toast.error('Error al guardar')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70" onClick={onClose} />
      <div className="relative w-full max-w-2xl bg-[#111] border border-[#2a2a2a] rounded-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-5 border-b border-[#2a2a2a] flex items-center justify-between">
          <h2 className="text-white font-bold">{product ? 'Editar producto' : 'Nuevo producto'}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-5 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <FormInput label="Nombre *" value={form.name} onChange={(v) => set('name', v)} required />
            </div>
            <div className="col-span-2">
              <label className="block text-gray-400 text-xs font-medium mb-1">Descripción</label>
              <textarea
                value={form.description}
                onChange={(e) => set('description', e.target.value)}
                rows={2}
                className="w-full bg-[#1a1a1a] border border-[#2a2a2a] focus:border-amber-400 rounded-xl px-4 py-3 text-white text-sm outline-none transition-colors resize-none"
              />
            </div>
            <div>
              <label className="block text-gray-400 text-xs font-medium mb-1">Categoría</label>
              <select
                value={form.category_id}
                onChange={(e) => set('category_id', e.target.value)}
                className="w-full bg-[#1a1a1a] border border-[#2a2a2a] focus:border-amber-400 rounded-xl px-4 py-3 text-white text-sm outline-none"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.icon} {c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-gray-400 text-xs font-medium mb-1">Imagen</label>
              <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full h-24 bg-[#1a1a1a] border border-dashed border-[#3a3a3a] hover:border-amber-400/50 rounded-xl flex items-center justify-center gap-3 transition-colors overflow-hidden relative"
              >
                {imagePreview ? (
                  <>
                    <Image src={imagePreview} alt="preview" fill className="object-cover" sizes="200px" unoptimized={imagePreview.startsWith('blob:')} />
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                      <ImagePlus size={20} className="text-white" />
                    </div>
                  </>
                ) : (
                  <div className="flex flex-col items-center gap-1 text-gray-500">
                    <ImagePlus size={22} />
                    <span className="text-xs">Seleccionar imagen</span>
                  </div>
                )}
                {uploading && (
                  <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                    <Loader2 size={24} className="text-amber-400 animate-spin" />
                  </div>
                )}
              </button>
            </div>
          </div>

          {/* Receta (read-only) */}
          {hasRecipe && (
            <div className="bg-[#1a1a1a] border border-green-500/30 rounded-xl p-4 space-y-2">
              <h3 className="text-green-400 font-bold text-sm flex items-center gap-2">🧾 Receta definida</h3>
              <div className="space-y-1">
                {productRecipes.map((r, i) => {
                  const lineCost = r.quantity_needed * (r.stock_item?.cost_per_unit ?? 0)
                  return (
                    <div key={i} className="flex items-center justify-between text-xs">
                      <span className="text-gray-400">{r.quantity_needed} {r.stock_item?.unit} {r.stock_item?.name}</span>
                      <span className="text-gray-500">{formatPrice(lineCost)}</span>
                    </div>
                  )
                })}
              </div>
              <div className="pt-2 border-t border-[#2a2a2a] flex items-center justify-between">
                <span className="text-gray-400 text-xs font-medium">Costo de producción</span>
                <span className="text-amber-400 font-black text-lg">{formatPrice(recipeCost)}</span>
              </div>
              <p className="text-gray-600 text-xs">El costo se actualiza automáticamente desde la receta.</p>
            </div>
          )}

          {/* Calculadora de rentabilidad */}
          <div className="bg-[#1a1a1a] border border-amber-400/30 rounded-xl p-4 space-y-3">
            <h3 className="text-amber-400 font-bold text-sm">Calculadora de rentabilidad</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-gray-400 text-xs font-medium mb-1">Precio de costo ($)</label>
                <div className="w-full bg-[#222] border border-[#2a2a2a] rounded-xl px-4 py-3 text-amber-400 text-sm font-bold cursor-not-allowed">
                  {formatPrice(form.cost_price)}
                </div>
                {hasRecipe && <p className="text-gray-600 text-xs mt-0.5">Viene de la receta</p>}
              </div>
              <div>
                <label className="block text-gray-400 text-xs font-medium mb-1">
                  % de ganancia sobre el costo
                </label>
                <div className="flex items-center gap-2 mt-1">
                  <input
                    type="range"
                    min={0}
                    max={300}
                    value={form.profit_pct}
                    onChange={(e) => {
                      const pct = parseInt(e.target.value)
                      set('profit_pct', pct)
                      set('base_price', calculateSalePrice(form.cost_price, pct))
                    }}
                    className="flex-1 accent-amber-400"
                  />
                  <div className="relative w-20 shrink-0">
                    <input
                      type="number"
                      min={0}
                      max={9999}
                      value={form.profit_pct}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => {
                        const pct = Math.max(0, parseInt(e.target.value) || 0)
                        set('profit_pct', pct)
                        set('base_price', calculateSalePrice(form.cost_price, pct))
                      }}
                      className="w-full bg-[#111] border border-[#2a2a2a] focus:border-amber-400 rounded-lg px-2 py-1.5 text-white text-sm outline-none text-center pr-5"
                    />
                    <span className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 text-xs">%</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="bg-[#111] rounded-lg p-3 flex items-center justify-between">
              <span className="text-gray-400 text-sm">Precio sugerido</span>
              <span className="text-amber-400 font-black text-xl">{formatPrice(suggestedPrice)}</span>
            </div>
            <FormInput
              label="Precio de venta final ($)"
              value={form.base_price.toString()}
              onChange={(v) => set('base_price', parseFloat(v) || 0)}
              type="number"
            />
            {/* Resumen de margen real */}
            <div className="grid grid-cols-2 gap-2 pt-1">
              <div className="bg-[#111] rounded-lg p-2.5 text-center">
                <p className="text-gray-500 text-xs">Ganancia</p>
                <p className={`font-bold text-sm ${profit >= 0 ? 'text-green-400' : 'text-red-400'}`}>{formatPrice(profit)}</p>
              </div>
              <div className="bg-[#111] rounded-lg p-2.5 text-center">
                <p className="text-gray-500 text-xs">Margen real</p>
                <p className={`font-bold text-sm ${currentMargin >= 60 ? 'text-green-400' : currentMargin >= 40 ? 'text-yellow-400' : 'text-red-400'}`}>
                  {currentMargin}%
                </p>
              </div>
            </div>
          </div>

          {/* Info: la receta se gestiona desde Stock → Recetas */}
          {!hasRecipe && (
            <div className="bg-[#1a1a1a] border border-yellow-500/30 rounded-xl p-3">
              <p className="text-yellow-400 text-xs font-medium">⚠️ Este producto no tiene receta definida.</p>
              <p className="text-gray-500 text-xs mt-1">Andá a Stock → Recetas para crear una y el costo se calculará automáticamente.</p>
            </div>
          )}

          {/* Variantes */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-gray-400 text-xs font-semibold">Variantes de precio</label>
              <button
                type="button"
                onClick={() => setVariants((v) => [...v, { name: '', price_adjustment: 0 }])}
                className="text-amber-400 text-xs hover:text-amber-300"
              >
                + Agregar variante
              </button>
            </div>
            <p className="text-gray-600 text-xs mb-2">
              Simple = precio base de la receta · Doble = Simple + 1 medallón + 2 fetas cheddar · Triple = Simple + 2 medallones + 4 fetas cheddar. Editá nombre y precio libremente.
            </p>
            <div className="space-y-2">
              {variants.map((v, i) => (
                <div key={i} className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-3 space-y-1.5">
                  <div className="flex gap-2 items-center">
                    <input
                      value={v.name}
                      onChange={(e) => setVariants((prev) => prev.map((vv, ii) => ii === i ? { ...vv, name: e.target.value } : vv))}
                      placeholder="Nombre (ej: Simple)"
                      className="flex-1 bg-[#111] border border-[#2a2a2a] focus:border-amber-400/40 rounded-lg px-3 py-2 text-white text-sm outline-none"
                    />
                    <div className="relative w-32 shrink-0">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-xs">$</span>
                      <input
                        type="number"
                        value={form.base_price + v.price_adjustment}
                        onChange={(e) => {
                          const finalPrice = parseFloat(e.target.value) || 0
                          setVariants((prev) => prev.map((vv, ii) => ii === i ? { ...vv, price_adjustment: finalPrice - form.base_price } : vv))
                        }}
                        placeholder="Precio"
                        className="w-full bg-[#111] border border-[#2a2a2a] focus:border-amber-400/40 rounded-lg px-3 py-2 pl-7 text-amber-400 font-bold text-sm outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setVariants((prev) => prev.filter((_, ii) => ii !== i))}
                      className="text-gray-500 hover:text-red-400 px-2"
                    >
                      ✕
                    </button>
                  </div>
                  {v.price_adjustment === 0 ? (
                    <p className="text-gray-600 text-xs pl-1">Precio base de la receta</p>
                  ) : v.price_adjustment > 0 ? (
                    <p className="text-gray-600 text-xs pl-1">
                      +{formatPrice(v.price_adjustment)} sobre Simple
                      {v.name.toLowerCase() === 'doble' && ' (1 medallón + 2 fetas cheddar)'}
                      {v.name.toLowerCase() === 'triple' && ' (2 medallones + 4 fetas cheddar)'}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          </div>

          {/* Extras disponibles para este producto */}
          <div>
            <label className="text-gray-400 text-xs font-semibold block mb-2">
              Extras disponibles
              <span className="text-gray-600 font-normal ml-1">(los que el cliente puede agregar al pedir)</span>
            </label>
            {extras.length === 0 ? (
              <p className="text-gray-600 text-xs">No hay ingredientes marcados como extra. Marcalos desde Stock &amp; Recetas.</p>
            ) : (
              <div className="grid grid-cols-2 gap-1.5">
                {extras.map((extra) => {
                  const checked = selectedExtraIds.includes(extra.id)
                  return (
                    <label
                      key={extra.id}
                      className={`flex items-center gap-2 p-2.5 rounded-lg border cursor-pointer transition-colors ${
                        checked ? 'border-amber-400/40 bg-amber-400/5' : 'border-[#2a2a2a] bg-[#1a1a1a] hover:border-[#3a3a3a]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setSelectedExtraIds((prev) =>
                            prev.includes(extra.id)
                              ? prev.filter((id) => id !== extra.id)
                              : [...prev, extra.id]
                          )
                        }
                        className="accent-amber-400 shrink-0"
                      />
                      <span className={`text-xs flex-1 min-w-0 ${checked ? 'text-amber-400' : 'text-gray-300'}`}>
                        {extra.name}
                      </span>
                      <span className="text-gray-500 text-xs shrink-0">+{formatPrice(extra.price)}</span>
                    </label>
                  )
                })}
              </div>
            )}
          </div>

          {/* Opciones */}
          <div className="grid grid-cols-3 gap-3">
            <FormInput
              label="Stock (-1 = infinito)"
              value={form.stock.toString()}
              onChange={(v) => set('stock', parseInt(v) || -1)}
              type="number"
            />
            <div className="flex flex-col gap-2 pt-5">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={form.is_featured} onChange={(e) => set('is_featured', e.target.checked)} className="accent-amber-400" />
                <span className="text-gray-400 text-sm">Destacado</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={form.is_active} onChange={(e) => set('is_active', e.target.checked)} className="accent-amber-400" />
                <span className="text-gray-400 text-sm">Activo</span>
              </label>
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 h-11 bg-[#1a1a1a] border border-[#2a2a2a] text-gray-400 rounded-xl transition-colors hover:text-white">
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 h-11 bg-amber-400 hover:bg-amber-300 disabled:bg-gray-600 text-black font-bold rounded-xl transition-colors"
            >
              {loading ? 'Guardando...' : 'Guardar producto'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// =====================================================
// COMBO FORM
// =====================================================
function ComboForm({
  combo, products, onClose, onSaved,
}: {
  combo: Combo | null
  products: Product[]
  onClose: () => void
  onSaved: (c: Combo) => void
}) {
  const [form, setForm] = useState({
    name: combo?.name ?? '',
    description: combo?.description ?? '',
    combo_discount: combo?.combo_discount ?? 0,
    is_active: combo?.is_active ?? true,
  })
  const [items, setItems] = useState<{ product_id: string; quantity: number }[]>(
    combo?.combo_items?.map((ci) => ({ product_id: ci.product_id ?? '', quantity: ci.quantity })) ?? []
  )
  const [loading, setLoading] = useState(false)
  const set = (key: string, val: unknown) => setForm((f) => ({ ...f, [key]: val }))
  const addItem = () => { const first = products[0]; if (!first) return; setItems((prev) => [...prev, { product_id: first.id, quantity: 1 }]) }
  const updateItem = (i: number, key: 'product_id' | 'quantity', val: string | number) => setItems((prev) => prev.map((it, idx) => idx === i ? { ...it, [key]: val } : it))
  const removeItem = (i: number) => setItems((prev) => prev.filter((_, idx) => idx !== i))
  const subtotal = items.reduce((sum, it) => { const prod = products.find((p) => p.id === it.product_id); return sum + (prod?.base_price ?? 0) * it.quantity }, 0)
  const finalPrice = subtotal - form.combo_discount

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim()) { toast.error('El nombre es requerido'); return }
    if (items.length === 0) { toast.error('Agregá al menos un producto al combo'); return }
    setLoading(true)
    try {
      const payload = { name: form.name.trim(), description: form.description || null, combo_discount: form.combo_discount, is_active: form.is_active }
      const savedCombo: Combo = combo
        ? await adminFetch('/api/admin/combos', 'PATCH', { id: combo.id, ...payload, items })
        : await adminFetch('/api/admin/combos', 'POST', { ...payload, items })
      toast.success(combo ? 'Combo actualizado' : 'Combo creado')
      onSaved(savedCombo)
    } catch (err) {
      toast.error('Error al guardar'); console.error(err)
    } finally { setLoading(false) }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70" onClick={onClose} />
      <div className="relative w-full max-w-lg bg-[#111] border border-[#2a2a2a] rounded-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-5 border-b border-[#2a2a2a] flex items-center justify-between">
          <h2 className="text-white font-bold">{combo ? 'Editar combo' : 'Nuevo combo'}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white">✕</button>
        </div>
        <form onSubmit={handleSubmit} className="overflow-y-auto p-5 space-y-4">
          <FormInput label="Nombre *" value={form.name} onChange={(v) => set('name', v)} required />
          <div>
            <label className="block text-gray-400 text-xs font-medium mb-1">Descripción</label>
            <textarea value={form.description} onChange={(e) => set('description', e.target.value)} rows={2} className="w-full bg-[#1a1a1a] border border-[#2a2a2a] focus:border-amber-400 rounded-xl px-4 py-3 text-white text-sm outline-none transition-colors resize-none" />
          </div>
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-gray-400 text-xs font-semibold">Productos del combo</label>
              <button type="button" onClick={addItem} className="text-amber-400 text-xs hover:text-amber-300">+ Agregar</button>
            </div>
            <div className="space-y-2">
              {items.map((it, i) => (
                <div key={i} className="flex gap-2 items-center">
                  <select value={it.product_id} onChange={(e) => updateItem(i, 'product_id', e.target.value)} className="flex-1 bg-[#1a1a1a] border border-[#2a2a2a] focus:border-amber-400 rounded-xl px-3 py-2 text-white text-sm outline-none">
                    {products.map((p) => <option key={p.id} value={p.id}>{p.name} — {formatPrice(p.base_price)}</option>)}
                  </select>
                  <input type="number" min={1} value={it.quantity} onChange={(e) => updateItem(i, 'quantity', parseInt(e.target.value) || 1)} className="w-16 bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl px-3 py-2 text-white text-sm outline-none text-center" />
                  <button type="button" onClick={() => removeItem(i)} className="text-gray-500 hover:text-red-400 px-1">✕</button>
                </div>
              ))}
              {items.length === 0 && <p className="text-gray-600 text-xs py-2">Ningún producto agregado aún</p>}
            </div>
          </div>
          <div className="bg-[#1a1a1a] border border-amber-400/30 rounded-xl p-4 space-y-3">
            <FormInput label="Descuento del combo ($)" value={form.combo_discount.toString()} onChange={(v) => set('combo_discount', parseFloat(v) || 0)} type="number" />
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-[#111] rounded-lg p-2.5 text-center"><p className="text-gray-500 text-xs">Subtotal</p><p className="text-gray-300 font-bold text-sm">{formatPrice(subtotal)}</p></div>
              <div className="bg-[#111] rounded-lg p-2.5 text-center"><p className="text-gray-500 text-xs">Precio final</p><p className="text-amber-400 font-black text-sm">{formatPrice(finalPrice)}</p></div>
            </div>
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.is_active} onChange={(e) => set('is_active', e.target.checked)} className="accent-amber-400" />
            <span className="text-gray-400 text-sm">Activo en el menú</span>
          </label>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 h-11 bg-[#1a1a1a] border border-[#2a2a2a] text-gray-400 rounded-xl hover:text-white transition-colors">Cancelar</button>
            <button type="submit" disabled={loading} className="flex-1 h-11 bg-amber-400 hover:bg-amber-300 disabled:bg-gray-600 text-black font-bold rounded-xl transition-colors">{loading ? 'Guardando...' : 'Guardar combo'}</button>
          </div>
        </form>
      </div>
    </div>
  )
}

function FormInput({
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
        className="w-full bg-[#1a1a1a] border border-[#2a2a2a] focus:border-amber-400 rounded-xl px-4 py-3 text-white text-sm outline-none transition-colors"
      />
    </div>
  )
}
