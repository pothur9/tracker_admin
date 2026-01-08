"use client"
import React from 'react'
import AdminSidebar from '@/components/AdminSidebar'

export default function AdminLayout({ children }){
  return (
    <div className="layout">
      <AdminSidebar />
      <div className="content">
        {children}
      </div>
    </div>
  )
}
