"use client"
import React, { useEffect, useRef, useState } from 'react'
import { loadGoogleMaps } from '@/lib/googleMaps'

// Renders a Google map for a single bus location.
// size: 'mini' (grid card) or 'big' (modal)
export default function BusMap({ bus, size = 'mini' }) {
  const divRef = useRef(null)
  const mapRef = useRef(null)
  const markerRef = useRef(null)
  const [error, setError] = useState('')

  const location = bus?.location

  useEffect(() => {
    let cancelled = false
    loadGoogleMaps()
      .then((maps) => {
        if (cancelled || !divRef.current || !location) return
        const center = { lat: location.lat, lng: location.lng }
        if (!mapRef.current) {
          const big = size === 'big'
          mapRef.current = new maps.Map(divRef.current, {
            center,
            zoom: big ? 15 : 14,
            disableDefaultUI: !big,
            zoomControl: big,
            streetViewControl: false,
            mapTypeControl: false,
            clickableIcons: false,
            gestureHandling: big ? 'auto' : 'none',
          })
          markerRef.current = new maps.Marker({
            map: mapRef.current,
            position: center,
            title: `Bus ${bus.busNumber} — ${bus.driver?.name || ''}`,
          })
          const info = new maps.InfoWindow({
            content: `<div style="font-family:system-ui"><strong>🚌 Bus ${bus.busNumber}</strong><br/>${bus.driver?.name || ''}<br/>${bus.studentCount} student(s)</div>`,
          })
          info.open({ anchor: markerRef.current, map: mapRef.current })
        } else {
          mapRef.current.setCenter(center)
          markerRef.current.setPosition(center)
        }
      })
      .catch((e) => { if (!cancelled) setError(e.message || 'Failed to load map') })
    return () => { cancelled = true }
  }, [location?.lat, location?.lng, size, bus?.busNumber, bus?.driver?.name, bus?.studentCount]) // eslint-disable-line

  if (!location) {
    return (
      <div className={`nomap ${size === 'big' ? 'nomap-big' : ''}`}>
        <div>📡</div>
        <div>No location yet</div>
        <div className="small">Waiting for the driver to share location</div>
      </div>
    )
  }
  if (error) return <div className={`nomap ${size === 'big' ? 'nomap-big' : ''}`}>⚠️ {error}</div>

  return <div ref={divRef} className={`bus-map ${size === 'big' ? 'bus-map-big' : 'bus-map-mini'}`} />
}
