'use client'

import { useState } from 'react'
import { supabase } from '@/lib/supabase'
import { toast } from 'sonner'
import {
  Plus, Pencil, Trash2, X, AlertTriangle,
  Package, ChefHat, BarChart3, Check, GlassWater, Cake,
} from 'lucide-react'

// ─── Types ───────────────────────────────────────────────────────────────────

interface StockItem {
  id: string
  name: string
  quantity: number
  unit: string
  cost_per_unit: number
  min_quantity: number
  is_extra: boolean
  extra_price: number
  category?: string // 'ingrediente' | 'bebida' | 'extra'
}

interface Beverage {
  id: string
  name: string
  price: number
  combo_price: number
  is_active: boolean
  stock_item_id?: string | null
}

interface Dessert {
  id: string
  name: string
  base_price: number
  cost_price: number
  is_active: boolean
  category_id: string
}

interface Recipe {
  id: string
  product_id: string
  stock_item_id: string
  quantity_needed: number
  stock_item?: StockItem
}

interface Product {
  id: string
  name: string
  category_id: string
}

interface Props {
  initialStockItems: StockItem[]
  initialProducts: Product[]
  initialRecipes: Recipe[]
  initialBeverages: Beverage[]
  initialDesserts: Dessert[]
  dessertCategoryId: string | null
  beverageCategoryId?: string | null
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function stockStatus(item: StockItem): 'critical' | 'low' | 'ok' {
  if (item.quantity <= item.min_quantity) return 'critical'
  if (item.quantity <= item.min_quantity * 1.5) return 'low'
  return 'ok'
}

function calcProducible(
  productId: string,
  stockItems: StockItem[],
  recipes: Recipe[]
): { qty: number; bottleneck: string | null } {
  const productRecipes = recipes.filter((r) => r.product_id === productId)
  if (productRecipes.length === 0) return { qty: 0, bottleneck: null }

  let min = Infinity
  let bottleneck: string | null = null

  for (const r of productRecipes) {
    const si = stockItems.find((s) => s.id === r.stock_item_id)
    if (!si) continue
    const canMake = Math.floor(si.quantity / r.quantity_needed)
    if (canMake < min) {
      min = canMake
      bottleneck = si.name
    }
  }

  return { qty: min === Infinity ? 0 : min, bottleneck }
}

// ─── Main Component ───────────────────────────────────────────────────────────

type Tab = 'inventario' | 'recetas' | 'produccion'

export default function StockClient({ initialStockItems, initialProducts, initialRecipes, initialBeverages, initialDesserts, dessertCategoryId, beverageCategoryId = null }: Props) {
  const [tab, setTab] = useState<Tab>('inventario')
  const [stockItems, setStockItems] = useState<StockItem[]>(initialStockItems)
  const [products, setProducts] = useState<Product[]>(initialProducts)
  const [recipes, setRecipes] = useState<Recipe[]>(initialRecipes)
  const [beverages, setBeverages] = useState<Beverage[]>(initialBeverages)
  const [desserts, setDesserts] = useState<Dessert[]>(initialDesserts)

  const [editingItem, setEditingItem] = useState<StockItem | null>(null)
  const [editingBeverage, setEditingBeverage] = useState<Beverage | null>(null)
  const [editingDessert, setEditingDessert] = useState<Dessert | null>(null)
  const [showItemForm, setShowItemForm] = useState(false)
  const [editingRecipeProduct, setEditingRecipeProduct] = useState<Product | null>(null)
  const [showProductPicker, setShowProductPicker] = useState(false)

  const handleItemSaved = (item: StockItem) => {
    setStockItems((prev) => {
      const exists = prev.find((i) => i.id === item.id)
      return exists ? prev.map((i) => (i.id === item.id ? item : i)) : [item, ...prev]
    })
    setShowItemForm(false)
    setEditingItem(null)
    setEditingBeverage(null)
    setEditingDessert(null)
  }

  const handleBeverageSaved = (bev: Beverage) => {
    setBeverages((prev) => {
      const exists = prev.find((b) => b.id === bev.id)
      return exists ? prev.map((b) => b.id === bev.id ? bev : b) : [bev, ...prev]
    })
    setShowItemForm(false)
    setEditingBeverage(null)
  }

  const handleDessertSaved = (des: Dessert) => {
    setDesserts((prev) => {
      const exists = prev.find((d) => d.id === des.id)
      return exists ? prev.map((d) => d.id === des.id ? des : d) : [des, ...prev]
    })
    setShowItemForm(false)
    setEditingDessert(null)
  }

  const handleDeleteItem = async (id: string) => {
    if (!confirm('Eliminar? Se eliminaran tambien sus recetas.')) return
    // Si es una bebida, eliminar también el registro vinculado en beverages
    const linkedBev = beverages.find((b) => b.stock_item_id === id)
    if (linkedBev) {
      await fetch('/api/admin/bebidas', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: linkedBev.id }) })
      setBeverages((prev) => prev.filter((b) => b.id !== linkedBev.id))
    }
    const { error } = await supabase.from('stock_items').delete().eq('id', id)
    if (error) { toast.error('Error al eliminar'); return }
    setStockItems((prev) => prev.filter((i) => i.id !== id))
    setRecipes((prev) => prev.filter((r) => r.stock_item_id !== id))
    toast.success('Eliminado')
  }

  const handleDeleteBeverage = async (id: string) => {
    if (!confirm('Eliminar esta bebida?')) return
    const bev = beverages.find((b) => b.id === id)
    await fetch('/api/admin/bebidas', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) })
    // Si tiene stock_item vinculado, eliminarlo también
    if (bev?.stock_item_id) {
      await supabase.from('stock_items').delete().eq('id', bev.stock_item_id)
      setStockItems((prev) => prev.filter((i) => i.id !== bev.stock_item_id))
    }
    setBeverages((prev) => prev.filter((b) => b.id !== id))
    toast.success('Bebida eliminada')
  }

  const handleDeleteDessert = async (id: string) => {
    if (!confirm('Eliminar este postre?')) return
    const { error } = await supabase.from('products').delete().eq('id', id)
    if (error) { toast.error('Error al eliminar'); return }
    setDesserts((prev) => prev.filter((d) => d.id !== id))
    toast.success('Postre eliminado')
  }

  const handleDeleteRecipe = async (productId: string, productName: string) => {
    if (!confirm(`Eliminar toda la receta de "${productName}"?`)) return
    const { error } = await supabase.from('recipes').delete().eq('product_id', productId)
    if (error) { toast.error('Error al eliminar receta'); return }
    setRecipes((prev) => prev.filter((r) => r.product_id !== productId))
    toast.success('Receta eliminada')
  }

  const handleRecipesSaved = (productId: string, newRecipes: Recipe[], updatedName?: string) => {
    setRecipes((prev) => [
      ...prev.filter((r) => r.product_id !== productId),
      ...newRecipes,
    ])
    if (updatedName) {
      setProducts((prev) => prev.map((p) => p.id === productId ? { ...p, name: updatedName } : p))
    }
    setEditingRecipeProduct(null)
  }

  const TABS = [
    { id: 'inventario' as Tab, label: 'Inventario', icon: Package },
    { id: 'recetas' as Tab, label: 'Recetas', icon: ChefHat },
    { id: 'produccion' as Tab, label: 'Produccion', icon: BarChart3 },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-white text-2xl font-black">Stock & Recetas</h1>
        <p className="text-gray-500 text-sm">Gestion de ingredientes, formulas y capacidad de produccion</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-[#1a1a1a] p-1 rounded-xl w-fit">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              tab === id
                ? 'bg-amber-400 text-black'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Icon size={16} />
            {label}
          </button>
        ))}
      </div>

      {/* ── TAB: INVENTARIO ─────────────────────────────────────── */}
      {tab === 'inventario' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {stockItems.filter((i) => i.quantity <= i.min_quantity).length > 0 && (
                <span className="flex items-center gap-1.5 text-red-400 text-sm font-medium">
                  <AlertTriangle size={16} />
                  {stockItems.filter((i) => i.quantity <= i.min_quantity).length} con stock bajo
                </span>
              )}
            </div>
            <button
              onClick={() => { setEditingItem(null); setEditingBeverage(null); setEditingDessert(null); setShowItemForm(true) }}
              className="flex items-center gap-2 bg-amber-400 hover:bg-amber-300 text-black font-bold px-4 py-2.5 rounded-xl transition-colors"
            >
              <Plus size={18} /> Agregar
            </button>
          </div>

          <div className="bg-[#111] border border-[#2a2a2a] rounded-2xl overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#2a2a2a]">
                  <th className="text-left p-4 text-gray-500 text-xs font-semibold uppercase">Ingrediente</th>
                  <th className="text-right p-4 text-gray-500 text-xs font-semibold uppercase">Stock</th>
                  <th className="text-right p-4 text-gray-500 text-xs font-semibold uppercase hidden sm:table-cell">Minimo</th>
                  <th className="text-right p-4 text-gray-500 text-xs font-semibold uppercase hidden md:table-cell">Costo/ud</th>
                  <th className="p-4" />
                </tr>
              </thead>
              <tbody>
                {stockItems.map((item) => {
                  const status = stockStatus(item)
                  return (
                    <tr key={item.id} className="border-b border-[#1a1a1a] hover:bg-[#1a1a1a] transition-colors">
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <div className={`w-2 h-2 rounded-full shrink-0 ${
                            status === 'critical' ? 'bg-red-400' :
                            status === 'low' ? 'bg-yellow-400' : 'bg-green-400'
                          }`} />
                          <span className="text-white text-sm font-medium">{item.name}</span>
                          {item.category === 'bebida' && (
                            <span className="text-[10px] bg-blue-400/15 text-blue-400 border border-blue-400/30 px-1.5 py-0.5 rounded-full font-semibold shrink-0">BEBIDA</span>
                          )}
                          {item.is_extra && (
                            <span className="text-[10px] bg-amber-400/15 text-amber-400 border border-amber-400/30 px-1.5 py-0.5 rounded-full font-semibold shrink-0">
                              EXTRA +${item.extra_price}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-4 text-right">
                        <span className={`font-bold text-sm ${
                          status === 'critical' ? 'text-red-400' :
                          status === 'low' ? 'text-yellow-400' : 'text-white'
                        }`}>
                          {item.quantity} <span className="text-gray-500 font-normal">{item.unit}</span>
                        </span>
                      </td>
                      <td className="p-4 text-right hidden sm:table-cell">
                        <span className="text-gray-500 text-sm">{item.min_quantity} {item.unit}</span>
                      </td>
                      <td className="p-4 text-right hidden md:table-cell">
                        <span className="text-gray-400 text-sm">${item.cost_per_unit}</span>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-1 justify-end">
                          <button
                            onClick={() => {
                              const linkedBev = item.category === 'bebida' ? (beverages.find((b) => b.stock_item_id === item.id) ?? null) : null
                              setEditingItem(item)
                              setEditingBeverage(linkedBev)
                              setEditingDessert(null)
                              setShowItemForm(true)
                            }}
                            className="p-1.5 text-gray-400 hover:text-amber-400 transition-colors"
                          >
                            <Pencil size={16} />
                          </button>
                          <button
                            onClick={() => handleDeleteItem(item.id)}
                            className="p-1.5 text-gray-400 hover:text-red-400 transition-colors"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            {/* Bebidas huérfanas (creadas antes de esta versión, sin stock_item vinculado) */}
            {beverages.filter((b) => !b.stock_item_id).map((bev) => (
              <tr key={'bev-' + bev.id} className="border-b border-[#1a1a1a] hover:bg-[#1a1a1a] transition-colors">
                <td className="p-4">
                  <div className="flex items-center gap-2">
                    <GlassWater size={14} className="text-blue-400 shrink-0" />
                    <span className="text-white text-sm font-medium">{bev.name}</span>
                    <span className="text-[10px] bg-blue-400/15 text-blue-400 border border-blue-400/30 px-1.5 py-0.5 rounded-full font-semibold shrink-0">BEBIDA</span>
                    {!bev.is_active && <span className="text-[10px] bg-gray-600/30 text-gray-500 px-1.5 py-0.5 rounded-full">inactiva</span>}
                  </div>
                </td>
                <td className="p-4 text-right"><span className="text-gray-400 text-sm">${bev.price.toLocaleString('es-AR')}</span></td>
                <td className="p-4 text-right hidden sm:table-cell"><span className="text-gray-500 text-sm">combo: ${bev.combo_price.toLocaleString('es-AR')}</span></td>
                <td className="p-4 text-right hidden md:table-cell"><span className="text-gray-600 text-sm">—</span></td>
                <td className="p-4">
                  <div className="flex items-center gap-1 justify-end">
                    <button onClick={() => { setEditingBeverage(bev); setEditingItem(null); setEditingDessert(null); setShowItemForm(true) }} className="p-1.5 text-gray-400 hover:text-amber-400 transition-colors"><Pencil size={16} /></button>
                    <button onClick={() => handleDeleteBeverage(bev.id)} className="p-1.5 text-gray-400 hover:text-red-400 transition-colors"><Trash2 size={16} /></button>
                  </div>
                </td>
              </tr>
            ))}

            {/* Postres */}
            {desserts.map((des) => (
              <tr key={'des-' + des.id} className="border-b border-[#1a1a1a] hover:bg-[#1a1a1a] transition-colors">
                <td className="p-4">
                  <div className="flex items-center gap-2">
                    <Cake size={14} className="text-pink-400 shrink-0" />
                    <span className="text-white text-sm font-medium">{des.name}</span>
                    <span className="text-[10px] bg-pink-400/15 text-pink-400 border border-pink-400/30 px-1.5 py-0.5 rounded-full font-semibold shrink-0">POSTRE</span>
                    {!des.is_active && <span className="text-[10px] bg-gray-600/30 text-gray-500 px-1.5 py-0.5 rounded-full">inactivo</span>}
                  </div>
                </td>
                <td className="p-4 text-right"><span className="text-gray-400 text-sm">${des.base_price.toLocaleString('es-AR')}</span></td>
                <td className="p-4 text-right hidden sm:table-cell"><span className="text-gray-600 text-sm">—</span></td>
                <td className="p-4 text-right hidden md:table-cell"><span className="text-gray-400 text-sm">${des.cost_price.toLocaleString('es-AR')}</span></td>
                <td className="p-4">
                  <div className="flex items-center gap-1 justify-end">
                    <button onClick={() => { setEditingDessert(des); setEditingItem(null); setEditingBeverage(null); setShowItemForm(true) }} className="p-1.5 text-gray-400 hover:text-amber-400 transition-colors"><Pencil size={16} /></button>
                    <button onClick={() => handleDeleteDessert(des.id)} className="p-1.5 text-gray-400 hover:text-red-400 transition-colors"><Trash2 size={16} /></button>
                  </div>
                </td>
              </tr>
            ))}

            {stockItems.length === 0 && beverages.length === 0 && desserts.length === 0 && (
              <tr><td colSpan={5} className="text-center py-12 text-gray-500">No hay items cargados</td></tr>
            )}
          </div>
        </div>
      )}

      {/* ── TAB: RECETAS ────────────────────────────────────────── */}
      {tab === 'recetas' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-gray-500 text-sm">
              Defini que ingredientes necesita cada producto para calcular cuantos podes armar.
            </p>
            <button
              onClick={() => setShowProductPicker(true)}
              className="shrink-0 flex items-center gap-2 bg-amber-400 hover:bg-amber-300 text-black font-bold px-4 py-2.5 rounded-xl transition-colors text-sm"
            >
              <Plus size={16} /> Agregar Receta
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {products.map((product) => {
              const productRecipes = recipes.filter((r) => r.product_id === product.id)
              const totalCost = productRecipes.reduce(
                (sum, r) => sum + r.quantity_needed * (r.stock_item?.cost_per_unit ?? 0), 0
              )
              return (
                <div
                  key={product.id}
                  className="bg-[#111] border border-[#2a2a2a] rounded-xl p-4 flex items-start justify-between gap-3"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-white font-semibold text-sm">{product.name}</p>
                    {productRecipes.length > 0 ? (
                      <>
                        <ul className="mt-2 space-y-1">
                          {productRecipes.map((r) => {
                            const lineCost = r.quantity_needed * (r.stock_item?.cost_per_unit ?? 0)
                            return (
                              <li key={r.id} className="text-xs flex items-center justify-between gap-2">
                                <span className="text-gray-500 flex items-center gap-1.5">
                                  <Check size={10} className="text-green-400 shrink-0" />
                                  {r.quantity_needed} {r.stock_item?.unit ?? ''} {r.stock_item?.name ?? ''}
                                </span>
                                <span className="text-gray-600 shrink-0">${lineCost.toFixed(2)}</span>
                              </li>
                            )
                          })}
                        </ul>
                        <div className="mt-2 pt-2 border-t border-[#2a2a2a] flex items-center justify-between">
                          <span className="text-gray-500 text-xs">Costo total</span>
                          <span className="text-amber-400 text-xs font-bold">${totalCost.toFixed(2)}</span>
                        </div>
                      </>
                    ) : (
                      <p className="text-gray-600 text-xs mt-1">Sin receta definida</p>
                    )}
                  </div>
                  <div className="flex flex-col gap-1.5 shrink-0">
                    <button
                      onClick={() => setEditingRecipeProduct(product)}
                      className="px-3 py-1.5 bg-[#1a1a1a] border border-[#2a2a2a] hover:border-amber-400/50 text-gray-400 hover:text-amber-400 text-xs rounded-lg transition-colors flex items-center gap-1.5"
                    >
                      <ChefHat size={13} />
                      {productRecipes.length > 0 ? 'Editar' : 'Definir'}
                    </button>
                    {productRecipes.length > 0 && (
                      <button
                        onClick={() => handleDeleteRecipe(product.id, product.name)}
                        className="px-3 py-1.5 bg-[#1a1a1a] border border-[#2a2a2a] hover:border-red-500/50 text-gray-600 hover:text-red-400 text-xs rounded-lg transition-colors flex items-center gap-1.5"
                      >
                        <Trash2 size={13} />
                        Eliminar
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* ── TAB: PRODUCCION ─────────────────────────────────────── */}
      {tab === 'produccion' && (
        <div className="space-y-4">
          <p className="text-gray-500 text-sm">
            Basado en el stock actual y las recetas definidas, estas son las unidades que podes armar hoy.
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {products
              .filter((p) => recipes.some((r) => r.product_id === p.id))
              .map((product) => {
                const { qty, bottleneck } = calcProducible(product.id, stockItems, recipes)
                const isGood = qty >= 10
                const isLow = qty > 0 && qty < 10
                return (
                  <div
                    key={product.id}
                    className={`bg-[#111] border rounded-xl p-4 ${
                      qty === 0 ? 'border-red-500/40' :
                      isLow ? 'border-yellow-500/40' : 'border-[#2a2a2a]'
                    }`}
                  >
                    <p className="text-white font-semibold text-sm mb-3">{product.name}</p>
                    <div className="flex items-end justify-between">
                      <div>
                        <span className={`text-4xl font-black ${
                          qty === 0 ? 'text-red-400' :
                          isLow ? 'text-yellow-400' : 'text-green-400'
                        }`}>
                          {qty}
                        </span>
                        <span className="text-gray-500 text-sm ml-1">unidades</span>
                      </div>
                    </div>
                    {bottleneck && qty < 15 && (
                      <p className="text-gray-600 text-xs mt-2 flex items-center gap-1">
                        <AlertTriangle size={11} className={qty === 0 ? 'text-red-400' : 'text-yellow-400'} />
                        Limitado por: {bottleneck}
                      </p>
                    )}
                    {/* Mini bar */}
                    <div className="mt-3 h-1.5 bg-[#2a2a2a] rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          qty === 0 ? 'bg-red-500' :
                          isLow ? 'bg-yellow-400' : 'bg-green-400'
                        }`}
                        style={{ width: `${Math.min(qty / 30 * 100, 100)}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            {products.filter((p) => recipes.some((r) => r.product_id === p.id)).length === 0 && (
              <div className="col-span-full text-center py-12">
                <ChefHat size={40} className="text-gray-700 mx-auto mb-3" />
                <p className="text-gray-500">No hay recetas definidas todavia.</p>
                <p className="text-gray-600 text-sm mt-1">Defini las recetas en la pestana "Recetas".</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── MODAL: Ingrediente / Bebida / Postre form ───────────── */}
      {showItemForm && (
        <StockItemForm
          item={editingItem}
          beverage={editingBeverage}
          dessert={editingDessert}
          dessertCategoryId={dessertCategoryId}
          beverageCategoryId={beverageCategoryId}
          onClose={() => { setShowItemForm(false); setEditingItem(null); setEditingBeverage(null); setEditingDessert(null) }}
          onSaved={handleItemSaved}
          onBeverageSaved={handleBeverageSaved}
          onDessertSaved={handleDessertSaved}
        />
      )}

      {/* ── MODAL: Recipe editor ─────────────────────────────────── */}
      {editingRecipeProduct && (
        <RecipeEditor
          product={editingRecipeProduct}
          stockItems={stockItems}
          currentRecipes={recipes.filter((r) => r.product_id === editingRecipeProduct.id)}
          onClose={() => setEditingRecipeProduct(null)}
          onSaved={handleRecipesSaved}
        />
      )}

      {/* ── MODAL: Product picker para agregar receta ────────────── */}
      {showProductPicker && (
        <NewRecipeProductPicker
          products={products}
          recipes={recipes}
          onSelect={(product) => {
            setProducts((prev) => {
              const exists = prev.find((p) => p.id === product.id)
              return exists ? prev : [...prev, product]
            })
            setEditingRecipeProduct(product)
            setShowProductPicker(false)
          }}
          onClose={() => setShowProductPicker(false)}
        />
      )}
    </div>
  )
}

// ─── New Recipe Product Picker ────────────────────────────────────────────────

function NewRecipeProductPicker({
  products,
  recipes,
  onSelect,
  onClose,
}: {
  products: Product[]
  recipes: Recipe[]
  onSelect: (product: Product) => void
  onClose: () => void
}) {
  const [mode, setMode] = useState<'select' | 'new'>(products.length > 0 ? 'select' : 'new')
  const [pickerSelected, setPickerSelected] = useState(
    products.find((p) => !recipes.some((r) => r.product_id === p.id))?.id ?? products[0]?.id ?? ''
  )
  const [newName, setNewName] = useState('')
  const [loading, setLoading] = useState(false)

  const handleCreate = async () => {
    const name = newName.trim()
    if (!name) { toast.error('Ingresá un nombre'); return }
    setLoading(true)
    try {
      const res = await fetch('/api/admin/productos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, base_price: 0, cost_price: 0, is_active: false, variants: [] }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      toast.success(`Producto "${name}" creado`)
      onSelect({ id: data.id, name: data.name, category_id: data.category_id ?? '' })
    } catch {
      toast.error('Error al crear el producto')
    } finally {
      setLoading(false)
    }
  }

  const handleSelectExisting = () => {
    const product = products.find((p) => p.id === pickerSelected)
    if (product) onSelect(product)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70" onClick={onClose} />
      <div className="relative w-full max-w-sm bg-[#111] border border-[#2a2a2a] rounded-2xl overflow-hidden">
        <div className="p-5 border-b border-[#2a2a2a] flex items-center justify-between">
          <h2 className="text-white font-bold">Nueva Receta</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <X size={18} />
          </button>
        </div>
        <div className="p-5 space-y-4">
          {/* Toggle crear / seleccionar */}
          <div className="flex gap-1 bg-[#1a1a1a] p-1 rounded-xl">
            <button
              onClick={() => setMode('new')}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${
                mode === 'new' ? 'bg-amber-400 text-black' : 'text-gray-400 hover:text-white'
              }`}
            >
              Crear nuevo
            </button>
            {products.length > 0 && (
              <button
                onClick={() => setMode('select')}
                className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${
                  mode === 'select' ? 'bg-amber-400 text-black' : 'text-gray-400 hover:text-white'
                }`}
              >
                Existente
              </button>
            )}
          </div>

          {mode === 'new' ? (
            <div>
              <label className="block text-gray-400 text-xs font-medium mb-1">Nombre del producto</label>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleCreate() }}
                placeholder="Ej: Hamburguesa Clásica"
                autoFocus
                className="w-full bg-[#1a1a1a] border border-[#2a2a2a] focus:border-amber-400 rounded-xl px-3 py-2.5 text-white text-sm outline-none"
              />
              <p className="text-gray-600 text-xs mt-1">Se creará el producto y podrás definir su receta a continuación.</p>
            </div>
          ) : (
            <div>
              <label className="block text-gray-400 text-xs font-medium mb-1">Seleccioná el producto</label>
              <select
                value={pickerSelected}
                onChange={(e) => setPickerSelected(e.target.value)}
                className="w-full bg-[#1a1a1a] border border-[#2a2a2a] focus:border-amber-400 rounded-xl px-3 py-2.5 text-white text-sm outline-none"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}{recipes.some((r) => r.product_id === p.id) ? ' (ya tiene receta)' : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="flex-1 h-11 bg-[#1a1a1a] border border-[#2a2a2a] text-gray-400 rounded-xl hover:text-white transition-colors"
            >
              Cancelar
            </button>
            <button
              onClick={mode === 'new' ? handleCreate : handleSelectExisting}
              disabled={loading || (mode === 'new' ? !newName.trim() : !pickerSelected)}
              className="flex-1 h-11 bg-amber-400 hover:bg-amber-300 disabled:bg-gray-600 text-black font-bold rounded-xl transition-colors"
            >
              {loading ? 'Creando...' : 'Continuar'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Stock Item Form ──────────────────────────────────────────────────────────

type Tipo = 'ingrediente' | 'bebida' | 'postre'

function StockItemForm({
  item, beverage, dessert, dessertCategoryId, beverageCategoryId, onClose, onSaved, onBeverageSaved, onDessertSaved,
}: {
  item: StockItem | null
  beverage: Beverage | null
  dessert: Dessert | null
  dessertCategoryId: string | null
  beverageCategoryId: string | null
  onClose: () => void
  onSaved: (item: StockItem) => void
  onBeverageSaved: (bev: Beverage) => void
  onDessertSaved: (des: Dessert) => void
}) {
  const initialTipo: Tipo = beverage ? 'bebida' : dessert ? 'postre' : 'ingrediente'
  const [tipo, setTipo] = useState<Tipo>(initialTipo)
  const isEdit = !!(item || beverage || dessert)

  // ── Ingrediente state ──
  const [ing, setIng] = useState({
    name: item?.name ?? '',
    quantity: item?.quantity ?? 0,
    unit: item?.unit ?? 'unidad',
    cost_per_unit: item?.cost_per_unit ?? 0,
    min_quantity: item?.min_quantity ?? 5,
    is_extra: item?.is_extra ?? false,
    extra_price: item?.extra_price ?? 0,
  })

  // ── Bebida state (incluye campos de stock para tracking de inventario) ──
  const [bev, setBev] = useState({
    name: beverage?.name ?? '',
    price: beverage?.price ?? 0,
    combo_price: beverage?.combo_price ?? 0,
    is_active: beverage?.is_active ?? true,
    // Campos de stock — se inicializan desde el stock_item vinculado (si existe)
    quantity: item?.quantity ?? 0,
    cost_per_unit: item?.cost_per_unit ?? 0,
    min_quantity: item?.min_quantity ?? 5,
  })

  // ── Postre state ──
  const [des, setDes] = useState({
    name: dessert?.name ?? '',
    base_price: dessert?.base_price ?? 0,
    cost_price: dessert?.cost_price ?? 0,
    is_active: dessert?.is_active ?? true,
  })

  const [loading, setLoading] = useState(false)
  const UNITS = ['unidad', 'gr', 'kg', 'ml', 'litros', 'porciones', 'paquetes', 'cucharadas']
  const setI = (k: string, v: unknown) => setIng((f) => ({ ...f, [k]: v }))
  const setB = (k: string, v: unknown) => setBev((f) => ({ ...f, [k]: v }))
  const setD = (k: string, v: unknown) => setDes((f) => ({ ...f, [k]: v }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      if (tipo === 'ingrediente') {
        if (item) {
          const { data, error } = await supabase.from('stock_items').update(ing).eq('id', item.id).select().single()
          if (error) throw error
          onSaved(data); toast.success('Ingrediente actualizado')
        } else {
          const { data, error } = await supabase.from('stock_items').insert(ing).select().single()
          if (error) throw error
          onSaved(data); toast.success('Ingrediente agregado')
        }
      } else if (tipo === 'bebida') {
        // 1. Guardar en stock_items (para tracking de inventario y uso en recetas)
        const stockPayload = {
          name: bev.name,
          quantity: bev.quantity,
          unit: 'unidad',
          cost_per_unit: bev.cost_per_unit,
          min_quantity: bev.min_quantity,
          is_extra: false,
          extra_price: 0,
          category: 'bebida',
        }
        let stockData: StockItem
        if (item) {
          const { data, error } = await supabase.from('stock_items').update(stockPayload).eq('id', item.id).select().single()
          if (error) throw error
          stockData = data
        } else {
          const { data, error } = await supabase.from('stock_items').insert(stockPayload).select().single()
          if (error) throw error
          stockData = data
        }
        // 2. Guardar en beverages (para precios en el menú)
        const method = beverage ? 'PATCH' : 'POST'
        const body = beverage
          ? { id: beverage.id, name: bev.name, price: bev.price, combo_price: bev.combo_price, is_active: bev.is_active, stock_item_id: stockData.id }
          : { name: bev.name, price: bev.price, combo_price: bev.combo_price, is_active: bev.is_active, stock_item_id: stockData.id }
        const res = await fetch('/api/admin/bebidas', { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
        const bevData: Beverage = await res.json()
        // 3. Auto-sync a products (si existe la categoría Bebidas)
        if (beverageCategoryId) {
          const prodPayload = { name: bev.name, base_price: bev.price, cost_price: bev.cost_per_unit, is_active: bev.is_active, category_id: beverageCategoryId }
          const { data: existingProd } = await supabase.from('products').select('id').eq('name', bev.name).eq('category_id', beverageCategoryId).maybeSingle()
          if (existingProd) {
            await supabase.from('products').update(prodPayload).eq('id', existingProd.id)
          } else {
            await supabase.from('products').insert({ ...prodPayload, is_active: true })
          }
        }
        onSaved(stockData)
        onBeverageSaved(bevData)
        toast.success(beverage ? 'Bebida actualizada' : 'Bebida agregada', {
          description: beverageCategoryId ? 'Disponible en inventario, recetas y Productos' : 'Disponible en inventario y recetas. Crea la categoria "Bebidas" en Productos para verla en el menu.',
        })
      } else {
        // postre → tabla products
        if (!dessertCategoryId) { toast.error('Crea primero la categoria "Postres" en Productos'); setLoading(false); return }
        if (dessert) {
          const { data, error } = await supabase.from('products').update({ name: des.name, base_price: des.base_price, cost_price: des.cost_price, is_active: des.is_active }).eq('id', dessert.id).select().single()
          if (error) throw error
          onDessertSaved(data); toast.success('Postre actualizado')
        } else {
          const { data, error } = await supabase.from('products').insert({ ...des, category_id: dessertCategoryId, stock: -1 }).select().single()
          if (error) throw error
          onDessertSaved(data); toast.success('Postre agregado')
        }
      }
    } catch {
      toast.error('Error al guardar')
    } finally {
      setLoading(false)
    }
  }

  const TIPOS: { id: Tipo; label: string; icon: React.ReactNode }[] = [
    { id: 'ingrediente', label: 'Ingrediente', icon: <Package size={14} /> },
    { id: 'bebida', label: 'Bebida', icon: <GlassWater size={14} /> },
    { id: 'postre', label: 'Postre', icon: <Cake size={14} /> },
  ]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70" onClick={onClose} />
      <div className="relative w-full max-w-md bg-[#111] border border-[#2a2a2a] rounded-2xl overflow-hidden">
        <div className="p-5 border-b border-[#2a2a2a] flex items-center justify-between">
          <h2 className="text-white font-bold">{isEdit ? 'Editar' : 'Agregar nuevo'}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white"><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">

          {/* Selector de tipo — solo en modo creación */}
          {!isEdit && (
            <div>
              <label className="block text-gray-400 text-xs font-medium mb-2">Tipo</label>
              <div className="flex gap-1 bg-[#1a1a1a] p-1 rounded-xl">
                {TIPOS.map(({ id, label, icon }) => (
                  <button key={id} type="button" onClick={() => setTipo(id)}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-sm font-medium transition-all ${tipo === id ? 'bg-amber-400 text-black' : 'text-gray-400 hover:text-white'}`}>
                    {icon}{label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* ── INGREDIENTE ── */}
          {tipo === 'ingrediente' && (<>
            <SInput label="Nombre *" value={ing.name} onChange={(v) => setI('name', v)} required />
            <div className="grid grid-cols-2 gap-3">
              <SInput label="Cantidad actual" value={ing.quantity.toString()} onChange={(v) => setI('quantity', parseFloat(v) || 0)} type="number" />
              <div>
                <label className="block text-gray-400 text-xs font-medium mb-1">Unidad</label>
                <select value={ing.unit} onChange={(e) => setI('unit', e.target.value)}
                  className="w-full bg-[#1a1a1a] border border-[#2a2a2a] focus:border-amber-400 rounded-xl px-3 py-2.5 text-white text-sm outline-none">
                  {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <SInput label="Costo por unidad ($)" value={ing.cost_per_unit.toString()} onChange={(v) => setI('cost_per_unit', parseFloat(v) || 0)} type="number" />
              <SInput label={`Stock minimo (${ing.unit})`} value={ing.min_quantity.toString()} onChange={(v) => setI('min_quantity', parseFloat(v) || 0)} type="number" />
            </div>
            <div className={`rounded-xl border transition-all ${ing.is_extra ? 'border-amber-400/50 bg-amber-400/5' : 'border-[#2a2a2a] bg-[#1a1a1a]'} p-3`}>
              <label className="flex items-center gap-3 cursor-pointer select-none">
                <div onClick={() => setI('is_extra', !ing.is_extra)}
                  className={`w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 transition-all cursor-pointer ${ing.is_extra ? 'border-amber-400 bg-amber-400' : 'border-gray-500'}`}>
                  {ing.is_extra && <Check size={12} className="text-black" />}
                </div>
                <div>
                  <p className={`text-sm font-semibold ${ing.is_extra ? 'text-amber-400' : 'text-white'}`}>Disponible como extra para clientes</p>
                  <p className="text-gray-500 text-xs mt-0.5">Aparece en el menu cuando el cliente arma su pedido</p>
                </div>
              </label>
              {ing.is_extra && (
                <div className="mt-3 pt-3 border-t border-amber-400/20">
                  <SInput label="Precio para el cliente ($)" value={ing.extra_price.toString()} onChange={(v) => setI('extra_price', parseFloat(v) || 0)} type="number" />
                </div>
              )}
            </div>
          </>)}

          {/* ── BEBIDA ── */}
          {tipo === 'bebida' && (<>
            <SInput label="Nombre *" value={bev.name} onChange={(v) => setB('name', v)} required />
            <div className="grid grid-cols-2 gap-3">
              <SInput label="Precio regular ($)" value={bev.price.toString()} onChange={(v) => setB('price', parseFloat(v) || 0)} type="number" />
              <SInput label="Precio en combo ($)" value={bev.combo_price.toString()} onChange={(v) => setB('combo_price', parseFloat(v) || 0)} type="number" />
            </div>
            <div className="border-t border-[#2a2a2a] pt-3 mt-1">
              <p className="text-gray-500 text-xs font-semibold uppercase mb-3">Inventario</p>
              <div className="grid grid-cols-2 gap-3">
                <SInput label="Stock actual (unidades)" value={bev.quantity.toString()} onChange={(v) => setB('quantity', parseFloat(v) || 0)} type="number" />
                <SInput label="Costo por unidad ($)" value={bev.cost_per_unit.toString()} onChange={(v) => setB('cost_per_unit', parseFloat(v) || 0)} type="number" />
              </div>
              <SInput label="Stock minimo (unidades)" value={bev.min_quantity.toString()} onChange={(v) => setB('min_quantity', parseFloat(v) || 0)} type="number" />
            </div>
            <p className="text-gray-600 text-xs">Se agrega al inventario y puede usarse como ingrediente en recetas de combos.{beverageCategoryId ? ' Se sincroniza automaticamente con la seccion Productos.' : ' Para que aparezca en Productos, crea la categoria "Bebidas" ahi.'}</p>
          </>)}

          {/* ── POSTRE ── */}
          {tipo === 'postre' && (<>
            <SInput label="Nombre *" value={des.name} onChange={(v) => setD('name', v)} required />
            <div className="grid grid-cols-2 gap-3">
              <SInput label="Precio de venta ($)" value={des.base_price.toString()} onChange={(v) => setD('base_price', parseFloat(v) || 0)} type="number" />
              <SInput label="Costo ($)" value={des.cost_price.toString()} onChange={(v) => setD('cost_price', parseFloat(v) || 0)} type="number" />
            </div>
            <p className="text-gray-600 text-xs">El postre aparece en el menu con un descuento configurable en Bebidas {">"} Descuentos.</p>
          </>)}

          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose} className="flex-1 h-11 bg-[#1a1a1a] border border-[#2a2a2a] text-gray-400 rounded-xl hover:text-white transition-colors">Cancelar</button>
            <button type="submit" disabled={loading}
              className="flex-1 h-11 bg-amber-400 hover:bg-amber-300 disabled:bg-gray-600 text-black font-bold rounded-xl transition-colors">
              {loading ? 'Guardando...' : 'Guardar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ─── Recipe Editor ────────────────────────────────────────────────────────────

function RecipeEditor({
  product,
  stockItems,
  currentRecipes,
  onClose,
  onSaved,
}: {
  product: Product
  stockItems: StockItem[]
  currentRecipes: Recipe[]
  onClose: () => void
  onSaved: (productId: string, recipes: Recipe[], updatedName?: string) => void
}) {
  const [productName, setProductName] = useState(product.name)
  const [rows, setRows] = useState<{ stock_item_id: string; quantity_needed: number; qty_input: string }[]>(
    currentRecipes.length > 0
      ? currentRecipes.map((r) => ({ stock_item_id: r.stock_item_id, quantity_needed: r.quantity_needed, qty_input: String(r.quantity_needed) }))
      : [{ stock_item_id: stockItems[0]?.id ?? '', quantity_needed: 0, qty_input: '0' }]
  )
  const [loading, setLoading] = useState(false)

  const addRow = () => setRows((r) => [...r, { stock_item_id: stockItems[0]?.id ?? '', quantity_needed: 0, qty_input: '0' }])
  const removeRow = (i: number) => setRows((r) => r.filter((_, ii) => ii !== i))
  const updateRow = (i: number, key: string, val: unknown) =>
    setRows((r) => r.map((row, ii) => (ii === i ? { ...row, [key]: val } : row)))

  const WHOLE_UNITS = new Set(['unidad', 'paquetes', 'porciones'])

  const isWholeUnit = (unit: string | undefined) => WHOLE_UNITS.has(unit ?? '')

  const parseQty = (raw: string, unit?: string): number => {
    if (isWholeUnit(unit)) {
      const n = parseInt(raw, 10)
      return isNaN(n) ? 0 : n
    }
    const normalized = raw.replace(',', '.')
    const n = parseFloat(normalized)
    return isNaN(n) ? 0 : n
  }

  const updateQtyInput = (i: number, raw: string) => {
    setRows((r) => r.map((row, ii) => {
      if (ii !== i) return row
      const si = stockItems.find((s) => s.id === row.stock_item_id)
      if (isWholeUnit(si?.unit)) {
        // Solo permitir dígitos enteros
        const filtered = raw.replace(/[^0-9]/g, '')
        return { ...row, qty_input: filtered, quantity_needed: parseInt(filtered || '0', 10) }
      }
      // Permitir dígitos, punto y coma (una sola vez)
      const filtered = raw.replace(/[^0-9.,]/g, '').replace(/([\.,].*?)[\.,]/g, '$1')
      return { ...row, qty_input: filtered, quantity_needed: parseQty(filtered, si?.unit) }
    }))
  }

  const handleSave = async () => {
    const validRows = rows.filter((r) => r.stock_item_id && r.quantity_needed > 0)
    if (validRows.length === 0) { toast.error('Agrega al menos un ingrediente'); return }

    setLoading(true)
    try {
      // Rename product if changed
      const trimmedName = productName.trim()
      if (trimmedName && trimmedName !== product.name) {
        const { error: nameError } = await supabase
          .from('products').update({ name: trimmedName }).eq('id', product.id)
        if (nameError) throw nameError
      }

      // Delete existing recipes for this product
      await supabase.from('recipes').delete().eq('product_id', product.id)

      // Insert new recipes
      const { data, error } = await supabase
        .from('recipes')
        .insert(validRows.map((r) => ({
          product_id: product.id,
          stock_item_id: r.stock_item_id,
          quantity_needed: r.quantity_needed,
        })))
        .select('*, stock_item:stock_items(*)')
      if (error) throw error

      toast.success('Receta guardada')
      onSaved(product.id, data ?? [], trimmedName !== product.name ? trimmedName : undefined)
    } catch {
      toast.error('Error al guardar la receta')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70" onClick={onClose} />
      <div className="relative w-full max-w-lg bg-[#111] border border-[#2a2a2a] rounded-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-5 border-b border-[#2a2a2a] flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <p className="text-gray-500 text-xs font-medium uppercase mb-1">Nombre del producto</p>
            <input
              type="text"
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              className="w-full bg-[#1a1a1a] border border-[#2a2a2a] focus:border-amber-400 rounded-xl px-3 py-2 text-white text-sm font-semibold outline-none transition-colors"
              placeholder="Nombre del producto..."
            />
            <p className="text-gray-600 text-xs mt-1.5">Ingredientes y cantidades necesarias por unidad</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white mt-1 shrink-0"><X size={18} /></button>
        </div>

        <div className="overflow-y-auto p-5 space-y-3 flex-1">
          {/* Column headers */}
          <div className="grid grid-cols-[1fr_140px_32px] gap-2 px-1">
            <span className="text-gray-500 text-xs font-semibold uppercase">Ingrediente</span>
            <span className="text-gray-500 text-xs font-semibold uppercase">Cantidad</span>
            <span />
          </div>

          {rows.map((row, i) => {
            const si = stockItems.find((s) => s.id === row.stock_item_id)
            return (
              <div key={i} className="grid grid-cols-[1fr_140px_32px] gap-2 items-center">
                <select
                  value={row.stock_item_id}
                  onChange={(e) => {
                    const newSi = stockItems.find((s) => s.id === e.target.value)
                    setRows((r) => r.map((row, ii) => {
                      if (ii !== i) return row
                      // Si la nueva unidad es entera, limpiar decimales del qty_input actual
                      const newQtyInput = isWholeUnit(newSi?.unit)
                        ? String(Math.floor(row.quantity_needed) || 0)
                        : row.qty_input
                      return { ...row, stock_item_id: e.target.value, qty_input: newQtyInput, quantity_needed: parseQty(newQtyInput, newSi?.unit) }
                    }))
                  }}
                  className="w-full bg-[#1a1a1a] border border-[#2a2a2a] focus:border-amber-400 rounded-xl px-3 py-2.5 text-white text-sm outline-none"
                >
                  {stockItems.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
                {/* Quantity + unit badge */}
                <div className="flex items-center bg-[#1a1a1a] border border-[#2a2a2a] focus-within:border-amber-400 rounded-xl overflow-hidden transition-colors">
                  <input
                    type="text"
                    inputMode={isWholeUnit(si?.unit) ? 'numeric' : 'decimal'}
                    value={row.qty_input}
                    onChange={(e) => updateQtyInput(i, e.target.value)}
                    onBlur={() => {
                      const n = parseQty(row.qty_input, si?.unit)
                      updateQtyInput(i, n === 0 ? '0' : String(n))
                    }}
                    className="flex-1 min-w-0 bg-transparent px-3 py-2.5 text-white text-sm outline-none text-center"
                    placeholder="0"
                  />
                  <span className="px-2.5 py-2.5 text-xs font-medium bg-[#252525] text-amber-400 border-l border-[#2a2a2a] shrink-0 whitespace-nowrap">
                    {si?.unit ?? '—'}
                  </span>
                </div>
                <button
                  onClick={() => removeRow(i)}
                  className="w-8 h-8 flex items-center justify-center text-gray-600 hover:text-red-400 transition-colors"
                >
                  <X size={14} />
                </button>
              </div>
            )
          })}

          <button
            onClick={addRow}
            className="flex items-center gap-2 text-amber-400 hover:text-amber-300 text-sm transition-colors"
          >
            <Plus size={16} /> Agregar ingrediente
          </button>
        </div>

        <div className="p-5 border-t border-[#2a2a2a] flex gap-3">
          <button onClick={onClose} className="flex-1 h-11 bg-[#1a1a1a] border border-[#2a2a2a] text-gray-400 rounded-xl hover:text-white transition-colors">
            Cancelar
          </button>
          <button
            onClick={handleSave}
            disabled={loading}
            className="flex-1 h-11 bg-amber-400 hover:bg-amber-300 disabled:bg-gray-600 text-black font-bold rounded-xl transition-colors"
          >
            {loading ? 'Guardando...' : 'Guardar receta'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Small Input ──────────────────────────────────────────────────────────────

function SInput({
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
