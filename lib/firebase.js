// Firebase client initialization and Messaging helper
// Only runs on client
import { initializeApp, getApps } from 'firebase/app'
import { getMessaging, getToken, onMessage, isSupported } from 'firebase/messaging'

// Your provided Firebase web config
const firebaseConfig = {
  apiKey: "AIzaSyAdXMi37-Rv-0hV6teopW2FMwoud9mjGaU",
  authDomain: "svdd-c3198.firebaseapp.com",
  projectId: "svdd-c3198",
  storageBucket: "svdd-c3198.firebasestorage.app",
  messagingSenderId: "849894574211",
  appId: "1:849894574211:web:2e8465d84311bdceb3b3b6",
  measurementId: "G-8RYP5L2D6P"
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
