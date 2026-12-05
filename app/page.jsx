"use client"
import React, { useState } from 'react'
import { api } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'
import { useRouter } from 'next/navigation'

export default function LoginPage() {
  const { saveAdmin, saveSchool } = useAuth()
  const router = useRouter()
  const [role, setRole] = useState('admin')
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function onSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      if (role === 'admin') {
        const res = await api('/admin/login', { method: 'POST', body: { email: identifier, password } })
        if (res?.token) {
          saveAdmin(res.token)
          router.push('/admin')
          return
        }
        setError('Invalid credentials')
      } else {
        const res = await api('/school/login', { method: 'POST', body: { phone: identifier, password } })
        if (res?.token) {
          saveSchool(res.token, res.school)
          router.push('/school/dashboard')
          return
        }
        setError('Invalid credentials')
      }
    } catch (err) {
      setError(err.message || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  const isAdmin = role === 'admin'

  return (
    <div className="login-wrap">
      <div className="login-card">
        <div className="login-brand">
          <div className="login-logo">🚌</div>
          <h1>Driver Tracker</h1>
          <p>Admin &amp; School Portal</p>
        </div>

        <div className="role-tabs">
          <button
            type="button"
            className={`role-tab ${isAdmin ? 'active' : ''}`}
            onClick={() => { setRole('admin'); setError('') }}
          >
            Admin
          </button>
          <button
            type="button"
            className={`role-tab ${!isAdmin ? 'active' : ''}`}
            onClick={() => { setRole('school'); setError('') }}
          >
            School
          </button>
        </div>

        <form onSubmit={onSubmit}>
          <div className="label">{isAdmin ? 'Admin Email' : 'School Phone Number'}</div>
          <input
            className="input"
            type={isAdmin ? 'email' : 'tel'}
            value={identifier}
            onChange={e => setIdentifier(e.target.value)}
            placeholder={isAdmin ? 'admin@example.com' : '9876543210'}
            required
            autoFocus
          />
          <div className="label" style={{ marginTop: 14 }}>Password</div>
          <input
            className="input"
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="••••••••"
            required
          />
          {error && <div className="login-error">{error}</div>}
          <button className="btn primary login-btn" disabled={loading}>
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <div className="login-foot">
          {isAdmin
            ? 'School account? Switch to the School tab.'
            : 'Forgot password? Contact your admin to reset it.'}
        </div>
      </div>
    </div>
  )
}
