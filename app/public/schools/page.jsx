"use client"
import React, { useEffect, useState } from 'react'
import { api } from '@/lib/api'

export default function PublicSchools(){
  const [schools, setSchools] = useState([])
  const [err, setErr] = useState('')

  useEffect(()=>{
    api('/school').then(setSchools).catch(e=>setErr(e.message))
  },[])

  return (
    <div className="panel">
      <h2>Public Schools</h2>
      {err && <div className="small" style={{color:'#fca5a5'}}>{err}</div>}
      <div className="grid" style={{marginTop:12}}>
        {schools.map(s=>{
          const id = s.id || s._id
          return (
            <div key={id} className="panel card">
              <h3>{s.schoolName || s.name}</h3>
              <div className="small">{s.schoolAddress}</div>
              <div className="row" style={{marginTop:8, justifyContent:'space-between'}}>
                <a className="btn" href={`/school/${id}/drivers`}>Drivers</a>
                <span className="small">{s.phone}</span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
