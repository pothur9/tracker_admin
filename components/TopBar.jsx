"use client"
import React from 'react'
import { usePathname } from 'next/navigation'

export default function TopBar() {
  const pathname = usePathname()
  const isAdmin = pathname?.startsWith('/admin')
  const isSchool = pathname?.startsWith('/school')

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <div className="topbar-brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/Alogo.png" alt="Sri Adavithata Seva Trust" className="topbar-logo" />
          <div>
            <div className="topbar-name">Sri Adavithata Seva Trust</div>
            <div className="topbar-sub">Driver Tracker Portal</div>
          </div>
        </div>
        {(isAdmin || isSchool) && (
          <span className={`badge ${isAdmin ? 'green' : 'gray'}`}>
            {isAdmin ? 'Admin Panel' : 'School Panel'}
          </span>
        )}
      </div>
    </header>
  )
}
