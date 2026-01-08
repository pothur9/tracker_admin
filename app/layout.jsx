"use client"
import React from 'react'
import './globals.css'
import Navbar from '@/components/Navbar'
import { AuthProvider } from '@/context/AuthContext'

export default function RootLayout({ children }){
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <Navbar />
          <div className="container">
            {children}
          </div>
        </AuthProvider>
      </body>
    </html>
  )
}
