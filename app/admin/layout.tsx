import type { Metadata } from 'next'
import AdminSidebar from '@/components/admin/Sidebar'

export const metadata: Metadata = {
  title: 'Admin | Bajoneras Burger',
  robots: 'noindex, nofollow',
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#0a0a0a] flex">
      <AdminSidebar />
      <main className="flex-1 ml-0 md:ml-60 min-h-screen">
        <div className="p-4 md:p-8">{children}</div>
      </main>
    </div>
  )
}
