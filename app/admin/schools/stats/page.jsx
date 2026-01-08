"use client"
import React, { useEffect, useState } from 'react'
import Image from 'next/image'
import { api } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'
import { useRouter } from 'next/navigation'

export default function AdminSchoolsStats(){
  const { adminToken, ready } = useAuth()
  const router = useRouter()
  const [stats, setStats] = useState([])
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState('')

  useEffect(()=>{
    if(!ready) return
    if(!adminToken){ router.push('/admin/login'); return }
    load()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[adminToken, ready])

  async function load(){
    setLoading(true); setErr('')
    try{
      const data = await api('/school/stats') // public endpoint
      setStats(Array.isArray(data) ? data : [])
    }catch(e){ setErr(e.message) }
    finally{ setLoading(false) }
  }

  async function del(id){
    if(!confirm('Delete this school?')) return
    try{
      await api(`/admin/schools/${id}`, { method:'DELETE', token: adminToken })
      setStats(s=>s.filter(x=> (x.id||x._id) !== id))
    }catch(e){ alert(e.message) }
  }

  return (
    <div className="content">
      <div className="panel">
        <h2>Schools: Stats</h2>
        <p className="small">Data from GET /api/school/stats. Full-width CRM panel.</p>
      </div>
      {err && <div className="panel small" style={{color:'#b91c1c'}}>{err}</div>}

      {loading ? (
        <div className="panel">Loading...</div>
      ) : (
        <div className="grid">
          {stats.map(s=>{
            const id = s.id || s._id
            const name = s.schoolName || s.name
            const drivers = s.totals?.drivers ?? 0
            const students = s.totals?.students ?? 0
            return (
              <div key={id} className="panel card">
                <div className="row" style={{justifyContent:'space-between'}}>
                  <div>
                    <h3>{name}</h3>
                    <div className="small">{s.schoolAddress}</div>
                    <div className="small">{s.phone}</div>
                  </div>
                  {s.logoUrl && (
                    <div style={{width:56, height:56, position:'relative', borderRadius:8, overflow:'hidden', border:'1px solid var(--border)'}}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={s.logoUrl} alt={name} style={{width:'100%', height:'100%', objectFit:'cover'}} />
                    </div>
                  )}
                </div>
                <div className="row" style={{marginTop:12, justifyContent:'space-between'}}>
                  <span className="small"><strong>Drivers:</strong> {drivers}</span>
                  <span className="small"><strong>Students:</strong> {students}</span>
                </div>
                <div className="row" style={{marginTop:12, justifyContent:'flex-end', gap:8}}>
                  <a className="btn" href={`/admin/schools/${id}/details`}>Details</a>
                  <a className="btn" href={`/admin/schools/${id}/bus-stats`}>Bus Stats</a>
                  <button className="btn danger" onClick={()=>del(id)}>Delete</button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
