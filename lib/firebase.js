// Firebase client initialization and Messaging helper
// Only runs on client
import { initializeApp, getApps } from 'firebase/app'
import { getMessaging, getToken, onMessage, isSupported } from 'firebase/messaging'

// Your provided Firebase web config - requires environment variables
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID
}

let app
export function getFirebaseApp(){
  if(!app){
    if(getApps().length){ app = getApps()[0] }
    else { app = initializeApp(firebaseConfig) }
  }
  return app
}

// Initialize FCM in browser. Returns { token, supported }
export async function initMessaging(){
  try{
    if(typeof window === 'undefined') return { token: null, supported: false }
    const supported = await isSupported()
    if(!supported) return { token: null, supported: false }

    const app = getFirebaseApp()
    const messaging = getMessaging(app)

    // Register service worker at root scope. The file must live in /public
    const swReg = await navigator.serviceWorker.register('/firebase-messaging-sw.js')

    // Ask permission
    const permission = await Notification.requestPermission()
    if(permission !== 'granted') return { token: null, supported: true }

    // Get WebPush token. Provide your Web Push certificate (VAPID) key via env
    const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY
    const token = await getToken(messaging, { vapidKey, serviceWorkerRegistration: swReg })

    // Foreground message listener
    onMessage(messaging, (payload)=>{
      console.log('[FCM] foreground message', payload)
      // Optionally show toast/notification in app UI
    })

    return { token, supported: true }
  }catch(err){
    console.warn('initMessaging error', err)
    return { token: null, supported: false }
  }
}
