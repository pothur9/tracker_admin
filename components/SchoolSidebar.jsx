"use client"
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'

export default function SchoolSidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const { logout, schoolInfo } = useAuth()
  const item = (href, label) => (
    <Link href={href} className={`side-link ${pathname === href ? 'active' : ''}`}>{label}</Link>
  )
  return (
    <aside className="sidebar">
      <div className="side-header">🚌 Driver Tracker</div>
      <div className="small" style={{ margin: '0 8px 12px' }}>{schoolInfo?.schoolName || 'School'}</div>
      <nav className="side-nav">
        {item('/school/dashboard', 'Live Dashboard')}
        {item('/school/students', 'Students')}
        {item('/school/drivers', 'Buses & Drivers')}
      </nav>
      <button
        className="btn"
        style={{ marginTop: 16, width: 'calc(100% - 16px)', marginLeft: 8 }}
        onClick={() => { logout(); router.push('/') }}
      >
        Logout
      </button>
    </aside>
  )
}
