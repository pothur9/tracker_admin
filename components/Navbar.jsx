"use client"
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'

export default function Navbar(){
  const pathname = usePathname()
  const router = useRouter()
  const { adminToken, schoolToken, clearAdmin, clearSchool } = useAuth()

  const isActive = (path) => pathname === path || pathname?.startsWith(path)

  return (
    <nav className="nav">
      <div className="row">
        <div className="brand">School Portal</div>
        {/* <Link className={isActive('/public')? 'active':''} href="/public/schools">Public</Link> */}
        {adminToken && <Link className={isActive('/admin')? 'active':''} href="/admin">Admin</Link>}
        {schoolToken && <Link className={isActive('/school')? 'active':''} href="/school/overview">School</Link>}
        {!adminToken && !schoolToken && <Link className={isActive('/')? 'active':''} href="/">Login</Link>}
      </div>
      <div className="row">
        {adminToken && <button className="btn" onClick={()=>{clearAdmin(); router.push('/')}}>Logout Admin</button>}
        {schoolToken && <button className="btn" onClick={()=>{clearSchool(); router.push('/')}}>Logout School</button>}
      </div>
    </nav>
  )
}
