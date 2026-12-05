"use client"
import React, { createContext, useContext, useEffect, useState } from 'react'

const Ctx = createContext(null)

function setCookie(name, value) {
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${60 * 60 * 24 * 7}`
}
function clearCookie(name) {
  document.cookie = `${name}=; path=/; max-age=0`
}

export function AuthProvider({ children }) {
  const [adminToken, setAdminToken] = useState(null)
  const [schoolToken, setSchoolToken] = useState(null)
  const [schoolInfo, setSchoolInfo] = useState(null) // {id, schoolName, phone}
  const [ready, setReady] = useState(false)

  useEffect(() => {
    setAdminToken(localStorage.getItem('ADMIN_TOKEN'))
    setSchoolToken(localStorage.getItem('SCHOOL_TOKEN'))
    const storedSchool = localStorage.getItem('SCHOOL_INFO')
    if (storedSchool) {
      try { setSchoolInfo(JSON.parse(storedSchool)) } catch { }
    }
    setReady(true)
  }, [])

  const saveAdmin = (t) => {
    setAdminToken(t)
    localStorage.setItem('ADMIN_TOKEN', t)
    setCookie('admin_token', t)
    // Clear school data when admin logs in
    setSchoolToken(null)
    setSchoolInfo(null)
    localStorage.removeItem('SCHOOL_TOKEN')
    localStorage.removeItem('SCHOOL_INFO')
    clearCookie('school_token')
  }

  const clearAdmin = () => {
    setAdminToken(null)
    localStorage.removeItem('ADMIN_TOKEN')
    clearCookie('admin_token')
  }

  const saveSchool = (t, info) => {
    setSchoolToken(t)
    localStorage.setItem('SCHOOL_TOKEN', t)
    setCookie('school_token', t)
    if (info) {
      setSchoolInfo(info)
      localStorage.setItem('SCHOOL_INFO', JSON.stringify(info))
    }
    // Clear admin data when school logs in
    setAdminToken(null)
    localStorage.removeItem('ADMIN_TOKEN')
    clearCookie('admin_token')
  }

  const clearSchool = () => {
    setSchoolToken(null)
    setSchoolInfo(null)
    localStorage.removeItem('SCHOOL_TOKEN')
    localStorage.removeItem('SCHOOL_INFO')
    clearCookie('school_token')
  }

  const logout = () => {
    clearAdmin()
    clearSchool()
  }

  // Helper to get current user type
  const userType = adminToken ? 'admin' : (schoolToken ? 'school' : null)

  return (
    <Ctx.Provider value={{
      adminToken, schoolToken, schoolInfo, ready,
      saveAdmin, clearAdmin, saveSchool, clearSchool, logout,
      userType
    }}>
      {children}
    </Ctx.Provider>
  )
}

export const useAuth = () => useContext(Ctx)
