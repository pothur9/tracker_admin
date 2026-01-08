"use client"
import React, { useEffect, useState } from 'react'
import { api } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'
import { useRouter } from 'next/navigation'

export default function AdminTools(){
  const { adminToken } = useAuth()
  const router = useRouter()

  const [fullLoading, setFullLoading] = useState(false)
  const [fullErr, setFullErr] = useState('')
  const [fullData, setFullData] = useState(null)

  const [busSchoolId, setBusSchoolId] = useState('')
  const [busNumber, setBusNumber] = useState('')
  const [busCount, setBusCount] = useState(null)
  const [busLoading, setBusLoading] = useState(false)
  const [busErr, setBusErr] = useState('')

  useEffect(()=>{
    if(!adminToken){ router.push('/'); return }
  },[adminToken, router])

  async function fetchFull(){
    setFullLoading(true); setFullErr(''); setFullData(null)
    try{
      const data = await api('/admin/schools/full', { token: adminToken })
      setFullData(data)
    }catch(e){ setFullErr(e.message) }
    finally{ setFullLoading(false) }
  }

  async function fetchBusStudentsCount(e){
    e?.preventDefault?.()
    setBusErr(''); setBusCount(null); setBusLoading(true)
    try{
      if(!busSchoolId || !busNumber) throw new Error('Provide schoolId and bus number')
      const data = await api(`/admin/schools/${busSchoolId}/buses/${encodeURIComponent(busNumber)}/students/count`, { token: adminToken })
      setBusCount(typeof data === 'number' ? data : (data?.count ?? null))
    }catch(e){ setBusErr(e.message) }
    finally{ setBusLoading(false) }
  }

  return (
    <div className="content">
      <div className="panel">
        <h2>Tools</h2>
        <p className="small">Admin utilities and reports.</p>
      </div>

      <div className="grid">
        <div className="panel">
          <h3>All Schools (Full)</h3>
          <p className="small">GET /api/admin/schools/full</p>
          <div className="row" style={{marginTop:8}}>
            <button className="btn" onClick={fetchFull} disabled={fullLoading}>{fullLoading? 'Fetching...' : 'Fetch Full List'}</button>
          </div>
          {fullErr && <div className="small" style={{color:'#b91c1c', marginTop:8}}>{fullErr}</div>}
          {fullData && (
            (()=>{
              const list = Array.isArray(fullData) ? fullData : (fullData?.schools ?? [])
              if(!Array.isArray(list) || list.length === 0){
                return <div className="small" style={{marginTop:8}}>No data found.</div>
              }
              return (
                <div style={{marginTop:12}}>
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Phone</th>
                        <th>Address</th>
                        <th>Drivers</th>
                        <th>Students</th>
                        <th>Buses</th>
                      </tr>
                    </thead>
                    <tbody>
                      {list.map((s)=>{
                        const id = s.id || s._id
                        const name = s.schoolName || s.name || '-'
                        const phone = s.phone || '-'
                        const address = s.schoolAddress || s.address || '-'
                        const driversCount = (Array.isArray(s.drivers) ? s.drivers.length : (s.driversCount ?? s.driverCount ?? 0))
                        const studentsCount = (Array.isArray(s.students) ? s.students.length : (s.studentsCount ?? s.studentCount ?? 0))
                        const busesCount = (Array.isArray(s.buses) ? s.buses.length : (s.busesCount ?? s.busCount ?? 0))
                        return (
                          <tr key={id || name+phone}>
                            <td>{name}</td>
                            <td>{phone}</td>
                            <td>{address}</td>
                            <td>{driversCount}</td>
                            <td>{studentsCount}</td>
                            <td>{busesCount}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )
            })()
          )}
        </div>

        <div className="panel">
          <h3>Students Count by Bus</h3>
          <p className="small">GET /api/admin/schools/:schoolId/buses/:busNumber/students/count</p>
          <form onSubmit={fetchBusStudentsCount}>
            <div className="row" style={{marginTop:8}}>
              <div style={{flex:1}}>
                <div className="label">School ID</div>
                <input className="input" value={busSchoolId} onChange={e=>setBusSchoolId(e.target.value)} placeholder="SCHOOL_ID" />
              </div>
              <div style={{flex:1}}>
                <div className="label">Bus Number</div>
                <input className="input" value={busNumber} onChange={e=>setBusNumber(e.target.value)} placeholder="BUS_NUMBER" />
              </div>
            </div>
            <div className="row" style={{marginTop:12}}>
              <button className="btn primary" disabled={busLoading}>{busLoading? 'Checking...' : 'Get Count'}</button>
              {busErr && <span className="small" style={{color:'#b91c1c'}}>{busErr}</span>}
            </div>
          </form>
          {busCount !== null && (
            <div className="panel" style={{marginTop:12}}>
              <strong>Count:</strong> {busCount}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
