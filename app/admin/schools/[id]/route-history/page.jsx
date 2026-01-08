"use client"
import React, { useEffect, useState, useRef } from 'react'
import { fetchSchoolRouteHistory } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'
import { useParams, useRouter } from 'next/navigation'

const GOOGLE_MAPS_API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || 'AIzaSyDrmfXA6E3GNWKvL9TrqN8CXdRVJXJAdK0'

// Route colors for different drivers/trips
const ROUTE_COLORS = [
    '#4285F4', '#EA4335', '#34A853', '#FBBC04', '#9C27B0',
    '#00BCD4', '#FF5722', '#795548', '#607D8B', '#E91E63'
]

export default function SchoolRouteHistory() {
    const params = useParams()
    const router = useRouter()
    const schoolId = params?.id
    const { adminToken } = useAuth()

    const [date, setDate] = useState(() => {
        const today = new Date()
        return today.toISOString().split('T')[0]
    })
    const [data, setData] = useState(null)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    const [selectedTrip, setSelectedTrip] = useState(null)

    // Map refs
    const [mapReady, setMapReady] = useState(false)
    const mapContainerRef = useRef(null)
    const mapRef = useRef(null)
    const polylinesRef = useRef([])
    const markersRef = useRef([])

    // Load Google Maps
    useEffect(() => {
        if (window.google && window.google.maps) {
            setMapReady(true)
            return
        }
        if (!document.querySelector('script[src*="maps.googleapis.com/maps/api/js"]')) {
            const script = document.createElement('script')
            script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_API_KEY}`
            script.async = true
            script.defer = true
            script.onload = () => setMapReady(true)
            script.onerror = () => setError('Failed to load Google Maps')
            document.head.appendChild(script)
        } else {
            const existing = document.querySelector('script[src*="maps.googleapis.com/maps/api/js"]')
            if (existing) {
                existing.addEventListener('load', () => setMapReady(true))
            }
        }
    }, [])

    // Initialize map
    useEffect(() => {
        if (!mapReady || !mapContainerRef.current || mapRef.current) return
        mapRef.current = new window.google.maps.Map(mapContainerRef.current, {
            center: { lat: 15.468505, lng: 74.992267 },
            zoom: 12,
            zoomControl: true,
            streetViewControl: false,
            mapTypeControl: false,
            fullscreenControl: true,
        })
    }, [mapReady])

    // Fetch data
    async function loadHistory() {
        if (!schoolId || !adminToken) return
        setLoading(true)
        setError('')
        try {
            const result = await fetchSchoolRouteHistory(schoolId, date, adminToken)
            setData(result)
        } catch (e) {
            setError(e.message)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        if (adminToken && schoolId) {
            loadHistory()
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [adminToken, schoolId, date])

    // Draw routes on map
    useEffect(() => {
        if (!mapRef.current || !data) return

        // Clear existing overlays
        polylinesRef.current.forEach(p => p.setMap(null))
        polylinesRef.current = []
        markersRef.current.forEach(m => m.setMap(null))
        markersRef.current = []

        const bounds = new window.google.maps.LatLngBounds()
        let hasPoints = false
        let colorIndex = 0

        data.drivers?.forEach((driverData) => {
            driverData.trips?.forEach((trip) => {
                if (!trip.locations || trip.locations.length === 0) return

                const color = ROUTE_COLORS[colorIndex % ROUTE_COLORS.length]
                colorIndex++

                // Create polyline path
                const path = trip.locations.map(loc => ({
                    lat: loc.lat,
                    lng: loc.lng
                }))

                const polyline = new window.google.maps.Polyline({
                    path,
                    geodesic: true,
                    strokeColor: selectedTrip === trip._id ? '#FF0000' : color,
                    strokeOpacity: selectedTrip === trip._id ? 1.0 : 0.7,
                    strokeWeight: selectedTrip === trip._id ? 5 : 3,
                    map: mapRef.current,
                })
                polylinesRef.current.push(polyline)

                // Add start marker
                if (path.length > 0) {
                    const startMarker = new window.google.maps.Marker({
                        position: path[0],
                        map: mapRef.current,
                        title: `${driverData.driver?.name || 'Driver'} - Start`,
                        icon: {
                            path: window.google.maps.SymbolPath.CIRCLE,
                            scale: 8,
                            fillColor: '#34A853',
                            fillOpacity: 1,
                            strokeColor: '#ffffff',
                            strokeWeight: 2,
                        },
                    })
                    markersRef.current.push(startMarker)
                    bounds.extend(path[0])
                    hasPoints = true

                    // Add end marker
                    const endMarker = new window.google.maps.Marker({
                        position: path[path.length - 1],
                        map: mapRef.current,
                        title: `${driverData.driver?.name || 'Driver'} - End`,
                        icon: {
                            path: window.google.maps.SymbolPath.CIRCLE,
                            scale: 8,
                            fillColor: '#EA4335',
                            fillOpacity: 1,
                            strokeColor: '#ffffff',
                            strokeWeight: 2,
                        },
                    })
                    markersRef.current.push(endMarker)
                    bounds.extend(path[path.length - 1])
                }

                // Extend bounds for all points
                path.forEach(p => bounds.extend(p))
            })
        })

        if (hasPoints) {
            mapRef.current.fitBounds(bounds)
        }
    }, [data, selectedTrip])

    // Format time
    function formatTime(dateStr) {
        if (!dateStr) return '-'
        return new Date(dateStr).toLocaleTimeString('en-IN', {
            hour: '2-digit',
            minute: '2-digit',
        })
    }

    function formatDuration(start, end) {
        if (!start || !end) return '-'
        const ms = new Date(end) - new Date(start)
        const mins = Math.round(ms / 60000)
        if (mins < 60) return `${mins}m`
        const hrs = Math.floor(mins / 60)
        return `${hrs}h ${mins % 60}m`
    }

    if (!adminToken) {
        return (
            <div className="panel">
                <p>Please login as admin</p>
                <button className="btn" onClick={() => router.push('/admin/login')}>Login</button>
            </div>
        )
    }

    return (
        <div className="content">
            <div className="panel">
                <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                    <div>
                        <h2 style={{ margin: 0 }}>Route History</h2>
                        <p className="small" style={{ margin: 0, marginTop: 4 }}>View driver routes by date</p>
                    </div>
                    <button className="btn" onClick={() => router.back()}>← Back</button>
                </div>

                {/* Date picker */}
                <div className="row" style={{ gap: 12, marginBottom: 16, alignItems: 'center' }}>
                    <label className="label" style={{ margin: 0 }}>Select Date:</label>
                    <input
                        type="date"
                        className="input"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        style={{ maxWidth: 200 }}
                    />
                    <button className="btn primary" onClick={loadHistory} disabled={loading}>
                        {loading ? 'Loading...' : 'Refresh'}
                    </button>
                </div>

                {error && <div className="small" style={{ color: '#fca5a5', marginBottom: 12 }}>{error}</div>}

                {/* Summary */}
                {data?.summary && (
                    <div className="row" style={{ gap: 24, marginBottom: 16, flexWrap: 'wrap' }}>
                        <div className="stat-card">
                            <div className="stat-value">{data.summary.totalDrivers || 0}</div>
                            <div className="stat-label">Total Drivers</div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-value">{data.summary.driversWithTrips || 0}</div>
                            <div className="stat-label">Active Drivers</div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-value">{data.summary.totalTrips || 0}</div>
                            <div className="stat-label">Total Trips</div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-value">{data.summary.totalLocations || 0}</div>
                            <div className="stat-label">Location Points</div>
                        </div>
                    </div>
                )}
            </div>

            <div className="grid" style={{ marginTop: 16 }}>
                {/* Map */}
                <div className="panel" style={{ minHeight: 500 }}>
                    <h3>Route Map</h3>
                    <div
                        ref={mapContainerRef}
                        style={{ width: '100%', height: 450, borderRadius: 8, background: '#f0f0f0' }}
                    />
                    <div className="small" style={{ marginTop: 8, color: '#666' }}>
                        🟢 Start point | 🔴 End point | Lines show driver routes
                    </div>
                </div>

                {/* Trip List */}
                <div className="panel" style={{ maxHeight: 550, overflowY: 'auto' }}>
                    <h3>Trips on {date}</h3>
                    {loading ? (
                        <p>Loading...</p>
                    ) : data?.drivers?.length === 0 ? (
                        <p className="small">No trips found for this date</p>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                            {data?.drivers?.map((driverData, idx) => (
                                <div key={driverData.driver?._id || idx} style={{ borderBottom: '1px solid #333', paddingBottom: 12 }}>
                                    <div style={{ fontWeight: 600, marginBottom: 8, color: ROUTE_COLORS[idx % ROUTE_COLORS.length] }}>
                                        🚌 {driverData.driver?.name || 'Unknown Driver'} ({driverData.driver?.busNumber || 'N/A'})
                                    </div>
                                    {driverData.trips?.length === 0 ? (
                                        <p className="small" style={{ color: '#888' }}>No trips</p>
                                    ) : (
                                        driverData.trips?.map((trip, tIdx) => (
                                            <div
                                                key={trip._id || tIdx}
                                                onClick={() => setSelectedTrip(selectedTrip === trip._id ? null : trip._id)}
                                                style={{
                                                    padding: 8,
                                                    marginBottom: 4,
                                                    borderRadius: 6,
                                                    background: selectedTrip === trip._id ? '#2a2a4a' : '#1a1a2e',
                                                    cursor: 'pointer',
                                                    border: selectedTrip === trip._id ? '2px solid #4285F4' : '2px solid transparent',
                                                }}
                                            >
                                                <div className="row" style={{ justifyContent: 'space-between' }}>
                                                    <span className="small">{formatTime(trip.startTime)} → {formatTime(trip.endTime)}</span>
                                                    <span className={`small ${trip.status === 'completed' ? '' : 'text-yellow'}`} style={{ color: trip.status === 'active' ? '#FBBC04' : '#34A853' }}>
                                                        {trip.status}
                                                    </span>
                                                </div>
                                                <div className="row small" style={{ color: '#888', marginTop: 4 }}>
                                                    <span>Duration: {formatDuration(trip.startTime, trip.endTime)}</span>
                                                    <span style={{ marginLeft: 12 }}>📍 {trip.locations?.length || 0} points</span>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            <style jsx>{`
        .stat-card {
          background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
          padding: 16px 24px;
          border-radius: 12px;
          text-align: center;
          min-width: 120px;
        }
        .stat-value {
          font-size: 28px;
          font-weight: 700;
          color: #4285F4;
        }
        .stat-label {
          font-size: 12px;
          color: #888;
          margin-top: 4px;
        }
      `}</style>
        </div>
    )
}
