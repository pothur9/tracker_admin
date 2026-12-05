"use client"
import React, { useEffect, useState, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import { api } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'

const BusMap = dynamic(() => import('@/components/BusMap'), { ssr: false })

export default function AdminSchoolDetail() {
  const { id } = useParams()
  const router = useRouter()
  const { adminToken } = useAuth()
  const [school, setSchool] = useState(null)
  const [tab, setTab] = useState('buses')

  const [buses, setBuses] = useState([])
  const [drivers, setDrivers] = useState([])
  const [students, setStudents] = useState([])
  const [selectedBus, setSelectedBus] = useState(null)
  const [loading, setLoading] = useState(true)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  // Add driver/bus form
  const [driverForm, setDriverForm] = useState({ name: '', phone: '', busNumber: '' })
  // Add student form
  const [studentForm, setStudentForm] = useState({ name: '', fatherName: '', gender: 'male', phone: '', busNumber: '', class: '', section: '' })
  const [newPassword, setNewPassword] = useState('')

  const loadAll = useCallback(async () => {
    if (!adminToken || !id) return
    setLoading(true); setErr('')
    try {
      const [schoolList, busList, driverList, studentList] = await Promise.all([
        api('/admin/schools', { token: adminToken }),
        api(`/admin/schools/${id}/buses`, { token: adminToken }).catch(() => []),
        api(`/admin/schools/${id}/drivers`, { token: adminToken }).catch(() => []),
        api(`/admin/schools/${id}/students`, { token: adminToken }).catch(() => []),
      ])
      setSchool((Array.isArray(schoolList) ? schoolList : []).find(s => (s.id || s._id) === id) || null)
      setBuses(Array.isArray(busList) ? busList : [])
      setDrivers(Array.isArray(driverList) ? driverList : [])
      setStudents(Array.isArray(studentList) ? studentList : [])
    } catch (e) {
      setErr(e.message)
    } finally {
      setLoading(false)
    }
  }, [adminToken, id])

  useEffect(() => { loadAll() }, [loadAll])

  // Live-refresh bus locations while the Buses tab is open
  const refreshBuses = useCallback(async () => {
    if (!adminToken || !id) return
    try {
      const busList = await api(`/admin/schools/${id}/buses`, { token: adminToken })
      if (Array.isArray(busList)) setBuses(busList)
    } catch { /* keep old data */ }
  }, [adminToken, id])

  useEffect(() => {
    if (tab !== 'buses') return
    const t = setInterval(refreshBuses, 15000)
    return () => clearInterval(t)
  }, [tab, refreshBuses])

  async function addDriver(e) {
    e.preventDefault()
    setErr(''); setMsg('')
    try {
      await api(`/admin/schools/${id}/drivers`, { method: 'POST', body: driverForm, token: adminToken })
      setDriverForm({ name: '', phone: '', busNumber: '' })
      setMsg(`Bus ${driverForm.busNumber} created with driver ${driverForm.name}`)
      await loadAll()
    } catch (e2) { setErr(e2.message) }
  }

  async function addStudent(e) {
    e.preventDefault()
    setErr(''); setMsg('')
    try {
      await api(`/admin/schools/${id}/students`, { method: 'POST', body: studentForm, token: adminToken })
      setStudentForm({ name: '', fatherName: '', gender: 'male', phone: '', busNumber: studentForm.busNumber, class: '', section: '' })
      setMsg('Student added')
      await loadAll()
    } catch (e2) { setErr(e2.message) }
  }

  async function delStudent(sid, name) {
    if (!confirm(`Remove student "${name}"?`)) return
    try {
      await api(`/admin/students/${sid}`, { method: 'DELETE', token: adminToken })
      setStudents(s => s.filter(x => x.id !== sid))
    } catch (e2) { alert(e2.message) }
  }

  async function delDriver(did, name, busNumber) {
    if (!confirm(`Remove driver "${name}" (Bus ${busNumber})?`)) return
    try {
      await api(`/admin/drivers/${did}`, { method: 'DELETE', token: adminToken })
      await loadAll()
    } catch (e2) { alert(e2.message) }
  }

  async function resetPassword(e) {
    e.preventDefault()
    setErr(''); setMsg('')
    try {
      const res = await api(`/admin/schools/${id}/reset-password`, { method: 'POST', body: { newPassword }, token: adminToken })
      setMsg(res?.message || 'Password updated')
      setNewPassword('')
    } catch (e2) { setErr(e2.message) }
  }

  if (loading && !school) return <div className="empty">Loading school…</div>
  if (!school) return <div className="empty">School not found. <Link href="/admin/schools">Back to schools</Link></div>

  const totalStudents = students.length
  const activeBuses = buses.filter(b => b.location).length

  return (
    <div>
      <div className="page-head">
        <div className="row">
          {school.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={school.logoUrl} alt="" style={{ width: 48, height: 48, borderRadius: 12, objectFit: 'contain', border: '1px solid var(--border)' }} />
          ) : (
            <div className="stat-ico" style={{ width: 48, height: 48 }}>🏫</div>
          )}
          <div>
            <h2 style={{ margin: 0 }}>{school.schoolName}</h2>
            <p className="small" style={{ margin: 0 }}>{school.schoolAddress}{school.district ? ` · ${school.district}` : ''}</p>
          </div>
        </div>
        <Link className="btn" href="/admin/schools">← All Schools</Link>
      </div>

      <div className="stats-row">
        <div className="stat-card"><div className="stat-ico">🚌</div><div><div className="stat-val">{buses.length}</div><div className="stat-lbl">Total Buses</div></div></div>
        <div className="stat-card"><div className="stat-ico">📍</div><div><div className="stat-val">{activeBuses}</div><div className="stat-lbl">Live on Map</div></div></div>
        <div className="stat-card"><div className="stat-ico">🧑‍🎓</div><div><div className="stat-val">{totalStudents}</div><div className="stat-lbl">Students</div></div></div>
        <div className="stat-card"><div className="stat-ico">👨‍✈️</div><div><div className="stat-val">{drivers.length}</div><div className="stat-lbl">Drivers</div></div></div>
      </div>

      {msg && <div className="panel" style={{ borderColor: '#86efac', color: '#166534' }}>{msg}</div>}
      {err && <div className="panel" style={{ borderColor: '#fca5a5', color: '#b91c1c' }}>{err}</div>}

      <div className="tabs">
        <button className={`tab ${tab === 'buses' ? 'active' : ''}`} onClick={() => setTab('buses')}>Buses & Live Map</button>
        <button className={`tab ${tab === 'students' ? 'active' : ''}`} onClick={() => setTab('students')}>Students</button>
        <button className={`tab ${tab === 'drivers' ? 'active' : ''}`} onClick={() => setTab('drivers')}>Drivers</button>
        <button className={`tab ${tab === 'settings' ? 'active' : ''}`} onClick={() => setTab('settings')}>Settings</button>
      </div>

      {tab === 'buses' && (
        <>
          <div className="panel">
            <h3>Add Bus &amp; Driver</h3>
            <p className="small">A bus is created together with its driver. The driver logs into the driver app with this phone.</p>
            <form onSubmit={addDriver}>
              <div className="row" style={{ flexWrap: 'wrap' }}>
                <div style={{ flex: 2, minWidth: 160 }}>
                  <div className="label">Driver Name</div>
                  <input className="input" required value={driverForm.name} onChange={e => setDriverForm({ ...driverForm, name: e.target.value })} />
                </div>
                <div style={{ flex: 2, minWidth: 140 }}>
                  <div className="label">Driver Phone</div>
                  <input className="input" required type="tel" value={driverForm.phone} onChange={e => setDriverForm({ ...driverForm, phone: e.target.value })} />
                </div>
                <div style={{ flex: 1, minWidth: 120 }}>
                  <div className="label">Bus Number</div>
                  <input className="input" required value={driverForm.busNumber} onChange={e => setDriverForm({ ...driverForm, busNumber: e.target.value })} placeholder="e.g. KA01" />
                </div>
                <div style={{ flex: 'none', alignSelf: 'flex-end' }}>
                  <button className="btn primary">Add</button>
                </div>
              </div>
            </form>
          </div>

          <div className="grid">
            {buses.length === 0 ? <div className="empty">No buses yet. Add the first bus above.</div> : buses.map(b => (
              <div key={b.busNumber} className="bus-tile" onClick={() => setSelectedBus(b)}>
                <div className="bus-tile-head">
                  <span className="bus-chip">🚌 {b.busNumber}</span>
                  <span className={`badge ${b.location ? 'green' : 'gray'}`}>{b.location ? 'Live' : 'Offline'}</span>
                </div>
                <BusMap bus={b} size="mini" />
                <div className="bus-tile-head" style={{ borderTop: '1px solid var(--border)' }}>
                  <span className="small">👨‍✈️ {b.driver?.name} · 📞 {b.driver?.phone}</span>
                  <span className="small">🧑‍🎓 {b.studentCount}</span>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {selectedBus && (
        <div className="map-modal" onClick={() => setSelectedBus(null)}>
          <div className="map-modal-inner" onClick={e => e.stopPropagation()}>
            <div className="map-modal-head">
              <div>
                <span className="bus-chip">🚌 Bus {selectedBus.busNumber}</span>
                <span className="small" style={{ marginLeft: 10 }}>
                  👨‍✈️ {selectedBus.driver?.name} · 📞 {selectedBus.driver?.phone} · 🧑‍🎓 {selectedBus.studentCount} student(s)
                  {selectedBus.location ? ` · updated ${new Date(selectedBus.location.updatedAt).toLocaleString()}` : ''}
                </span>
              </div>
              <button className="btn" onClick={() => setSelectedBus(null)}>✕ Close</button>
            </div>
            <div className="map-modal-body">
              <BusMap bus={selectedBus} size="big" />
            </div>
          </div>
        </div>
      )}

      {tab === 'students' && (
        <>
          <div className="panel">
            <h3>Add Student</h3>
            <p className="small">The student/parent logs into the mobile app with this phone number (OTP based). Pick an existing bus.</p>
            <form onSubmit={addStudent}>
              <div className="row" style={{ flexWrap: 'wrap' }}>
                <div style={{ flex: 2, minWidth: 140 }}>
                  <div className="label">Student Name</div>
                  <input className="input" required value={studentForm.name} onChange={e => setStudentForm({ ...studentForm, name: e.target.value })} />
                </div>
                <div style={{ flex: 2, minWidth: 140 }}>
                  <div className="label">Father&apos;s Name</div>
                  <input className="input" value={studentForm.fatherName} onChange={e => setStudentForm({ ...studentForm, fatherName: e.target.value })} />
                </div>
                <div style={{ flex: 1, minWidth: 110 }}>
                  <div className="label">Phone</div>
                  <input className="input" required type="tel" value={studentForm.phone} onChange={e => setStudentForm({ ...studentForm, phone: e.target.value })} />
                </div>
                <div style={{ flex: 1, minWidth: 100 }}>
                  <div className="label">Bus</div>
                  <select className="input" required value={studentForm.busNumber} onChange={e => setStudentForm({ ...studentForm, busNumber: e.target.value })}>
                    <option value="">Select bus</option>
                    {buses.map(b => <option key={b.busNumber} value={b.busNumber}>{b.busNumber}</option>)}
                  </select>
                </div>
                <div style={{ flex: 1, minWidth: 80 }}>
                  <div className="label">Class</div>
                  <input className="input" required value={studentForm.class} onChange={e => setStudentForm({ ...studentForm, class: e.target.value })} placeholder="5" />
                </div>
                <div style={{ flex: 1, minWidth: 80 }}>
                  <div className="label">Section</div>
                  <input className="input" required value={studentForm.section} onChange={e => setStudentForm({ ...studentForm, section: e.target.value })} placeholder="A" />
                </div>
                <div style={{ flex: 'none', alignSelf: 'flex-end' }}>
                  <button className="btn primary">Add</button>
                </div>
              </div>
            </form>
          </div>

          {students.length === 0 ? <div className="empty">No students yet.</div> : (
            <div className="panel" style={{ overflowX: 'auto' }}>
              <table className="table">
                <thead>
                  <tr><th>Student</th><th>Class</th><th>Bus</th><th>Phone</th><th></th></tr>
                </thead>
                <tbody>
                  {students.map(s => (
                    <tr key={s.id}>
                      <td><div>{s.name}</div><div className="small">{s.fatherName}</div></td>
                      <td>{s.class} - {s.section}</td>
                      <td><span className="bus-chip">🚌 {s.busNumber}</span></td>
                      <td>{s.phone}</td>
                      <td><button className="btn danger" onClick={() => delStudent(s.id, s.name)}>Remove</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {tab === 'drivers' && drivers.length === 0 ? (
        <div className="empty">No drivers yet. Add a bus with its driver in the Buses tab.</div>
      ) : tab === 'drivers' ? (
        <div className="panel" style={{ overflowX: 'auto' }}>
          <table className="table">
            <thead><tr><th>Driver</th><th>Phone</th><th>Bus</th><th>Sharing</th><th></th></tr></thead>
            <tbody>
              {drivers.map(d => (
                <tr key={d.id}>
                  <td>{d.name}</td>
                  <td>{d.phone}</td>
                  <td><span className="bus-chip">🚌 {d.busNumber}</span></td>
                  <td><span className={`badge ${d.isSharingLocation ? 'green' : 'gray'}`}>{d.isSharingLocation ? 'Live' : 'Off'}</span></td>
                  <td><button className="btn danger" onClick={() => delDriver(d.id, d.name, d.busNumber)}>Remove</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {tab === 'settings' && (
        <div className="panel" style={{ maxWidth: 480 }}>
          <h3>Reset School Password</h3>
          <p className="small">The school logs in with phone <strong>{school.phone}</strong> and its password. Set a new one here.</p>
          <form onSubmit={resetPassword}>
            <div className="label">New Password</div>
            <input className="input" required type="password" minLength={6} value={newPassword} onChange={e => setNewPassword(e.target.value)} />
            <button className="btn primary" style={{ marginTop: 12 }}>Reset Password</button>
          </form>
        </div>
      )}
    </div>
  )
}
