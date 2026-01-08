"use client"
import React, { useEffect, useState } from 'react'
import { api } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'
import { useRouter } from 'next/navigation'

export default function SchoolOverview(){
  const { schoolToken } = useAuth()
  const router = useRouter()
  const [data, setData] = useState(null)
  const [err, setErr] = useState('')

  useEffect(()=>{
    if(!schoolToken){ router.push('/'); return }
    api('/school/overview', { token: schoolToken })
      .then(setData)
      .catch(e=>setErr(e.message))
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[schoolToken])

  if(err) return <div className="panel"><h2>Overview</h2><div className="small" style={{color:'#fca5a5'}}>{err}</div></div>
  if(!data) return <div className="panel"><h2>Overview</h2><p>Loading...</p></div>

  return (
    <div className="panel">
      <h2>School Overview</h2>
      <div className="grid" style={{marginTop:12}}>
        <div className="panel card">
          <h3>Drivers</h3>
          <div className="small">{data.drivers?.length ?? 0} drivers</div>
        </div>
        <div className="panel card">
          <h3>Students</h3>
          <div className="small">{data.students?.length ?? 0} students</div>
        </div>
      </div>
      <div className="panel" style={{marginTop:12}}>
        <h3>Drivers</h3>
        <ul>
          {(data.drivers||[]).map(d=> <li key={d.id||d._id}>{d.name || d.fullName || d.phone}</li>)}
        </ul>
      </div>
    </div>
  )
}
