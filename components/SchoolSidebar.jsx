"use client"
import Link from 'next/link'
import { usePathname } from 'next/navigation'

export default function SchoolSidebar() {
  const pathname = usePathname()
  const item = (href, label) => (
    <Link href={href} className={`side-link ${pathname === href || pathname?.startsWith(href) ? 'active' : ''}`}>{label}</Link>
  )
  return (
    <aside className="sidebar">
      <div className="side-header">School</div>
      <nav className="side-nav">
        {item('/school/dashboard', 'Dashboard')}
        {item('/school/overview', 'Overview')}
      </nav>
    </aside>
  )
}
