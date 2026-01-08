"use client"
import React, { useEffect, useMemo, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { api } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'

export default function AdminSchoolDrivers(){
  const { adminToken, ready } = useAuth()
  const router = useRouter()
  const params = useParams()
  const id = params?.id

  const [drivers, setDrivers] = useState([])
  const [school, setSchool] = useState(null)
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState('')

  useEffect(()=>{
    if(!ready) return
    if(!adminToken){ router.push('/admin/login'); return }
    if(!id) return
    ;(async()=>{
      setLoading(true); setErr('')
      try{
        // Fetch drivers (public endpoint by schoolId)
        const drv = await api(`/school/${id}/drivers`)
        setDrivers(Array.isArray(drv) ? drv : [])
        // Find school details from /school/stats (public)
        const stats = await api('/school/stats')
        const list = Array.isArray(stats) ? stats : []
        const found = list.find(x => (x.id || x._id) === id)
        setSchool(found || null)
      }catch(e){ setErr(e.message) }
      finally{ setLoading(false) }
    })()
  },[adminToken, ready, id, router])

  const studentCount = useMemo(()=> school?.totals?.students ?? 0, [school])

  return (
    <div className="content">
      <div className="panel">
        <h2>Drivers</h2>
        <p className="small">School ID: {id}</p>
      </div>
      {err && <div className="panel small" style={{color:'#b91c1c'}}>{err}</div>}
      {loading && <div className="panel">Loading...</div>}

      {school && (
        <div className="panel">
          <div className="row" style={{justifyContent:'space-between'}}>
            <div>
              <strong>{school.schoolName}</strong>
              <div className="small">{school.schoolAddress}</div>
              <div className="small">{school.phone}</div>
            </div>
            <div className="row" style={{gap:16}}>
              <span className="small"><strong>Drivers:</strong> {school.totals?.drivers ?? 0}</span>
              <span className="small"><strong>Students:</strong> {studentCount}</span>
            </div>
          </div>
        </div>
      )}

      <div className="panel">
        <h3>Driver List</h3>
        {drivers.length === 0 ? (
          <p className="small">No drivers found.</p>
        ) : (
          <table className="table">
            <thead>
              <tr><th>Name</th><th>Phone</th></tr>
            </thead>
            <tbody>
              {drivers.map(d=> (
                <tr key={d.id||d._id||d.phone}>
                  <td>{d.name || d.fullName || '-'}</td>
                  <td>{d.phone || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
