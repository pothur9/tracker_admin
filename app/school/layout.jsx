"use client"
import React from 'react'
import SchoolSidebar from '@/components/SchoolSidebar'

export default function SchoolLayout({ children }){
  return (
    <div className="layout">
      <SchoolSidebar />
      <div className="content">
        {children}
      </div>
    </div>
  )
}
