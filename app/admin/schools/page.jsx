"use client"
import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { api } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'

const CLOUDINARY_CLOUD_NAME = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME
const CLOUDINARY_UPLOAD_PRESET = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET
const CLOUDINARY_API_URL = process.env.NEXT_PUBLIC_CLOUDINARY_API_URL || 'https://api.cloudinary.com/v1_1'

export default function AdminSchools() {
  const { adminToken } = useAuth()
  const [schools, setSchools] = useState([])
  const [agents, setAgents] = useState([])
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [logoFile, setLogoFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [creating, setCreating] = useState(false)

  const emptyForm = {
    schoolName: '', schoolAddress: '', district: '',
    coordinates: { lat: '', lng: '' }, logoUrl: '', phone: '', password: '', agentId: '',
  }
  const [form, setForm] = useState(emptyForm)
  const [fieldErrors, setFieldErrors] = useState({})

  function validate() {
    const e = {}
    const f = form
    if (!f.schoolName.trim()) e.schoolName = 'School name is required'
    else if (f.schoolName.trim().length < 2) e.schoolName = 'School name must be at least 2 characters'
    else if (f.schoolName.trim().length > 100) e.schoolName = 'School name must be under 100 characters'

    if (!f.schoolAddress.trim()) e.schoolAddress = 'Address is required'
    else if (f.schoolAddress.trim().length < 5) e.schoolAddress = 'Address must be at least 5 characters'
    else if (f.schoolAddress.trim().length > 200) e.schoolAddress = 'Address must be under 200 characters'

    if (!f.district.trim()) e.district = 'District is required'
    else if (f.district.trim().length < 2) e.district = 'District must be at least 2 characters'

    if (!f.phone.trim()) e.phone = 'Phone number is required'
    else if (!/^\d{10}$/.test(f.phone.trim())) e.phone = 'Phone must be exactly 10 digits (numbers only)'

    if (!f.password) e.password = 'Password is required'
    else if (f.password.length < 6) e.password = 'Password must be at least 6 characters'
    else if (f.password.length > 64) e.password = 'Password must be under 64 characters'

    if (String(f.coordinates.lat).trim() !== '') {
      const lat = Number(f.coordinates.lat)
      if (Number.isNaN(lat)) e.lat = 'Latitude must be a number'
      else if (lat < -90 || lat > 90) e.lat = 'Latitude must be between -90 and 90'
    }
    if (String(f.coordinates.lng).trim() !== '') {
      const lng = Number(f.coordinates.lng)
      if (Number.isNaN(lng)) e.lng = 'Longitude must be a number'
      else if (lng < -180 || lng > 180) e.lng = 'Longitude must be between -180 and 180'
    }
    if ((String(f.coordinates.lat).trim() !== '') !== (String(f.coordinates.lng).trim() !== '')) {
      e.coordinates = 'Provide both latitude and longitude, or leave both empty'
    }

    setFieldErrors(e)
    return Object.keys(e).length === 0
  }

  useEffect(() => {
    if (!adminToken) return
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
    } catch (e) { console.error(e.message) }
  }

  function handleFileChange(e) {
    const file = e.target.files?.[0]
    if (file) {
      setLogoFile(file)
      const reader = new FileReader()
      reader.onload = (ev) => setPreviewUrl(ev.target?.result)
      reader.readAsDataURL(file)
    }
  }

  async function uploadToCloudinary(file) {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET)
    const response = await fetch(`${CLOUDINARY_API_URL}/${CLOUDINARY_CLOUD_NAME}/image/upload`, { method: 'POST', body: formData })
    if (!response.ok) throw new Error('Failed to upload image')
    const data = await response.json()
    return data.secure_url
  }

  async function createSchool(e) {
    e.preventDefault()
    setErr('')
    if (!validate()) return
    try {
      setCreating(true)
      let logoUrl = form.logoUrl
      if (logoFile) {
        setUploading(true)
        logoUrl = await uploadToCloudinary(logoFile)
        setUploading(false)
      }
      const lat = String(form.coordinates.lat).trim()
      const lng = String(form.coordinates.lng).trim()
      const payload = {
        schoolName: form.schoolName.trim(),
        schoolAddress: form.schoolAddress.trim(),
        district: form.district.trim(),
        phone: form.phone.trim(),
        password: form.password,
        logoUrl,
        ...(lat !== '' && lng !== '' ? { coordinates: { lat: Number(lat), lng: Number(lng) } } : {}),
        ...(form.agentId ? { agentId: form.agentId } : {}),
      }
      await api('/admin/schools', { method: 'POST', body: payload, token: adminToken })
      setLogoFile(null); setPreviewUrl(''); setForm(emptyForm); setFieldErrors({}); setShowCreate(false)
      await loadSchools()
    } catch (e) {
      setErr(e.message)
    } finally {
      setCreating(false)
      setUploading(false)
    }
  }

  async function del(id, name) {
    if (!confirm(`Delete "${name}" and all its data? This cannot be undone.`)) return
    try {
      await api(`/admin/schools/${id}`, { method: 'DELETE', token: adminToken })
      setSchools(s => s.filter(x => (x.id || x._id) !== id))
    } catch (e) { alert(e.message) }
  }

  return (
    <div>
      <div className="page-head">
        <h2>Schools</h2>
        <button className="btn primary" onClick={() => setShowCreate(v => !v)}>
          {showCreate ? 'Close' : '+ New School'}
        </button>
      </div>

      {err && <div className="panel" style={{ color: '#b91c1c' }}>{err}</div>}

      {showCreate && (
        <div className="panel">
          <h3>Create School</h3>
          <p className="small">The school will log in with this phone and password.</p>
          <form onSubmit={createSchool} noValidate>
            <div className="grid">
              <div>
                <div className="label">School Name *</div>
                <input
                  className={`input ${fieldErrors.schoolName ? 'input-invalid' : ''}`}
                  value={form.schoolName}
                  onChange={e => { setForm({ ...form, schoolName: e.target.value }); setFieldErrors(fe => ({ ...fe, schoolName: undefined })) }}
                />
                {fieldErrors.schoolName && <div className="field-error">{fieldErrors.schoolName}</div>}
                <div className="label" style={{ marginTop: 10 }}>Address *</div>
                <input
                  className={`input ${fieldErrors.schoolAddress ? 'input-invalid' : ''}`}
                  value={form.schoolAddress}
                  onChange={e => { setForm({ ...form, schoolAddress: e.target.value }); setFieldErrors(fe => ({ ...fe, schoolAddress: undefined })) }}
                />
                {fieldErrors.schoolAddress && <div className="field-error">{fieldErrors.schoolAddress}</div>}
                <div className="label" style={{ marginTop: 10 }}>District *</div>
                <input
                  className={`input ${fieldErrors.district ? 'input-invalid' : ''}`}
                  value={form.district}
                  onChange={e => { setForm({ ...form, district: e.target.value }); setFieldErrors(fe => ({ ...fe, district: undefined })) }}
                  placeholder="e.g. North"
                />
                {fieldErrors.district && <div className="field-error">{fieldErrors.district}</div>}
                <div className="label" style={{ marginTop: 10 }}>Agent</div>
                <select className="input" value={form.agentId} onChange={e => setForm({ ...form, agentId: e.target.value })}>
                  <option value="">-- No Agent --</option>
                  {agents.map(a => (
                    <option key={a.id || a._id} value={a.id || a._id}>{a.name} ({a.phone})</option>
                  ))}
                </select>
              </div>
              <div>
                <div className="label">Phone (school login) *</div>
                <input
                  className={`input ${fieldErrors.phone ? 'input-invalid' : ''}`}
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={form.phone}
                  onChange={e => { setForm({ ...form, phone: e.target.value.replace(/\D/g, '').slice(0, 10) }); setFieldErrors(fe => ({ ...fe, phone: undefined })) }}
                  placeholder="10-digit number"
                />
                {fieldErrors.phone && <div className="field-error">{fieldErrors.phone}</div>}
                <div className="label" style={{ marginTop: 10 }}>Password (school login) *</div>
                <input
                  className={`input ${fieldErrors.password ? 'input-invalid' : ''}`}
                  type="password"
                  minLength={6}
                  value={form.password}
                  onChange={e => { setForm({ ...form, password: e.target.value }); setFieldErrors(fe => ({ ...fe, password: undefined })) }}
                />
                {fieldErrors.password && <div className="field-error">{fieldErrors.password}</div>}
                <div className="label" style={{ marginTop: 10 }}>School Location (optional)</div>
                <div className="row">
                  <div style={{ flex: 1 }}>
                    <input
                      className={`input ${fieldErrors.lat ? 'input-invalid' : ''}`}
                      type="number" step="any" placeholder="Latitude"
                      value={form.coordinates.lat}
                      onChange={e => { setForm({ ...form, coordinates: { ...form.coordinates, lat: e.target.value } }); setFieldErrors(fe => ({ ...fe, lat: undefined, coordinates: undefined })) }}
                    />
                    {fieldErrors.lat && <div className="field-error">{fieldErrors.lat}</div>}
                  </div>
                  <div style={{ flex: 1 }}>
                    <input
                      className={`input ${fieldErrors.lng ? 'input-invalid' : ''}`}
                      type="number" step="any" placeholder="Longitude"
                      value={form.coordinates.lng}
                      onChange={e => { setForm({ ...form, coordinates: { ...form.coordinates, lng: e.target.value } }); setFieldErrors(fe => ({ ...fe, lng: undefined, coordinates: undefined })) }}
                    />
                    {fieldErrors.lng && <div className="field-error">{fieldErrors.lng}</div>}
                  </div>
                </div>
                {fieldErrors.coordinates && <div className="field-error">{fieldErrors.coordinates}</div>}
                <div className="label" style={{ marginTop: 10 }}>School Logo</div>
                <input type="file" accept="image/*" onChange={handleFileChange} className="input" />
                {previewUrl && (
                  <div style={{ marginTop: 8, width: 80, height: 80, border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden' }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={previewUrl} alt="preview" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                  </div>
                )}
              </div>
            </div>
            {err && <div className="field-error" style={{ marginTop: 10 }}>{err}</div>}
            <button className="btn primary" style={{ marginTop: 14 }} disabled={creating || uploading}>
              {uploading ? 'Uploading logo…' : creating ? 'Creating…' : 'Create School'}
            </button>
          </form>
        </div>
      )}

      {loading ? (
        <div className="empty">Loading schools…</div>
      ) : schools.length === 0 ? (
        <div className="empty">No schools yet. Create the first one.</div>
      ) : (
        <div className="grid">
          {schools.map(s => {
            const id = s.id || s._id
            return (
              <div key={id} className="school-card">
                <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div className="row">
                    {s.logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={s.logoUrl} alt="" style={{ width: 42, height: 42, borderRadius: 10, objectFit: 'contain', border: '1px solid var(--border)' }} />
                    ) : (
                      <div className="stat-ico">🏫</div>
                    )}
                    <div>
                      <h3>{s.schoolName}</h3>
                      <p className="small">{s.district || s.schoolAddress}</p>
                    </div>
                  </div>
                  <span className="badge gray">{s.agent ? s.agent.name : 'No agent'}</span>
                </div>
                <p className="small">📞 {s.phone}</p>
                <div className="row" style={{ marginTop: 8, flexWrap: 'wrap' }}>
                  <Link className="btn primary" href={`/admin/schools/${id}`}>Open Dashboard</Link>
                  <button className="btn danger" onClick={() => del(id, s.schoolName)}>Delete</button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
