import type { Metadata } from 'next'
import { Geist } from 'next/font/google'
import './globals.css'
import { Toaster } from 'sonner'

const geist = Geist({ variable: '--font-geist-sans', subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Bajoneras Burger',
  description: 'Las mejores hamburguesas de la ciudad. Pedi online.',
  openGraph: {
    title: 'Bajoneras Burger',
    description: 'Las mejores hamburguesas de la ciudad.',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className={`${geist.variable} antialiased`}>
        {children}
        <Toaster
          theme="dark"
          position="bottom-right"
          toastOptions={{
            style: { background: '#1a1a1a', border: '1px solid #2a2a2a', color: '#fafafa' },
          }}
        />
      </body>
    </html>
  )
}
