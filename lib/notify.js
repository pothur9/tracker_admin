import { api } from '@/lib/api'

// Save a driver's FCM token so the backend can target notifications later
export async function saveDriverFcmToken(driverId, token){
  if(!driverId || !token) return
  try{
    await api(`/driver/${driverId}/fcm-token`, {
      method: 'POST',
      body: { token }
    })
  }catch(e){
    console.warn('Failed to save FCM token', e)
  }
}

// Persist a stop to the backend under driver.stops array
export async function saveDriverStop(driverId, stop){
  // stop: { name, coordinates:{lat,lng}, time }
  return api(`/driver/${driverId}/stops`, {
    method: 'POST',
    body: stop
  })
}

// Ask backend to send notification to next 2 stops when current stop starts
export async function notifyNextStops(driverId, currentIndex, stops){
  // stops: array of stops with coordinates and optional student info
  try{
    await api(`/driver/${driverId}/notify-next-stops`, {
      method: 'POST',
      body: { currentIndex, stops }
    })
  }catch(e){
    console.warn('notifyNextStops failed', e)
  }
}
