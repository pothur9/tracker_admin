export const API_ROOT = process.env.NEXT_PUBLIC_API_ROOT || 'http://localhost:4000/api'

function headers(token){
  const h = { 'Content-Type': 'application/json' }
  if (token) h['Authorization'] = `Bearer ${token}`
  return h
}

export async function api(path, { method='GET', body, token }={}){
  const res = await fetch(`${API_ROOT}${path}`, {
    method,
    headers: headers(token),
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store'
  })
  let data
  try{ data = await res.json() } catch{ data = null }
  if(!res.ok){
    const msg = data?.message || data?.error || `Request failed (${res.status})`
    throw new Error(msg)
  }
  return data
}

// Fetch driver locations for a school
export async function fetchDriverLocations(schoolId, token){
  return api(`/admin/schools/${schoolId}/drivers/locations`, { 
    method: 'GET', 
    token 
  })
}

// Fetch route history for all drivers in a school by date
export async function fetchSchoolRouteHistory(schoolId, date, token){
  const query = date ? `?date=${date}` : ''
  return api(`/admin/schools/${schoolId}/route-history${query}`, { 
    method: 'GET', 
    token 
  })
}

// Fetch route history for a specific driver by date
export async function fetchDriverRouteHistory(driverId, date, token){
  const query = date ? `?date=${date}` : ''
  return api(`/admin/drivers/${driverId}/route-history${query}`, { 
    method: 'GET', 
    token 
  })
}

