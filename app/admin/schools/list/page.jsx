"use client"
import React, { useEffect, useState } from 'react'
import { api } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'
import { useRouter } from 'next/navigation'

export default function AdminSchoolsList(){
  const { adminToken, ready } = useAuth()
  const router = useRouter()
  const [schools, setSchools] = useState([])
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
      const data = await api('/admin/schools', { token: adminToken })
      setSchools(Array.isArray(data) ? data : [])
    }catch(e){ setErr(e.message) }
    finally{ setLoading(false) }
  }

  async function del(id){
    if(!confirm('Delete this school?')) return
    try{
      await api(`/admin/schools/${id}`, { method:'DELETE', token: adminToken })
      setSchools(s=>s.filter(x=> (x.id||x._id) !== id))
    }catch(e){ alert(e.message) }
  }

  return (
    <div className="content">
      <div className="panel">
        <h2>Schools: List</h2>
        <p className="small">View and manage all schools. Width is full for CRM layout.</p>
      </div>
      {err && <div className="panel small" style={{color:'#b91c1c'}}>{err}</div>}
      <div className="panel">
        {loading? <p>Loading...</p> : (
          <table className="table">
            <thead>
              <tr><th>Name</th><th>Phone</th><th>Address</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {schools.map(s=>{
                const id = s.id || s._id
                const name = s.schoolName || s.name
                return (
                  <tr key={id}>
                    <td>{name}</td>
                    <td>{s.phone}</td>
                    <td><div className="small">{s.schoolAddress}</div></td>
                    <td className="row">
                      <a className="btn" href={`/admin/schools/${id}/details`}>Details</a>
                      <a className="btn" href={`/admin/schools/${id}/drivers`}>Drivers</a>
                      <a className="btn" href={`/admin/schools/${id}/bus-stats`}>Bus Stats</a>
                      <button className="btn danger" onClick={()=>del(id)}>Delete</button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
