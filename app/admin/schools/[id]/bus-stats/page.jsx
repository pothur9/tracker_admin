"use client"
import React, { useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import dynamic from 'next/dynamic'

// Dynamically import DriverMap to avoid SSR issues with Google Maps
const DriverMap = dynamic(() => import('@/components/DriverMap'), {
  ssr: false,
  loading: () => <div className="panel" style={{ padding: '20px', textAlign: 'center' }}>Loading map...</div>
})

export default function AdminSchoolBusStatsById() {
  const { adminToken, ready } = useAuth()
  const router = useRouter()
  const params = useParams()
  const id = params?.id

  useEffect(() => {
    if (!ready) return
    if (!adminToken) { router.push('/admin/login'); return }
  }, [adminToken, ready, router])

  if (!ready) {
    return (
      <div className="content">
        <div className="panel">Loading...</div>
      </div>
    )
  }

  if (!adminToken) {
    return null
  }

  return (
    <div className="content">
      <div className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h2>Bus Status - Live Locations</h2>
            <p className="small">School ID: {id}</p>
          </div>
          <button
            className="btn"
            onClick={() => router.push(`/admin/schools/${id}/details`)}
          >
            ← Back to Details
          </button>
        </div>
      </div>

      <DriverMap
        schoolId={id}
        token={adminToken}
        refreshInterval={30000}
      />
    </div>
  )
}

