"use client"
import React, { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import DriverTracker from '@/components/DriverTracker'
import dynamic from 'next/dynamic'

// Dynamically import DriverMap to avoid SSR issues with Leaflet
const DriverMap = dynamic(() => import('@/components/DriverMap'), {
  ssr: false,
  loading: () => <div className="panel" style={{ padding: '20px', textAlign: 'center' }}>Loading map...</div>
})

export default function DriverTrackerPage() {
  const params = useParams()
  const driverId = params?.driverId

  // These would typically come from your auth context or environment
  // For now, using placeholder values - update these as needed
  const [schoolId, setSchoolId] = useState('')
  const [token, setToken] = useState('')
  const [showMap, setShowMap] = useState(false)

  useEffect(() => {
    // Try to get values from localStorage or environment
    const storedSchoolId = localStorage.getItem('schoolId') || process.env.NEXT_PUBLIC_SCHOOL_ID || ''
    const storedToken = localStorage.getItem('authToken') || localStorage.getItem('token') || ''

    setSchoolId(storedSchoolId)
    setToken(storedToken)
    setShowMap(!!storedSchoolId && !!storedToken)
  }, [])

  return (
    <div className="content">
      <div className="panel">
        <h2>Driver Tracker</h2>
        <p className="small">Driver ID: {driverId}</p>
      </div>

      {showMap ? (
        <DriverMap schoolId={schoolId} token={token} refreshInterval={30000} />
      ) : (
        <div className="panel">
          <h3>Map Configuration Required</h3>
          <p className="small">Please configure your school ID and authentication token to view driver locations.</p>
          <div style={{ marginTop: '15px' }}>
            <label style={{ display: 'block', marginBottom: '5px' }}>School ID:</label>
            <input
              type="text"
              value={schoolId}
              onChange={(e) => setSchoolId(e.target.value)}
              placeholder="Enter school ID"
              style={{ width: '100%', padding: '8px', marginBottom: '10px', borderRadius: '4px', border: '1px solid #ccc' }}
            />

            <label style={{ display: 'block', marginBottom: '5px' }}>Auth Token:</label>
            <input
              type="text"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Enter authentication token"
              style={{ width: '100%', padding: '8px', marginBottom: '10px', borderRadius: '4px', border: '1px solid #ccc' }}
            />

            <button
              className="btn primary"
              onClick={() => {
                if (schoolId && token) {
                  localStorage.setItem('schoolId', schoolId)
                  localStorage.setItem('authToken', token)
                  setShowMap(true)
                }
              }}
              disabled={!schoolId || !token}
            >
              Load Map
            </button>
          </div>
        </div>
      )}

      <DriverTracker driverId={driverId} />
    </div>
  )
}

