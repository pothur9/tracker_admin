"use client"
import React, { useEffect, useState, useRef } from 'react'

const GOOGLE_MAPS_API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || 'AIzaSyDrmfXA6E3GNWKvL9TrqN8CXdRVJXJAdK0'

export default function GoogleMap({
    driverLocation,
    schoolLocation,
    showRoute = false,
    stops = [],
    currentStopIndex = -1,
    controlledViewport = null,
    className = ""
}) {
    const [mapReady, setMapReady] = useState(false)
    const [error, setError] = useState(null)

    const mapContainerRef = useRef(null)
    const mapRef = useRef(null)
    const driverMarkerRef = useRef(null)
    const schoolMarkerRef = useRef(null)
    const stopMarkersRef = useRef([])
    const polylineRef = useRef(null)

    const mapContainerId = `google-map-${Math.random().toString(36).substr(2, 9)}`

    // Load Google Maps script (same pattern as working DriverMap)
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
    }, [])

    // Initialize map
    useEffect(() => {
        if (!mapReady || !mapContainerRef.current || mapRef.current) return

        const defaultCenter = driverLocation
            ? { lat: driverLocation.latitude, lng: driverLocation.longitude }
            : schoolLocation
                ? { lat: schoolLocation.lat, lng: schoolLocation.lng }
                : { lat: 12.9716, lng: 77.5946 }

        mapRef.current = new window.google.maps.Map(mapContainerRef.current, {
            center: defaultCenter,
            zoom: 13,
            zoomControl: true,
            streetViewControl: false,
            mapTypeControl: false,
            fullscreenControl: true,
        })
    }, [mapReady, driverLocation, schoolLocation])

    // Update markers and polyline
    useEffect(() => {
        if (!mapRef.current || !mapReady) return

        // Clear existing markers
        if (driverMarkerRef.current) {
            driverMarkerRef.current.setMap(null)
            driverMarkerRef.current = null
        }
        if (schoolMarkerRef.current) {
            schoolMarkerRef.current.setMap(null)
            schoolMarkerRef.current = null
        }
        stopMarkersRef.current.forEach(m => m.setMap(null))
        stopMarkersRef.current = []

        if (polylineRef.current) {
            polylineRef.current.setMap(null)
            polylineRef.current = null
        }

        const bounds = new window.google.maps.LatLngBounds()
        let hasPoints = false

        // Add driver marker
        if (driverLocation && typeof driverLocation.latitude === 'number' && typeof driverLocation.longitude === 'number') {
            const pos = { lat: driverLocation.latitude, lng: driverLocation.longitude }
            driverMarkerRef.current = new window.google.maps.Marker({
                position: pos,
                map: mapRef.current,
                title: 'Driver Location',
                icon: {
                    path: window.google.maps.SymbolPath.CIRCLE,
                    scale: 10,
                    fillColor: '#4285F4',
                    fillOpacity: 1,
                    strokeColor: '#ffffff',
                    strokeWeight: 2,
                },
            })
            bounds.extend(pos)
            hasPoints = true
        }

        // Add school marker
        if (schoolLocation && typeof schoolLocation.lat === 'number' && typeof schoolLocation.lng === 'number') {
            const pos = { lat: schoolLocation.lat, lng: schoolLocation.lng }
            schoolMarkerRef.current = new window.google.maps.Marker({
                position: pos,
                map: mapRef.current,
                title: 'School',
                icon: {
                    path: window.google.maps.SymbolPath.CIRCLE,
                    scale: 8,
                    fillColor: '#EA4335',
                    fillOpacity: 1,
                    strokeColor: '#ffffff',
                    strokeWeight: 2,
                },
            })
            bounds.extend(pos)
            hasPoints = true
        }

        // Add stop markers
        if (Array.isArray(stops) && stops.length > 0) {
            stops.forEach((stop, index) => {
                if (typeof stop.lat === 'number' && typeof stop.lng === 'number') {
                    const pos = { lat: stop.lat, lng: stop.lng }
                    const isPassed = currentStopIndex >= 0 && index < currentStopIndex
                    const isCurrent = index === currentStopIndex

                    const marker = new window.google.maps.Marker({
                        position: pos,
                        map: mapRef.current,
                        title: stop.name || `Stop ${index + 1}`,
                        label: {
                            text: `${index + 1}`,
                            color: '#ffffff',
                            fontSize: '12px',
                            fontWeight: 'bold',
                        },
                        icon: {
                            path: window.google.maps.SymbolPath.CIRCLE,
                            scale: 6,
                            fillColor: isCurrent ? '#FBBC04' : isPassed ? '#34A853' : '#9AA0A6',
                            fillOpacity: 1,
                            strokeColor: '#ffffff',
                            strokeWeight: 1,
                        },
                    })
                    stopMarkersRef.current.push(marker)
                    bounds.extend(pos)
                    hasPoints = true
                }
            })
        }

        // Draw route polyline
        if (showRoute && driverLocation && schoolLocation) {
            const path = [
                { lat: driverLocation.latitude, lng: driverLocation.longitude },
                { lat: schoolLocation.lat, lng: schoolLocation.lng }
            ]
            polylineRef.current = new window.google.maps.Polyline({
                path,
                geodesic: true,
                strokeColor: '#4285F4',
                strokeOpacity: 0.8,
                strokeWeight: 3,
                map: mapRef.current,
            })
        }

        // Fit bounds or use controlled viewport
        if (controlledViewport && typeof controlledViewport.center?.lat === 'number' && typeof controlledViewport.center?.lng === 'number') {
            mapRef.current.setCenter(controlledViewport.center)
            if (typeof controlledViewport.zoom === 'number') {
                mapRef.current.setZoom(controlledViewport.zoom)
            }
        } else if (hasPoints) {
            mapRef.current.fitBounds(bounds)
        }
    }, [driverLocation, schoolLocation, stops, currentStopIndex, showRoute, controlledViewport, mapReady])

    if (error) {
        return (
            <div className={`flex items-center justify-center bg-gray-100 ${className}`} style={{ minHeight: '400px' }}>
                <div className="text-center p-6">
                    <h3 className="text-red-600 font-semibold mb-2">Error Loading Map</h3>
                    <p className="text-sm text-gray-600">{error}</p>
                </div>
            </div>
        )
    }

    if (!mapReady) {
        return (
            <div className={`flex items-center justify-center bg-gray-100 ${className}`} style={{ minHeight: '400px' }}>
                <div className="text-center p-6">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
                    <p className="text-sm text-gray-600">Loading Google Maps...</p>
                </div>
            </div>
        )
    }

    return (
        <div
            id={mapContainerId}
            ref={mapContainerRef}
            className={className}
            style={{ width: '100%', height: '100%', minHeight: '400px' }}
        />
    )
}
