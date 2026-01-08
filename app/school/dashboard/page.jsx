"use client"
import React, { useEffect, useState, useRef } from 'react'
import { fetchSchoolRouteHistory, api } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'
import { useRouter } from 'next/navigation'

const GOOGLE_MAPS_API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || 'AIzaSyDrmfXA6E3GNWKvL9TrqN8CXdRVJXJAdK0'

// Route colors for different drivers
const DRIVER_COLORS = [
    '#4285F4', '#EA4335', '#34A853', '#FBBC04', '#9C27B0',
    '#00BCD4', '#FF5722', '#795548', '#607D8B', '#E91E63'
]

export default function SchoolDashboard() {
    const router = useRouter()
    const { schoolToken, schoolInfo, ready } = useAuth()
    const schoolId = schoolInfo?.id

    // View mode: 'live' or 'history'
    const [viewMode, setViewMode] = useState('live')

    // Live tracking state
    const [liveData, setLiveData] = useState(null)
    const [liveLoading, setLiveLoading] = useState(false)

    // History state
    const [date, setDate] = useState(() => {
        const today = new Date()
        return today.toISOString().split('T')[0]
    })
    const [historyData, setHistoryData] = useState(null)
    const [historyLoading, setHistoryLoading] = useState(false)

    const [error, setError] = useState('')
    const [selectedDriver, setSelectedDriver] = useState(null)
    const [filterDriverId, setFilterDriverId] = useState('') // For filtering history by driver
    const [liveFilterDriverId, setLiveFilterDriverId] = useState('') // For filtering live by driver

    // Map refs
    const [mapReady, setMapReady] = useState(false)
    const mapContainerRef = useRef(null)
    const mapRef = useRef(null)
    const markersRef = useRef([])
    const polylinesRef = useRef([])
    const refreshIntervalRef = useRef(null)

    // Redirect if not logged in
    useEffect(() => {
        if (ready && !schoolToken) {
            router.push('/')
        }
    }, [ready, schoolToken, router])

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
            if (existing) existing.addEventListener('load', () => setMapReady(true))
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
            mapTypeControl: true,
            fullscreenControl: true,
        })
    }, [mapReady])

    // Fetch live driver locations
    async function fetchLiveLocations() {
        if (!schoolId || !schoolToken) return
        setLiveLoading(true)
        try {
            const result = await api(`/school/drivers/locations`, { token: schoolToken })
            setLiveData(result)
            setError('')
        } catch (e) {
            setError(e.message)
        } finally {
            setLiveLoading(false)
        }
    }

    // Fetch history - using school-specific endpoint
    async function fetchHistory() {
        if (!schoolToken) return
        setHistoryLoading(true)
        try {
            const query = date ? `?date=${date}` : ''
            const result = await api(`/school/route-history${query}`, { token: schoolToken })
            setHistoryData(result)
            setError('')
        } catch (e) {
            setError(e.message)
        } finally {
            setHistoryLoading(false)
        }
    }

    // Auto-refresh for live mode
    useEffect(() => {
        if (schoolToken && schoolId) {
            if (viewMode === 'live') {
                fetchLiveLocations()
                refreshIntervalRef.current = setInterval(fetchLiveLocations, 15000)
            } else {
                fetchHistory()
                if (refreshIntervalRef.current) {
                    clearInterval(refreshIntervalRef.current)
                    refreshIntervalRef.current = null
                }
            }
        }
        return () => {
            if (refreshIntervalRef.current) clearInterval(refreshIntervalRef.current)
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [schoolToken, schoolId, viewMode, date])

    // Clear map overlays
    function clearMap() {
        markersRef.current.forEach(m => m.setMap(null))
        markersRef.current = []
        polylinesRef.current.forEach(p => p.setMap(null))
        polylinesRef.current = []
    }

    // Draw live locations on map
    useEffect(() => {
        if (!mapRef.current || viewMode !== 'live' || !liveData) return
        clearMap()

        const bounds = new window.google.maps.LatLngBounds()
        let hasPoints = false

        // Add school marker
        if (liveData.schoolLocation) {
            const schoolPos = { lat: liveData.schoolLocation.lat, lng: liveData.schoolLocation.lng }
            const schoolMarker = new window.google.maps.Marker({
                position: schoolPos,
                map: mapRef.current,
                title: 'School',
                icon: {
                    path: window.google.maps.SymbolPath.CIRCLE,
                    scale: 12,
                    fillColor: '#EA4335',
                    fillOpacity: 1,
                    strokeColor: '#ffffff',
                    strokeWeight: 3,
                },
            })
            markersRef.current.push(schoolMarker)
            bounds.extend(schoolPos)
            hasPoints = true
        }

        // Filter drivers if a specific driver is selected for live view
        const driversToShow = liveFilterDriverId
            ? liveData.drivers?.filter(d => String(d.driverId) === liveFilterDriverId)
            : liveData.drivers

        // Add driver markers
        driversToShow?.forEach((driver, idx) => {
            if (!driver.location) return

            const pos = { lat: driver.location.lat, lng: driver.location.lng }
            const color = DRIVER_COLORS[idx % DRIVER_COLORS.length]
            const isSelected = selectedDriver === driver.driverId

            const marker = new window.google.maps.Marker({
                position: pos,
                map: mapRef.current,
                title: `${driver.name} - ${driver.busNumber}`,
                icon: {
                    path: window.google.maps.SymbolPath.FORWARD_CLOSED_ARROW,
                    scale: isSelected ? 8 : 6,
                    fillColor: driver.isSharingLocation ? color : '#9AA0A6',
                    fillOpacity: 1,
                    strokeColor: '#ffffff',
                    strokeWeight: 2,
                    rotation: 0,
                },
                zIndex: isSelected ? 1000 : 1,
            })

            // Info window
            const infoWindow = new window.google.maps.InfoWindow({
                content: `
          <div style="padding: 8px; color: #333;">
            <strong style="font-size: 14px;">${driver.name}</strong><br/>
            <span style="color: #666;">🚌 ${driver.busNumber}</span><br/>
            <span style="color: ${driver.isSharingLocation ? '#34A853' : '#EA4335'}; font-size: 12px;">
              ${driver.isSharingLocation ? '● Live' : '○ Offline'}
            </span><br/>
            <span style="font-size: 11px; color: #888;">
              Updated: ${driver.location.updatedAt ? new Date(driver.location.updatedAt).toLocaleTimeString() : 'N/A'}
            </span>
          </div>
        `
            })
            marker.addListener('click', () => {
                infoWindow.open(mapRef.current, marker)
                setSelectedDriver(driver.driverId)
            })

            markersRef.current.push(marker)
            bounds.extend(pos)
            hasPoints = true
        })

        if (hasPoints) mapRef.current.fitBounds(bounds)
    }, [liveData, viewMode, selectedDriver, liveFilterDriverId])

    // Draw history on map
    useEffect(() => {
        if (!mapRef.current || viewMode !== 'history' || !historyData) return
        clearMap()

        const bounds = new window.google.maps.LatLngBounds()
        let hasPoints = false
        let colorIndex = 0

        // Filter drivers if a specific driver is selected
        const driversToShow = filterDriverId
            ? historyData.drivers?.filter(d => String(d.driver?._id) === filterDriverId)
            : historyData.drivers

        driversToShow?.forEach((driverData) => {
            driverData.trips?.forEach((trip) => {
                if (!trip.locations || trip.locations.length === 0) return

                const color = DRIVER_COLORS[colorIndex % DRIVER_COLORS.length]
                colorIndex++
                const isSelected = selectedDriver === (driverData.driver?._id || driverData.driver?.driverId)

                // Create polyline
                const path = trip.locations.map(loc => ({ lat: loc.lat, lng: loc.lng }))
                const polyline = new window.google.maps.Polyline({
                    path,
                    geodesic: true,
                    strokeColor: isSelected ? '#FF0000' : color,
                    strokeOpacity: isSelected ? 1.0 : 0.7,
                    strokeWeight: isSelected ? 5 : 3,
                    map: mapRef.current,
                })
                polylinesRef.current.push(polyline)

                // Start marker
                if (path.length > 0) {
                    const startMarker = new window.google.maps.Marker({
                        position: path[0],
                        map: mapRef.current,
                        title: `${driverData.driver?.name || 'Driver'} - Start ${new Date(trip.startTime).toLocaleTimeString()}`,
                        icon: {
                            path: window.google.maps.SymbolPath.CIRCLE,
                            scale: 6,
                            fillColor: '#34A853',
                            fillOpacity: 1,
                            strokeColor: '#ffffff',
                            strokeWeight: 2,
                        },
                    })
                    markersRef.current.push(startMarker)
                    bounds.extend(path[0])
                    hasPoints = true

                    // End marker
                    const endMarker = new window.google.maps.Marker({
                        position: path[path.length - 1],
                        map: mapRef.current,
                        title: `${driverData.driver?.name || 'Driver'} - End`,
                        icon: {
                            path: window.google.maps.SymbolPath.CIRCLE,
                            scale: 6,
                            fillColor: '#EA4335',
                            fillOpacity: 1,
                            strokeColor: '#ffffff',
                            strokeWeight: 2,
                        },
                    })
                    markersRef.current.push(endMarker)
                    bounds.extend(path[path.length - 1])
                }

                path.forEach(p => bounds.extend(p))
            })
        })

        if (hasPoints) mapRef.current.fitBounds(bounds)
    }, [historyData, viewMode, selectedDriver, filterDriverId])

    // Format time
    function formatTime(dateStr) {
        if (!dateStr) return '-'
        return new Date(dateStr).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
    }

    if (!ready) {
        return <div className="panel"><p>Loading...</p></div>
    }

    if (!schoolToken) {
        return (
            <div className="panel">
                <p>Please login as school</p>
                <button className="btn" onClick={() => router.push('/')}>Login</button>
            </div>
        )
    }

    const loading = viewMode === 'live' ? liveLoading : historyLoading

    return (
        <div className="content">
            {/* Header */}
            <div className="panel">
                <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <div>
                        <h2 style={{ margin: 0 }}>Live Tracking & History</h2>
                        <p className="small" style={{ margin: 0, marginTop: 4 }}>View all driver locations and route history</p>
                    </div>
                </div>

                {/* Mode toggle */}
                <div className="row" style={{ gap: 8, marginBottom: 12 }}>
                    <button
                        className={`btn ${viewMode === 'live' ? 'primary' : ''}`}
                        onClick={() => setViewMode('live')}
                        style={{ background: viewMode === 'live' ? '#4285F4' : '#333' }}
                    >
                        🔴 Live Tracking
                    </button>
                    <button
                        className={`btn ${viewMode === 'history' ? 'primary' : ''}`}
                        onClick={() => setViewMode('history')}
                        style={{ background: viewMode === 'history' ? '#4285F4' : '#333' }}
                    >
                        📜 View History
                    </button>
                </div>

                {/* History date picker and driver filter */}
                {viewMode === 'history' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                        <div className="row" style={{ gap: 12, alignItems: 'center' }}>
                            <label className="label" style={{ margin: 0 }}>Date:</label>
                            <input
                                type="date"
                                className="input"
                                value={date}
                                onChange={(e) => setDate(e.target.value)}
                                style={{ maxWidth: 180 }}
                            />
                            <button className="btn" onClick={fetchHistory} disabled={historyLoading}>
                                {historyLoading ? 'Loading...' : 'Load'}
                            </button>
                        </div>
                        <div className="row" style={{ gap: 12, alignItems: 'center' }}>
                            <label className="label" style={{ margin: 0 }}>Driver:</label>
                            <select
                                className="input"
                                value={filterDriverId}
                                onChange={(e) => {
                                    setFilterDriverId(e.target.value)
                                    setSelectedDriver(e.target.value || null)
                                }}
                                style={{ flex: 1, maxWidth: 300, padding: '8px', background: '#1f2937', color: '#fff', border: '1px solid #374151', borderRadius: '6px' }}
                            >
                                <option value="">All Drivers</option>
                                {historyData?.drivers?.map((d, idx) => (
                                    <option key={d.driver?._id || idx} value={d.driver?._id}>
                                        {d.driver?.name || 'Unknown'} ({d.driver?.busNumber || 'N/A'})
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>
                )}

                {/* Live mode info */}
                {viewMode === 'live' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                        <div className="row" style={{ gap: 12, alignItems: 'center' }}>
                            <span className="small" style={{ color: '#34A853' }}>● Auto-refreshing every 15s</span>
                            <button className="btn" onClick={fetchLiveLocations} disabled={liveLoading}>
                                {liveLoading ? 'Refreshing...' : 'Refresh Now'}
                            </button>
                        </div>
                        <div className="row" style={{ gap: 12, alignItems: 'center' }}>
                            <label className="label" style={{ margin: 0 }}>Driver:</label>
                            <select
                                className="input"
                                value={liveFilterDriverId}
                                onChange={(e) => {
                                    setLiveFilterDriverId(e.target.value)
                                    setSelectedDriver(e.target.value || null)
                                }}
                                style={{ flex: 1, maxWidth: 300, padding: '8px', background: '#1f2937', color: '#fff', border: '1px solid #374151', borderRadius: '6px' }}
                            >
                                <option value="">All Drivers</option>
                                {liveData?.drivers?.map((d, idx) => (
                                    <option key={d.driverId || idx} value={d.driverId}>
                                        {d.name || 'Unknown'} ({d.busNumber || 'N/A'}) {d.isSharingLocation ? '● Live' : ''}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>
                )}

                {error && <div className="small" style={{ color: '#fca5a5', marginTop: 8 }}>{error}</div>}
            </div>

            {/* Main content */}
            <div className="grid" style={{ marginTop: 16 }}>
                {/* Map */}
                <div className="panel" style={{ minHeight: 550 }}>
                    <h3 style={{ marginBottom: 8 }}>
                        {viewMode === 'live' ? '🗺️ Live Locations' : `📅 Routes on ${date}`}
                    </h3>
                    <div
                        ref={mapContainerRef}
                        style={{ width: '100%', height: 480, borderRadius: 8, background: '#f0f0f0' }}
                    />
                    <div className="row small" style={{ marginTop: 8, color: '#666', gap: 16 }}>
                        {viewMode === 'live' ? (
                            <>
                                <span>🔴 School</span>
                                <span>🔵 Driver (Live)</span>
                                <span>⚪ Driver (Offline)</span>
                            </>
                        ) : (
                            <>
                                <span>🟢 Start</span>
                                <span>🔴 End</span>
                                <span>━ Route path</span>
                            </>
                        )}
                    </div>
                </div>

                {/* Driver/Trip List */}
                <div className="panel" style={{ maxHeight: 580, overflowY: 'auto' }}>
                    <h3 style={{ marginBottom: 12 }}>
                        {viewMode === 'live' ? '🚌 Drivers' : '📋 Trips'}
                        {loading && <span className="small" style={{ marginLeft: 8 }}>(loading...)</span>}
                    </h3>

                    {/* Live mode - driver list */}
                    {viewMode === 'live' && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                            {(() => {
                                const driversToShow = liveFilterDriverId
                                    ? liveData?.drivers?.filter(d => String(d.driverId) === liveFilterDriverId)
                                    : liveData?.drivers

                                if (!driversToShow?.length) {
                                    return <p className="small" style={{ color: '#888' }}>No drivers found</p>
                                }

                                return driversToShow.map((driver, idx) => (
                                    <div
                                        key={driver.driverId || idx}
                                        onClick={() => setSelectedDriver(selectedDriver === driver.driverId ? null : driver.driverId)}
                                        style={{
                                            padding: 12,
                                            borderRadius: 8,
                                            background: selectedDriver === driver.driverId ? '#2a2a4a' : '#1a1a2e',
                                            cursor: 'pointer',
                                            border: selectedDriver === driver.driverId ? '2px solid #4285F4' : '2px solid transparent',
                                        }}
                                    >
                                        <div className="row" style={{ gap: 8, alignItems: 'center' }}>
                                            <div style={{
                                                width: 10, height: 10, borderRadius: '50%',
                                                background: driver.isSharingLocation ? '#34A853' : '#9AA0A6'
                                            }} />
                                            <strong style={{ color: DRIVER_COLORS[idx % DRIVER_COLORS.length] }}>{driver.name}</strong>
                                        </div>
                                        <div className="row small" style={{ justifyContent: 'space-between', marginTop: 4 }}>
                                            <span>🚌 {driver.busNumber}</span>
                                            <span style={{ color: driver.isSharingLocation ? '#34A853' : '#888' }}>
                                                {driver.isSharingLocation ? 'Live' : 'Offline'}
                                            </span>
                                        </div>
                                        {driver.location && (
                                            <div className="small" style={{ color: '#666', marginTop: 4 }}>
                                                Last update: {new Date(driver.location.updatedAt).toLocaleString()}
                                            </div>
                                        )}
                                    </div>
                                ))
                            })()}
                        </div>
                    )}

                    {/* History mode - trip list */}
                    {viewMode === 'history' && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                            {(() => {
                                const driversToShow = filterDriverId
                                    ? historyData?.drivers?.filter(d => String(d.driver?._id) === filterDriverId)
                                    : historyData?.drivers

                                if (!driversToShow?.length) {
                                    return <p className="small" style={{ color: '#888' }}>No trips found for {date}</p>
                                }

                                return driversToShow.map((driverData, idx) => (
                                    <div key={driverData.driver?._id || idx} style={{ borderBottom: '1px solid #333', paddingBottom: 12 }}>
                                        <div
                                            onClick={() => setSelectedDriver(
                                                selectedDriver === driverData.driver?._id ? null : driverData.driver?._id
                                            )}
                                            style={{
                                                fontWeight: 600,
                                                marginBottom: 8,
                                                color: DRIVER_COLORS[idx % DRIVER_COLORS.length],
                                                cursor: 'pointer'
                                            }}
                                        >
                                            🚌 {driverData.driver?.name || 'Driver'} ({driverData.driver?.busNumber || 'N/A'})
                                        </div>
                                        {driverData.trips?.length === 0 ? (
                                            <p className="small" style={{ color: '#888' }}>No trips</p>
                                        ) : (
                                            driverData.trips?.map((trip, tIdx) => (
                                                <div
                                                    key={trip._id || tIdx}
                                                    style={{
                                                        padding: 8,
                                                        marginBottom: 4,
                                                        borderRadius: 6,
                                                        background: '#1a1a2e',
                                                    }}
                                                >
                                                    <div className="row" style={{ justifyContent: 'space-between' }}>
                                                        <span className="small">{formatTime(trip.startTime)} → {formatTime(trip.endTime)}</span>
                                                        <span className="small" style={{ color: trip.status === 'active' ? '#FBBC04' : '#34A853' }}>
                                                            {trip.status}
                                                        </span>
                                                    </div>
                                                    <div className="small" style={{ color: '#888', marginTop: 4 }}>
                                                        📍 {trip.locations?.length || 0} points
                                                    </div>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                ))
                            })()}
                        </div>
                    )}

                    {/* Summary */}
                    {viewMode === 'history' && historyData?.summary && (
                        <div style={{ marginTop: 16, padding: 12, background: '#16213e', borderRadius: 8 }}>
                            <div className="small" style={{ color: '#888', marginBottom: 8 }}>Summary</div>
                            <div className="row" style={{ justifyContent: 'space-around', flexWrap: 'wrap', gap: 8 }}>
                                <div style={{ textAlign: 'center' }}>
                                    <div style={{ fontSize: 20, fontWeight: 700, color: '#4285F4' }}>{historyData.summary.totalTrips || 0}</div>
                                    <div className="small">Trips</div>
                                </div>
                                <div style={{ textAlign: 'center' }}>
                                    <div style={{ fontSize: 20, fontWeight: 700, color: '#34A853' }}>{historyData.summary.totalLocations || 0}</div>
                                    <div className="small">Points</div>
                                </div>
                            </div>
                        </div>
                    )}

                    {viewMode === 'live' && liveData && (
                        <div style={{ marginTop: 16, padding: 12, background: '#16213e', borderRadius: 8 }}>
                            <div className="small" style={{ color: '#888', marginBottom: 8 }}>Status</div>
                            <div className="row" style={{ justifyContent: 'space-around', flexWrap: 'wrap', gap: 8 }}>
                                <div style={{ textAlign: 'center' }}>
                                    <div style={{ fontSize: 20, fontWeight: 700, color: '#4285F4' }}>{liveData.drivers?.length || 0}</div>
                                    <div className="small">Drivers</div>
                                </div>
                                <div style={{ textAlign: 'center' }}>
                                    <div style={{ fontSize: 20, fontWeight: 700, color: '#34A853' }}>
                                        {liveData.drivers?.filter(d => d.isSharingLocation).length || 0}
                                    </div>
                                    <div className="small">Live</div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
