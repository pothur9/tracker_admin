import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const adminToken = request.cookies.get('admin_token')?.value
  const schoolToken = request.cookies.get('school_token')?.value

  const loginUrl = new URL('/', request.url)

  // Admin area requires admin token
  if (pathname.startsWith('/admin')) {
    if (!adminToken) return NextResponse.redirect(loginUrl)
  }

  // School area requires school token
  if (pathname.startsWith('/school')) {
    if (!schoolToken) return NextResponse.redirect(loginUrl)
  }

  // Logged-in users shouldn't see the login page
  if (pathname === '/' && (adminToken || schoolToken)) {
    const url = new URL(adminToken ? '/admin' : '/school/dashboard', request.url)
    return NextResponse.redirect(url)
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/admin/:path*', '/school/:path*', '/'],
}
