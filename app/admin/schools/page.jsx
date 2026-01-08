"use client"
import React, { useEffect, useState } from 'react'
import { api } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'
import { useRouter } from 'next/navigation'

// Cloudinary configuration from environment variables
const CLOUDINARY_CLOUD_NAME = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || 'dxruv6swh'
const CLOUDINARY_UPLOAD_PRESET = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET || 'profilephoto'
const CLOUDINARY_API_URL = process.env.NEXT_PUBLIC_CLOUDINARY_API_URL || 'https://api.cloudinary.com/v1_1'

export default function AdminSchools() {
  const { adminToken } = useAuth()
  const router = useRouter()
  const [schools, setSchools] = useState([])
  const [agents, setAgents] = useState([])
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState('')
  const [uploading, setUploading] = useState(false)
  const [logoFile, setLogoFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')

  const [form, setForm] = useState({
    schoolName: '',
    schoolAddress: '',
    district: '',
    coordinates: { lat: '', lng: '' },
    logoUrl: '',
    phone: '',
    password: '',
    agentId: ''
  })

  useEffect(() => {
    if (!adminToken) { router.push('/'); return }
    loadSchools()
    loadAgents()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adminToken])

  async function loadSchools() {
    setLoading(true); setErr('')
    try {
      const data = await api('/admin/schools', { token: adminToken })
      setSchools(Array.isArray(data) ? data : [])
    } catch (e) { setErr(e.message) }
    finally { setLoading(false) }
  }

  async function loadAgents() {
    try {
      const data = await api('/admin/agents', { token: adminToken })
      setAgents(Array.isArray(data) ? data : [])
    } catch (e) { console.error('Failed to load agents:', e.message) }
  }

  // Handle file selection
  function handleFileChange(e) {
    const file = e.target.files?.[0]
    if (file) {
      setLogoFile(file)
      // Create local preview
      const reader = new FileReader()
      reader.onload = (e) => setPreviewUrl(e.target?.result)
      reader.readAsDataURL(file)
    }
  }

  // Upload image to Cloudinary
  async function uploadToCloudinary(file) {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET)

    const response = await fetch(
      `${CLOUDINARY_API_URL}/${CLOUDINARY_CLOUD_NAME}/image/upload`,
      { method: 'POST', body: formData }
    )

    if (!response.ok) {
      throw new Error('Failed to upload image')
    }

    const data = await response.json()
    return data.secure_url
  }

  async function createSchool(e) {
    e.preventDefault()
    setErr('')
    try {
      let logoUrl = form.logoUrl

      // Upload image to Cloudinary if a file was selected
      if (logoFile) {
        setUploading(true)
        logoUrl = await uploadToCloudinary(logoFile)
        setUploading(false)
      }

      const payload = { ...form, logoUrl }
      if (!payload.agentId) delete payload.agentId
      await api('/admin/schools', { method: 'POST', body: payload, token: adminToken })
      await loadSchools()

      // Reset form and file state
      setLogoFile(null)
      setPreviewUrl('')
      setForm({
        schoolName: '',
        schoolAddress: '',
        district: '',
        coordinates: { lat: '', lng: '' },
        logoUrl: '',
        phone: '',
        password: '',
        agentId: ''
      })

      alert('School created')
    } catch (e) {
      setErr(e.message)
      setUploading(false)
    }
  }

  async function del(id) {
    if (!confirm('Delete this school?')) return
    try {
      await api(`/admin/schools/${id}`, { method: 'DELETE', token: adminToken })
      setSchools(s => s.filter(x => (x.id || x._id) !== id))
    } catch (e) { alert(e.message) }
  }

  return (
    <div className="content">
      <div className="panel">
        <h2>Schools</h2>
        <p className="small">Create and manage schools.</p>
        <div style={{ marginTop: 8 }}>
          <a className="btn" href="/admin/agents" style={{ background: '#6366f1' }}>Manage Agents</a>
        </div>
      </div>

      <div className="grid">
        <div className="panel">
          <h3>Create School</h3>
          <form onSubmit={createSchool}>
            <div className="label">School Name</div>
            <input className="input" value={form.schoolName} onChange={e => setForm({ ...form, schoolName: e.target.value })} />
            <div className="label" style={{ marginTop: 8 }}>Address</div>
            <input className="input" value={form.schoolAddress} onChange={e => setForm({ ...form, schoolAddress: e.target.value })} />
            <div className="label" style={{ marginTop: 8 }}>District</div>
            <input className="input" value={form.district} onChange={e => setForm({ ...form, district: e.target.value })} placeholder="e.g. Central, North, South" />
            <div className="row" style={{ marginTop: 8 }}>
              <div style={{ flex: 1 }}>
                <div className="label">Latitude</div>
                <input className="input" type="number" step="any" value={form.coordinates.lat} onChange={e => setForm({ ...form, coordinates: { ...form.coordinates, lat: Number(e.target.value) } })} />
              </div>
              <div style={{ flex: 1 }}>
                <div className="label">Longitude</div>
                <input className="input" type="number" step="any" value={form.coordinates.lng} onChange={e => setForm({ ...form, coordinates: { ...form.coordinates, lng: Number(e.target.value) } })} />
              </div>
            </div>

            {/* School Logo Upload */}
            <div style={{ marginTop: 8 }}>
              <div className="label">School Logo</div>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                style={{
                  padding: '8px',
                  border: '1px solid var(--border)',
                  borderRadius: '6px',
                  width: '100%',
                  backgroundColor: 'var(--bg)',
                  cursor: 'pointer'
                }}
              />
              {previewUrl && (
                <div style={{ marginTop: 12 }}>
                  <div className="small" style={{ marginBottom: 4 }}>Preview:</div>
                  <div style={{
                    width: 100,
                    height: 100,
                    border: '1px solid var(--border)',
                    borderRadius: 8,
                    overflow: 'hidden',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: '#f5f5f5'
                  }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={previewUrl}
                      alt="Logo preview"
                      style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="row" style={{ marginTop: 8 }}>
              <div style={{ flex: 1 }}>
                <div className="label">Phone</div>
                <input className="input" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
              </div>
            </div>
            <div className="label" style={{ marginTop: 8 }}>Password</div>
            <input className="input" type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} />

            <div className="label" style={{ marginTop: 8 }}>Agent</div>
            <select
              className="input"
              value={form.agentId}
              onChange={e => setForm({ ...form, agentId: e.target.value })}
              style={{ width: '100%', padding: '8px', background: '#1f2937', color: '#fff', border: '1px solid #374151', borderRadius: '4px' }}
            >
              <option value="">-- No Agent --</option>
              {agents.map(a => (
                <option key={a.id || a._id} value={a.id || a._id}>
                  {a.name} ({a.phone})
                </option>
              ))}
            </select>

            {err && <div className="small" style={{ color: '#b91c1c', marginTop: 8 }}>{err}</div>}
            <div className="row" style={{ marginTop: 12, justifyContent: 'space-between' }}>
              <button className="btn primary" disabled={uploading}>
                {uploading ? 'Uploading Image...' : 'Create'}
              </button>
              <a className="small" href="/public/schools">Public List</a>
            </div>
          </form>
        </div>

        <div className="panel">
          <h3>All Schools</h3>
          {loading ? <p>Loading...</p> : (
            <table className="table">
              <thead>
                <tr><th>Name</th><th>Phone</th><th>Agent</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {schools.map(s => {
                  const id = s.id || s._id
                  return (
                    <tr key={id}>
                      <td>
                        <div>{s.schoolName || s.name}</div>
                        <div className="small">{s.schoolAddress}</div>
                      </td>
                      <td>{s.phone}</td>
                      <td>
                        {s.agent ? (
                          <div>
                            <div>{s.agent.name}</div>
                            <div className="small" style={{ color: '#888' }}>{s.agent.phone}</div>
                          </div>
                        ) : (
                          <span style={{ color: '#888' }}>-</span>
                        )}
                      </td>
                      <td className="row">
                        <a className="btn" href={`/admin/schools/${id}/live-map`} style={{ background: '#34A853' }}>Live Map</a>
                        <a className="btn" href={`/school/${id}/drivers`}>Drivers</a>
                        <a className="btn" href={`/admin/schools/${id}/route-history`} style={{ background: '#16213e' }}>Route History</a>
                        <button className="btn danger" onClick={() => del(id)}>Delete</button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  )
}

