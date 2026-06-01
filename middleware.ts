import { NextRequest, NextResponse } from 'next/server'

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl

  // Rutas públicas dentro de /admin
  if (pathname === '/admin/login') return NextResponse.next()

  // Proteger todo /admin/*
  const session = req.cookies.get('admin_session')?.value
  if (!session || session !== process.env.ADMIN_TOKEN) {
    return NextResponse.redirect(new URL('/admin/login', req.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/admin/:path*'],
}
