"use client"
import React, { useEffect, useState, useCallback, useRef } from 'react'
import { fetchDriverLocations } from '@/lib/api'

// Prefer env var, fallback to hard‑coded key for local dev
const GOOGLE_MAPS_API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || 'AIzaSyDrmfXA6E3GNWKvL9TrqN8CXdRVJXJAdK0'

export default function DriverMap({ schoolId, token, refreshInterval = 30000 }) {
    // ----- State -----
    const [driverLocations, setDriverLocations] = useState([])
    const [schoolLocation, setSchoolLocation] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)
    const [mapReady, setMapReady] = useState(false)

    // ----- Refs -----
    const mapContainerRef = useRef(null)
    const mapRef = useRef(null)
    const markersRef = useRef([])
    const infoWindowRef = useRef(null)
    const polylineRef = useRef(null)

    // Unique container id to avoid duplicate element warnings
    const mapContainerId = `driver-map-${schoolId || Math.random().toString(36).substr(2, 5)}`

    // ----- Load Google Maps script (singleton, async) -----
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
            if (existing && existing.readyState === 'complete') {
                setMapReady(true)
            } else {
                existing.addEventListener('load', () => setMapReady(true))
                existing.addEventListener('error', () => setError('Failed to load Google Maps'))
            }
        }
        return () => { }
    }, [])

    // ----- Fetch driver & school data -----
    const fetchLocations = useCallback(async () => {
        if (!schoolId || !token) {
            setError('Missing schoolId or authentication token')
            setLoading(false)
            return
        }
        try {
            setError(null)
            const data = await fetchDriverLocations(schoolId, token)
            let drivers = []
            if (Array.isArray(data)) {
                drivers = data
            } else if (data && Array.isArray(data.locations)) {
                drivers = data.locations
            } else if (data && Array.isArray(data.drivers)) {
                drivers = data.drivers
                    .filter(d => d.location && typeof d.location.lat === 'number' && typeof d.location.lng === 'number')
                    .map(d => ({
                        driverId: d.driverId,
                        driverName: d.name,
                        vehicleNumber: d.busNumber,
                        latitude: d.location.lat,
                        longitude: d.location.lng,
                        lastUpdated: d.location.updatedAt,
                        isSharingLocation: d.isSharingLocation,
                        currentStopIndex: d.currentStopIndex,
                        stops: d.stops,
                    }))
            }
            setDriverLocations(drivers)
            if (data && data.schoolLocation && typeof data.schoolLocation.lat === 'number' && typeof data.schoolLocation.lng === 'number') {
                setSchoolLocation({ lat: data.schoolLocation.lat, lng: data.schoolLocation.lng })
            } else {
                setSchoolLocation(null)
            }
            setLoading(false)
        } catch (e) {
            setError(e.message || 'Failed to fetch driver locations')
            setLoading(false)
        }
    }, [schoolId, token])

    // ----- Initialise the map once script is ready -----
    useEffect(() => {
        if (!mapReady || !mapContainerRef.current || mapRef.current) return
        const defaultCenter = { lat: 12.9716, lng: 77.5946 }
        mapRef.current = new window.google.maps.Map(mapContainerRef.current, {
            center: defaultCenter,
            zoom: 13,
            zoomControl: true,
            streetViewControl: false,
            mapTypeControl: false,
            fullscreenControl: true,
        })
        infoWindowRef.current = new window.google.maps.InfoWindow()
    }, [mapReady])

    // ----- Update markers and polyline when data changes -----
    useEffect(() => {
        if (!mapRef.current) return
        // Clear existing markers
        markersRef.current.forEach(m => m.setMap(null))
        markersRef.current = []
        // Remove existing polyline
        if (polylineRef.current) {
            polylineRef.current.setMap(null)
            polylineRef.current = null
        }
        if (driverLocations.length === 0) return
        const bounds = new window.google.maps.LatLngBounds()
        driverLocations.forEach(driver => {
            const pos = { lat: driver.latitude, lng: driver.longitude }
            const marker = new window.google.maps.Marker({
                position: pos,
                map: mapRef.current,
                title: driver.driverName || `Driver ${driver.driverId}`,
            })
            marker.addListener('click', () => {
                const content = `
          <div style="padding:10px;min-width:200px;">
            <h4 style="margin:0 0 8px 0;font-size:16px;font-weight:bold;">${driver.driverName || `Driver ${driver.driverId}`}</h4>
            ${driver.vehicleNumber ? `<p style="margin:4px 0;font-size:14px;"><strong>Vehicle:</strong> ${driver.vehicleNumber}</p>` : ''}
            <p style="margin:4px 0;font-size:12px;color:#666;"><strong>Lat:</strong> ${driver.latitude.toFixed(6)}<br/><strong>Lng:</strong> ${driver.longitude.toFixed(6)}</p>
            ${driver.lastUpdated ? `<p style="margin:4px 0;font-size:12px;color:#666;"><strong>Updated:</strong> ${new Date(driver.lastUpdated).toLocaleString()}</p>` : ''}
          </div>`
                infoWindowRef.current.setContent(content)
                infoWindowRef.current.open(mapRef.current, marker)
            })
            markersRef.current.push(marker)
            bounds.extend(pos)
        })
        if (schoolLocation && driverLocations.length > 0) {
            const start = { lat: driverLocations[0].latitude, lng: driverLocations[0].longitude }
            const path = [start, { lat: schoolLocation.lat, lng: schoolLocation.lng }]
            polylineRef.current = new window.google.maps.Polyline({
                path,
                geodesic: true,
                strokeColor: '#FF0000',
                strokeOpacity: 0.8,
                strokeWeight: 3,
                map: mapRef.current,
            })
            bounds.extend({ lat: schoolLocation.lat, lng: schoolLocation.lng })
        }
        if (driverLocations.length === 1 && !schoolLocation) {
            mapRef.current.setCenter(bounds.getCenter())
            mapRef.current.setZoom(15)
        } else {
            mapRef.current.fitBounds(bounds)
        }
    }, [driverLocations, schoolLocation])

    // ----- Auto‑refresh -----
    useEffect(() => {
        fetchLocations()
        if (refreshInterval > 0) {
            const id = setInterval(fetchLocations, refreshInterval)
            return () => clearInterval(id)
        }
    }, [fetchLocations, refreshInterval])

    // ----- UI -----
    if (loading) {
        return (
            <div className="panel" style={{ padding: '20px', textAlign: 'center' }}>
                <p>Loading map…</p>
            </div>
        )
    }
    if (error) {
        return (
            <div className="panel" style={{ padding: '20px' }}>
                <h3 style={{ color: '#b91c1c' }}>Error</h3>
                <p className="small">{error}</p>
                <button className="btn primary" onClick={fetchLocations} style={{ marginTop: '10px' }}>Retry</button>
            </div>
        )
    }
    if (!mapReady) {
        return (
            <div className="panel" style={{ padding: '20px', textAlign: 'center' }}>
                <p>Loading Google Maps…</p>
            </div>
        )
    }
    return (
        <div className="panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <h3>Driver Locations ({driverLocations.length})</h3>
                <button className="btn primary" onClick={fetchLocations}>Refresh</button>
            </div>
            <div
                id={mapContainerId}
                ref={mapContainerRef}
                style={{ width: '100%', height: '500px', borderRadius: '8px', overflow: 'hidden' }}
            />
            {driverLocations.length === 0 && (
                <p className="small" style={{ marginTop: '10px', textAlign: 'center', color: '#666' }}>No driver locations available</p>
            )}
            <p className="small" style={{ marginTop: '10px', color: '#666' }}>
                {refreshInterval > 0 ? `Auto‑refreshes every ${refreshInterval / 1000} seconds` : 'Auto‑refresh disabled'}
            </p>
        </div>
    )
}
