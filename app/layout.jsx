"use client"
import React from 'react'
import './globals.css'
import { AuthProvider } from '@/context/AuthContext'
import TopBar from '@/components/TopBar'
import Footer from '@/components/Footer'

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <div className="app-shell">
            <TopBar />
            <div className="app-body">{children}</div>
            <Footer />
          </div>
        </AuthProvider>
      </body>
    </html>
  )
}
