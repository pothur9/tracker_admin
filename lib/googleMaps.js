const GOOGLE_MAPS_API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY

let loadPromise = null

// Singleton Google Maps JS loader
export function loadGoogleMaps() {
  if (typeof window === 'undefined') return Promise.reject(new Error('SSR'))
  if (window.google && window.google.maps) return Promise.resolve(window.google.maps)
  if (loadPromise) return loadPromise

  loadPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector('script[data-gmaps]')
    const onReady = () => window.google && window.google.maps ? resolve(window.google.maps) : reject(new Error('Google Maps failed to load'))
    if (existing) {
      if (window.google && window.google.maps) return onReady()
      existing.addEventListener('load', onReady)
      existing.addEventListener('error', onReady)
      return
    }
    const script = document.createElement('script')
    script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_API_KEY}`
    script.async = true
    script.dataset.gmaps = '1'
    script.onload = onReady
    script.onerror = onReady
    document.head.appendChild(script)
  })
  return loadPromise
}
