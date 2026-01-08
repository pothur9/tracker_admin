"use client"
import React, { useState } from 'react'
import { api } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'
import { useRouter } from 'next/navigation'

export default function Home() {
  const { saveAdmin, saveSchool } = useAuth()
  const router = useRouter()
  const [identifier, setIdentifier] = useState('admin@example.com')
  const [password, setPassword] = useState('admin123')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Forgot password state
  const [showForgot, setShowForgot] = useState(false)
  const [resetPhone, setResetPhone] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [resetLoading, setResetLoading] = useState(false)
  const [resetMessage, setResetMessage] = useState('')
  const [resetError, setResetError] = useState('')

  async function onSubmit(e) {
    e.preventDefault()
    setLoading(true); setError('')
    try {
      // Try admin first
      const adminRes = await api('/admin/login', { method: 'POST', body: { email: identifier, password } })
      if (adminRes?.token) {
        saveAdmin(adminRes.token)
        router.push('/admin/schools')
        return
      }
    } catch (_) { /* fall through to school */ }

    try {
      const schoolRes = await api('/school/login', { method: 'POST', body: { phone: identifier, password } })
      if (schoolRes?.token) {
        saveSchool(schoolRes.token, schoolRes.school)
        router.push('/school/dashboard')
        return
      }
      setError('Invalid credentials')
    } catch (err) {
      setError(err.message || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  async function handleResetPassword(e) {
    e.preventDefault()
    setResetLoading(true)
    setResetError('')
    setResetMessage('')

    try {
      const res = await api('/school/reset-password', {
        method: 'POST',
        body: { phone: resetPhone, newPassword }
      })
      if (res?.success) {
        setResetMessage(`Password reset for ${res.schoolName}! You can now login.`)
        setNewPassword('')
        // Auto switch back to login after 2 seconds
        setTimeout(() => {
          setShowForgot(false)
          setIdentifier(resetPhone)
          setResetMessage('')
        }, 2000)
      }
    } catch (err) {
      setResetError(err.message || 'Failed to reset password')
    } finally {
      setResetLoading(false)
    }
  }

  return (
    <div className="panel" style={{ maxWidth: 520, margin: '24px auto' }}>
      {!showForgot ? (
        <>
          <h2>Sign in</h2>
          <p className="small">Enter admin email or school phone with password.</p>
          <form onSubmit={onSubmit}>
            <div className="label">Email (admin) or Phone (school)</div>
            <input className="input" value={identifier} onChange={e => setIdentifier(e.target.value)} placeholder="admin@example.com or 9876543210" />
            <div className="label" style={{ marginTop: 12 }}>Password</div>
            <input className="input" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••" />
            {error && <div className="small" style={{ color: '#fca5a5', marginTop: 8 }}>{error}</div>}
            <div className="row" style={{ marginTop: 12, justifyContent: 'space-between', alignItems: 'center' }}>
              <button className="btn primary" disabled={loading}>{loading ? 'Signing in...' : 'Continue'}</button>
              <button
                type="button"
                className="small"
                onClick={() => setShowForgot(true)}
                style={{ background: 'none', border: 'none', color: '#4285F4', cursor: 'pointer' }}
              >
                Forgot Password?
              </button>
            </div>
          </form>
          <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid #333', textAlign: 'center' }}>
            <a className="small" href="/public/schools">View Public Schools</a>
          </div>
        </>
      ) : (
        <>
          <h2>Reset Password</h2>
          <p className="small">Enter your school phone number and new password.</p>
          <form onSubmit={handleResetPassword}>
            <div className="label">School Phone Number</div>
            <input
              className="input"
              value={resetPhone}
              onChange={e => setResetPhone(e.target.value)}
              placeholder="Enter registered phone number"
              required
            />
            <div className="label" style={{ marginTop: 12 }}>New Password</div>
            <input
              className="input"
              type="password"
              value={newPassword}
              onChange={e => setNewPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              minLength={6}
              required
            />
            {resetError && <div className="small" style={{ color: '#fca5a5', marginTop: 8 }}>{resetError}</div>}
            {resetMessage && <div className="small" style={{ color: '#34A853', marginTop: 8 }}>{resetMessage}</div>}
            <div className="row" style={{ marginTop: 16, gap: 12 }}>
              <button className="btn primary" disabled={resetLoading}>
                {resetLoading ? 'Resetting...' : 'Reset Password'}
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => { setShowForgot(false); setResetError(''); setResetMessage(''); }}
              >
                ← Back to Login
              </button>
            </div>
          </form>
        </>
      )}
    </div>
  )
}

