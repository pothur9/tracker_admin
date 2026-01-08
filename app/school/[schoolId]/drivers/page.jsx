"use client"
import React, { useEffect, useState } from 'react'
import { api } from '@/lib/api'
import { useParams } from 'next/navigation'

export default function DriversBySchool(){
  const params = useParams()
  const schoolId = params?.schoolId
  const [drivers, setDrivers] = useState([])
  const [err, setErr] = useState('')

  useEffect(()=>{
    if(!schoolId) return
    api(`/school/${schoolId}/drivers`).then(setDrivers).catch(e=>setErr(e.message))
  },[schoolId])

  return (
    <div className="panel">
      <h2>Drivers for School</h2>
      {err && <div className="small" style={{color:'#fca5a5'}}>{err}</div>}
      <ul>
        {drivers.map(d=> (
          <li key={d.id||d._id}>{d.name || d.fullName || d.phone}</li>
        ))}
      </ul>
    </div>
  )
}
