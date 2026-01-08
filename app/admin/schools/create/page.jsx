"use client"
import React, { useEffect, useState } from 'react'
import { api } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'
import { useRouter } from 'next/navigation'

// Cloudinary configuration from environment variables
const CLOUDINARY_CLOUD_NAME = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || 'dxruv6swh'
const CLOUDINARY_UPLOAD_PRESET = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET || 'profilephoto'
const CLOUDINARY_API_URL = process.env.NEXT_PUBLIC_CLOUDINARY_API_URL || 'https://api.cloudinary.com/v1_1'

export default function AdminSchoolsCreate() {
  const { adminToken } = useAuth()
  const router = useRouter()
  const [err, setErr] = useState('')
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [logoFile, setLogoFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')

  const [form, setForm] = useState({
    schoolName: '',
    schoolAddress: '',
    coordinates: { lat: 12.976861, lng: 77.572307 },
    logoUrl: '',
    phone: '',
    password: ''
  })

  useEffect(() => { if (!adminToken) router.push('/') }, [adminToken, router])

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

  async function onSubmit(e) {
    e.preventDefault()
    setSaving(true); setErr('')

    try {
      let logoUrl = form.logoUrl

      // Upload image to Cloudinary if a file was selected
      if (logoFile) {
        setUploading(true)
        logoUrl = await uploadToCloudinary(logoFile)
        setUploading(false)
      }

      await api('/admin/schools', {
        method: 'POST',
        token: adminToken,
        body: { ...form, logoUrl }
      })
      alert('School created')
      router.push('/admin/schools/list')
    } catch (e) {
      setErr(e.message)
      setUploading(false)
    }
    finally { setSaving(false) }
  }

  return (
    <div className="content">
      <div className="panel">
        <h2>Schools: Create</h2>
        <p className="small">Create a new school.</p>
      </div>

      <div className="panel" style={{ maxWidth: 720 }}>
        <form onSubmit={onSubmit}>
          <div className="label">School Name</div>
          <input className="input" value={form.schoolName} onChange={e => setForm({ ...form, schoolName: e.target.value })} required />
          <div className="label" style={{ marginTop: 8 }}>Address</div>
          <input className="input" value={form.schoolAddress} onChange={e => setForm({ ...form, schoolAddress: e.target.value })} required />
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
                  width: 120,
                  height: 120,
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
              <input className="input" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} required />
            </div>
          </div>
          <div className="label" style={{ marginTop: 8 }}>Password</div>
          <input className="input" type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required />
          {err && <div className="small" style={{ color: '#b91c1c', marginTop: 8 }}>{err}</div>}
          <div className="row" style={{ marginTop: 12, justifyContent: 'space-between' }}>
            <button className="btn primary" disabled={saving || uploading}>
              {uploading ? 'Uploading Image...' : saving ? 'Creating...' : 'Create School'}
            </button>
            <a className="small" href="/admin/schools/list">Back to List</a>
          </div>
        </form>
      </div>
    </div>
  )
}
