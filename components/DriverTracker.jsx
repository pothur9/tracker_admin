"use client"
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { initMessaging } from '@/lib/firebase'
import { saveDriverFcmToken, saveDriverStop, notifyNextStops } from '@/lib/notify'

export default function DriverTracker({ driverId }){
  const [supported, setSupported] = useState(false)
  const [fcmToken, setFcmToken] = useState(null)
  const [geoErr, setGeoErr] = useState('')
  const [stops, setStops] = useState([])
  const [saving, setSaving] = useState(false)
  const [currentIndex, setCurrentIndex] = useState(null)
  const [position, setPosition] = useState(null)
  const [arrived, setArrived] = useState(new Set()) // indices for which we sent notifications

  // meters radius to consider "arrived" at a stop
  const STOP_RADIUS_M = 75

  // Initialize Firebase Messaging and register token
  useEffect(()=>{
    (async()=>{
      const { token, supported } = await initMessaging()
      setSupported(supported)
      if(token){
        setFcmToken(token)
        if(driverId) saveDriverFcmToken(driverId, token)
      }
    })()
  },[driverId])

  // Capture current coordinates using browser geolocation
  const getCurrentPosition = useCallback(()=>{
    return new Promise((resolve, reject)=>{
      if(!('geolocation' in navigator)){
        reject(new Error('Geolocation not supported'))
        return
      }
      navigator.geolocation.getCurrentPosition(
        (pos)=>{
          const { latitude: lat, longitude: lng } = pos.coords
          resolve({ lat, lng })
        },
        (err)=> reject(err),
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 1000 }
      )
    })
  },[])

  async function markStop(){
    setGeoErr('')
    try{
      const coords = await getCurrentPosition()
      const index = stops.length
      const stop = {
        name: `Stop ${index+1}`,
        coordinates: coords,
        time: new Date().toISOString()
      }
      setStops(s=>[...s, stop])
      if(driverId){
        setSaving(true)
        try{ await saveDriverStop(driverId, stop) } finally{ setSaving(false) }
      }
    }catch(e){
      setGeoErr(e.message || 'Failed to get location')
    }
  }

  // Haversine distance in meters between two {lat,lng}
  const distanceMeters = useCallback((a, b)=>{
    const R = 6371000
    const toRad = (x)=> x * Math.PI / 180
    const dLat = toRad(b.lat - a.lat)
    const dLng = toRad(b.lng - a.lng)
    const lat1 = toRad(a.lat)
    const lat2 = toRad(b.lat)
    const h = Math.sin(dLat/2)**2 + Math.cos(lat1)*Math.cos(lat2)*Math.sin(dLng/2)**2
    return 2 * R * Math.asin(Math.sqrt(h))
  },[])

  // Watch the driver's live position and auto-detect arrival at stops
  useEffect(()=>{
    if(!('geolocation' in navigator)) return
    const watchId = navigator.geolocation.watchPosition(
      (pos)=>{
        const { latitude: lat, longitude: lng } = pos.coords
        setPosition({ lat, lng })
      },
      (err)=> setGeoErr(err.message || 'Location error'),
      { enableHighAccuracy: true, maximumAge: 1000, timeout: 20000 }
    )
    return ()=> navigator.geolocation.clearWatch(watchId)
  },[])

  // When position updates, check if within radius of the next un-arrived stop and notify
  useEffect(()=>{
    if(!position || stops.length === 0) return
    // find the first stop not yet arrived that is within radius
    for(let i=0; i<stops.length; i++){
      if(arrived.has(i)) continue
      const d = distanceMeters(position, stops[i].coordinates)
      if(d <= STOP_RADIUS_M){
        // mark as arrived and notify next 2
        setArrived(prev=> new Set(prev).add(i))
        setCurrentIndex(i)
        if(driverId){
          notifyNextStops(driverId, i, stops)
        }
        break
      }
    }
  },[position, stops, arrived, distanceMeters, driverId])

  const nextTwo = useMemo(()=>{
    if(currentIndex == null) return []
    return stops.slice(currentIndex+1, currentIndex+3)
  },[currentIndex, stops])

  return (
    <div className="panel">
      <h2>Driver Tracker</h2>
      {!supported && (
        <div className="small" style={{color:'#b45309'}}>Notifications not supported in this browser or permission denied.</div>
      )}
      {fcmToken && (
        <div className="small" style={{wordBreak:'break-all'}}>FCM token saved.</div>
      )}

      <div className="row" style={{gap:8, marginTop:8}}>
        <button className="btn primary" onClick={markStop} disabled={saving}>Mark Stop with Current Location</button>
      </div>
      {geoErr && <div className="small" style={{color:'#b91c1c', marginTop:8}}>{geoErr}</div>}

      <div className="panel" style={{marginTop:12}}>
        <h3>Stops</h3>
        {stops.length === 0 ? (
          <p className="small">No stops yet. Click "Mark Stop" to add your first stop.</p>
        ) : (
          <table className="table">
            <thead>
              <tr><th>#</th><th>Name</th><th>Lat</th><th>Lng</th><th>Status</th></tr>
            </thead>
            <tbody>
              {stops.map((s, i)=> (
                <tr key={`${s.time}-${i}`}>
                  <td>{i+1}</td>
                  <td>{s.name}</td>
                  <td>{s.coordinates.lat.toFixed(6)}</td>
                  <td>{s.coordinates.lng.toFixed(6)}</td>
                  <td className="small">{arrived.has(i) ? 'Arrived ✓' : 'Pending'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {currentIndex != null && (
        <div className="panel" style={{marginTop:12}}>
          <h3>Upcoming (Next 2) Stops</h3>
          {nextTwo.length === 0 ? <div className="small">No further stops</div> : (
            <ul>
              {nextTwo.map((s, idx)=> (
                <li key={`next-${idx}`}>{s.name} — ({s.coordinates.lat.toFixed(6)}, {s.coordinates.lng.toFixed(6)})</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
