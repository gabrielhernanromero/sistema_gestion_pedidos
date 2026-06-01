'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  LayoutDashboard, Package, ShoppingBag, Users, Warehouse,
  Menu, X, ChevronRight, BarChart2, ShoppingCart,
  ChefHat, Settings, LogOut, Power,
} from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { toast } from 'sonner'

const NAV = [
  { href: '/admin/dashboard',      label: 'Dashboard',     icon: LayoutDashboard },
  { href: '/admin/productos',      label: 'Productos',     icon: Package },
  { href: '/admin/pedidos',        label: 'Pedidos',       icon: ShoppingBag },
  { href: '/admin/cocina',         label: 'Cocina',        icon: ChefHat },
  { href: '/admin/ventas',         label: 'Ventas',        icon: BarChart2 },
  { href: '/admin/compras',        label: 'Compras',       icon: ShoppingCart },
  { href: '/admin/clientes',       label: 'Clientes',      icon: Users },
  { href: '/admin/stock',          label: 'Stock',         icon: Warehouse },
  { href: '/admin/configuracion',  label: 'Configuración', icon: Settings },
]

export default function AdminSidebar() {
  const pathname = usePathname()
  const router   = useRouter()
  const [open, setOpen]           = useState(false)
  const [newOrders, setNewOrders] = useState(0)
  const [isOpen, setIsOpen]       = useState(true)
  const [toggling, setToggling]   = useState(false)

  // Reset badge al entrar a pedidos o cocina
  useEffect(() => {
    if (pathname.startsWith('/admin/pedidos') || pathname.startsWith('/admin/cocina')) {
      setNewOrders(0)
    }
  }, [pathname])

  // Fetch initial is_open setting
  useEffect(() => {
    fetch('/api/admin/settings')
      .then(r => r.json())
      .then(d => { if (d.is_open !== undefined) setIsOpen(d.is_open === 'true') })
      .catch(() => {})
  }, [])

  // Realtime: escuchar nuevos pedidos
  useEffect(() => {
    const channel = supabase
      .channel('sidebar-orders')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'orders' },
        (payload) => {
          const order = payload.new as { customer_name: string; total: number }
          setNewOrders(n => n + 1)
          toast.success(`🍔 Nuevo pedido de ${order.customer_name}`, {
            description: `$${Number(order.total).toLocaleString('es-AR')}`,
            duration: 8000,
          })
        }
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [])

  const toggleOpen = async () => {
    setToggling(true)
    const next = !isOpen
    setIsOpen(next)
    await fetch('/api/admin/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: 'is_open', value: String(next) }),
    })
    toast.success(next ? 'Negocio abierto ✓' : 'Negocio cerrado')
    setToggling(false)
  }

  const logout = async () => {
    await fetch('/api/admin/auth', { method: 'DELETE' })
    router.push('/admin/login')
    router.refresh()
  }

  const NavItems = () => (
    <ul className="space-y-1">
      {NAV.map(({ href, label, icon: Icon }) => {
        const active    = pathname.startsWith(href)
        const isPedidos = href === '/admin/pedidos'
        return (
          <li key={href}>
            <Link
              href={href}
              onClick={() => setOpen(false)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                active
                  ? 'bg-amber-400 text-black'
                  : 'text-gray-400 hover:text-white hover:bg-[#1a1a1a]'
              }`}
            >
              <Icon size={18} />
              {label}
              {isPedidos && newOrders > 0 && (
                <span className="ml-auto bg-red-500 text-white text-xs font-black w-5 h-5 rounded-full flex items-center justify-center animate-pulse">
                  {newOrders > 9 ? '9+' : newOrders}
                </span>
              )}
              {active && !isPedidos && <ChevronRight size={14} className="ml-auto" />}
            </Link>
          </li>
        )
      })}
    </ul>
  )

  return (
    <>
      {/* Mobile toggle */}
      <button
        onClick={() => setOpen(true)}
        className="md:hidden fixed top-4 left-4 z-50 w-9 h-9 bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl flex items-center justify-center text-white relative"
      >
        <Menu size={18} />
        {newOrders > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-black w-4 h-4 rounded-full flex items-center justify-center">
            {newOrders > 9 ? '9+' : newOrders}
          </span>
        )}
      </button>

      {/* Mobile overlay */}
      {open && (
        <div className="md:hidden fixed inset-0 z-40 bg-black/70" onClick={() => setOpen(false)} />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 bottom-0 z-50 w-60 bg-[#111] border-r border-[#2a2a2a] flex flex-col transition-transform md:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="p-5 border-b border-[#2a2a2a] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 bg-amber-400 rounded-full flex items-center justify-center">
              <span className="text-black font-black text-xs">B</span>
            </div>
            <span className="text-white font-bold">Bajoneras Admin</span>
          </div>
          <button onClick={() => setOpen(false)} className="md:hidden text-gray-400 hover:text-white">
            <X size={18} />
          </button>
        </div>

        {/* Nav */}
        <nav className="p-4 flex-1 overflow-y-auto">
          <NavItems />
        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-[#2a2a2a] space-y-2">
          {/* Toggle abierto/cerrado */}
          <button
            onClick={toggleOpen}
            disabled={toggling}
            className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
              isOpen
                ? 'bg-green-400/10 text-green-400 border border-green-400/30 hover:bg-green-400/20'
                : 'bg-red-400/10 text-red-400 border border-red-400/30 hover:bg-red-400/20'
            }`}
          >
            <Power size={16} className={toggling ? 'animate-pulse' : ''} />
            <span>{isOpen ? 'Negocio abierto' : 'Negocio cerrado'}</span>
            <div className={`ml-auto w-2 h-2 rounded-full ${isOpen ? 'bg-green-400 animate-pulse' : 'bg-red-400'}`} />
          </button>

          {/* Ver menú público */}
          <Link
            href="/menu"
            className="flex items-center gap-2 text-gray-500 hover:text-amber-400 text-sm transition-colors px-3 py-1"
          >
            Ver menú público →
          </Link>

          {/* Logout */}
          <button
            onClick={logout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-gray-500 hover:text-red-400 hover:bg-red-400/10 transition-all"
          >
            <LogOut size={16} />
            Cerrar sesión
          </button>
        </div>
      </aside>
    </>
  )
}
