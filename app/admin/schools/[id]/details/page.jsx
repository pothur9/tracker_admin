"use client"
import React, { useEffect, useMemo, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { api } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'

export default function AdminSchoolDetails() {
  const { adminToken, ready } = useAuth()
  const router = useRouter()
  const params = useParams()
  const id = params?.id

  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState('')
  const [school, setSchool] = useState(null)

  useEffect(() => {
    if (!ready) return
    if (!adminToken) { router.push('/admin/login'); return }
    if (!id) return
      // We don't have a direct /admin/schools/:id spec. Use /school/stats (public) and match by id.
      ; (async () => {
        setLoading(true); setErr('')
        try {
          const stats = await api('/school/stats')
          const list = Array.isArray(stats) ? stats : []
          const found = list.find(x => (x.id || x._id) === id)
          if (!found) throw new Error('School not found')
          setSchool(found)
        } catch (e) { setErr(e.message) }
        finally { setLoading(false) }
      })()
  }, [adminToken, ready, id, router])

  const totals = useMemo(() => ({
    drivers: school?.totals?.drivers ?? 0,
    students: school?.totals?.students ?? 0,
  }), [school])

  return (
    <div className="content">
      <div className="panel">
        <h2>School Details</h2>
        <p className="small">ID: {id}</p>
      </div>

      {err && <div className="panel small" style={{ color: '#b91c1c' }}>{err}</div>}
      {loading && <div className="panel">Loading...</div>}

      {school && (
        <div className="grid">
          <div className="panel card">
            <h3>{school.schoolName}</h3>
            <div className="small">{school.schoolAddress}</div>
            <div className="small">{school.phone}</div>
            {school.logoUrl && (
              <div style={{ width: 96, height: 96, marginTop: 12, border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden' }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={school.logoUrl} alt={school.schoolName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </div>
            )}
          </div>
          <div className="panel card">
            <h3>Totals</h3>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <span className="small"><strong>Drivers:</strong> {totals.drivers}</span>
              <span className="small"><strong>Students:</strong> {totals.students}</span>
            </div>
          </div>
          <div className="panel card">
            <h3>Buses</h3>
            <a className="btn" href={`/admin/schools/${id}/bus-stats`}>View Bus Status</a>
          </div>
        </div>
      )}
    </div>
  )
}
