"use client"
import Link from 'next/link'
import { usePathname } from 'next/navigation'

export default function AdminSidebar() {
  const pathname = usePathname()
  const item = (href, label) => (
    <Link href={href} className={`side-link ${pathname === href || pathname?.startsWith(href) ? 'active' : ''}`}>{label}</Link>
  )
  return (
    <aside className="sidebar">
      <div className="side-header">Admin</div>
      <nav className="side-nav">
        {item('/admin/schools', 'Schools')}
        {item('/admin/agents', 'Agents')}
        {item('/admin/schools/list', 'Schools: List')}
        {/* {item('/admin/schools/create', 'Schools: Create')} */}
        {item('/admin/schools/stats', 'Schools: Stats')}
        {/* {item('/admin/tools', 'Tools')}
        {item('/public/schools', 'Public')} */}
      </nav>
    </aside>
  )
}
