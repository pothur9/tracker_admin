"use client"
import React, { useEffect, useState } from 'react'
import { api } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'

export default function SchoolBuses() {
  const { schoolToken } = useAuth()
  const [buses, setBuses] = useState([])
  const [loading, setLoading] = useState(true)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const [form, setForm] = useState({ name: '', phone: '', busNumber: '' })

  async function load() {
    if (!schoolToken) return
    setLoading(true); setErr('')
    try {
      const busList = await api('/school/buses', { token: schoolToken })
      setBuses(Array.isArray(busList) ? busList : [])
    } catch (e) { setErr(e.message) }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [schoolToken]) // eslint-disable-line

  async function addBus(e) {
    e.preventDefault()
    setErr(''); setMsg('')
    try {
      await api('/school/drivers', { method: 'POST', body: form, token: schoolToken })
      setMsg(`Bus ${form.busNumber} added`)
      setForm({ name: '', phone: '', busNumber: '' })
      await load()
    } catch (e2) { setErr(e2.message) }
  }

  async function delBus(b) {
    if (!confirm(`Remove Bus ${b.busNumber} and driver ${b.driver?.name}?`)) return
    try {
      await api(`/school/drivers/${b.driver.id}`, { method: 'DELETE', token: schoolToken })
      await load()
    } catch (e2) { alert(e2.message) }
  }

  return (
    <div>
      <div className="page-head">
        <h2>Buses &amp; Drivers</h2>
      </div>

      {msg && <div className="panel" style={{ borderColor: '#86efac', color: '#166534' }}>{msg}</div>}
      {err && <div className="panel" style={{ borderColor: '#fca5a5', color: '#b91c1c' }}>{err}</div>}

      <div className="panel">
        <h3>Add Bus &amp; Driver</h3>
        <p className="small">A bus is created together with its driver. The driver logs into the driver app with this phone.</p>
        <form onSubmit={addBus}>
          <div className="row" style={{ flexWrap: 'wrap' }}>
            <div style={{ flex: 2, minWidth: 160 }}>
              <div className="label">Driver Name</div>
              <input className="input" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
            </div>
            <div style={{ flex: 2, minWidth: 140 }}>
              <div className="label">Driver Phone</div>
              <input className="input" required type="tel" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div style={{ flex: 1, minWidth: 120 }}>
              <div className="label">Bus Number</div>
              <input className="input" required value={form.busNumber} onChange={e => setForm({ ...form, busNumber: e.target.value })} placeholder="e.g. KA01" />
            </div>
            <div style={{ flex: 'none', alignSelf: 'flex-end' }}>
              <button className="btn primary">Add</button>
            </div>
          </div>
        </form>
      </div>

      {loading ? <div className="empty">Loading…</div> : buses.length === 0 ? (
        <div className="empty">No buses yet. Add the first one above.</div>
      ) : (
        <div className="grid">
          {buses.map(b => (
            <div key={b.busNumber} className="school-card">
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <span className="bus-chip">🚌 Bus {b.busNumber}</span>
                <span className={`badge ${b.location ? 'green' : 'gray'}`}>{b.location ? 'Live' : 'No location'}</span>
              </div>
              <p className="small" style={{ marginTop: 6 }}>👨‍✈️ {b.driver?.name} · 📞 {b.driver?.phone}</p>
              <p className="small">🧑‍🎓 {b.studentCount} student{b.studentCount === 1 ? '' : 's'}</p>
              {b.location && <p className="small">Last update: {new Date(b.location.updatedAt).toLocaleString()}</p>}
              <button className="btn danger" style={{ marginTop: 6, alignSelf: 'flex-start' }} onClick={() => delBus(b)}>Remove</button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
