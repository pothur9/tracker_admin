"use client"
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { api } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'

export default function AdminDashboard() {
  const { adminToken } = useAuth()
  const [schools, setSchools] = useState([])
  const [buses, setBuses] = useState(0)
  const [students, setStudents] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!adminToken) return
    ;(async () => {
      try {
        const list = await api('/admin/schools', { token: adminToken })
        setSchools(Array.isArray(list) ? list : [])
        // Aggregate buses + students across schools via the public stats endpoint
        const stats = await api('/school/stats')
        if (Array.isArray(stats)) {
          setBuses(stats.reduce((s, x) => s + (x.totalBuses || x.busCount || 0), 0))
          setStudents(stats.reduce((s, x) => s + (x.totalStudents || x.studentCount || 0), 0))
        }
      } catch (e) {
        console.error(e)
      } finally {
        setLoading(false)
      }
    })()
  }, [adminToken])

  return (
    <div>
      <div className="page-head">
        <h2>Dashboard</h2>
        <Link className="btn primary" href="/admin/schools">Manage Schools</Link>
      </div>

      <div className="stats-row">
        <div className="stat-card">
          <div className="stat-ico">🏫</div>
          <div><div className="stat-val">{loading ? '…' : schools.length}</div><div className="stat-lbl">Schools</div></div>
        </div>
        <div className="stat-card">
          <div className="stat-ico">🚌</div>
          <div><div className="stat-val">{loading ? '…' : buses}</div><div className="stat-lbl">Buses</div></div>
        </div>
        <div className="stat-card">
          <div className="stat-ico">🧑‍🎓</div>
          <div><div className="stat-val">{loading ? '…' : students}</div><div className="stat-lbl">Students</div></div>
        </div>
      </div>

      <h3 style={{ marginBottom: 10 }}>Schools</h3>
      {loading ? <div className="empty">Loading…</div> : schools.length === 0 ? (
        <div className="empty">No schools yet. <Link href="/admin/schools">Create the first one</Link>.</div>
      ) : (
        <div className="grid">
          {schools.slice(0, 8).map(s => {
            const id = s.id || s._id
            return (
              <Link key={id} href={`/admin/schools/${id}`} className="school-card">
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
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
