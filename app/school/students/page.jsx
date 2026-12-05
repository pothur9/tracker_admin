"use client"
import React, { useEffect, useState } from 'react'
import { api } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'

export default function SchoolStudents() {
  const { schoolToken, schoolInfo } = useAuth()
  const [students, setStudents] = useState([])
  const [buses, setBuses] = useState([])
  const [filterBus, setFilterBus] = useState('')
  const [loading, setLoading] = useState(true)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const [form, setForm] = useState({ name: '', fatherName: '', gender: 'male', phone: '', busNumber: '', class: '', section: '' })

  async function load() {
    if (!schoolToken) return
    setLoading(true); setErr('')
    try {
      const [studentList, busList] = await Promise.all([
        api('/school/students', { token: schoolToken }).catch(() => []),
        api('/school/buses', { token: schoolToken }).catch(() => []),
      ])
      setStudents(Array.isArray(studentList) ? studentList : [])
      setBuses(Array.isArray(busList) ? busList : [])
    } catch (e) { setErr(e.message) }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [schoolToken]) // eslint-disable-line

  async function addStudent(e) {
    e.preventDefault()
    setErr(''); setMsg('')
    try {
      await api('/school/students', { method: 'POST', body: form, token: schoolToken })
      setForm({ name: '', fatherName: '', gender: 'male', phone: '', busNumber: form.busNumber, class: '', section: '' })
      setMsg('Student added')
      await load()
    } catch (e2) { setErr(e2.message) }
  }

  async function del(sid, name) {
    if (!confirm(`Remove student "${name}"?`)) return
    try {
      await api(`/school/students/${sid}`, { method: 'DELETE', token: schoolToken })
      setStudents(s => s.filter(x => x.id !== sid))
    } catch (e2) { alert(e2.message) }
  }

  const filtered = filterBus ? students.filter(s => s.busNumber === filterBus) : students
  const byBus = {}
  filtered.forEach(s => { (byBus[s.busNumber] = byBus[s.busNumber] || []).push(s) })

  return (
    <div>
      <div className="page-head">
        <h2>Students</h2>
        <select className="input" style={{ width: 180 }} value={filterBus} onChange={e => setFilterBus(e.target.value)}>
          <option value="">All buses</option>
          {buses.map(b => <option key={b.busNumber} value={b.busNumber}>Bus {b.busNumber}</option>)}
        </select>
      </div>

      {msg && <div className="panel" style={{ borderColor: '#86efac', color: '#166534' }}>{msg}</div>}
      {err && <div className="panel" style={{ borderColor: '#fca5a5', color: '#b91c1c' }}>{err}</div>}

      <div className="panel">
        <h3>Add Student</h3>
        <p className="small">The student/parent logs into the mobile app with this phone number (OTP based).</p>
        <form onSubmit={addStudent}>
          <div className="row" style={{ flexWrap: 'wrap' }}>
            <div style={{ flex: 2, minWidth: 140 }}>
              <div className="label">Student Name</div>
              <input className="input" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
            </div>
            <div style={{ flex: 2, minWidth: 140 }}>
              <div className="label">Father&apos;s Name</div>
              <input className="input" value={form.fatherName} onChange={e => setForm({ ...form, fatherName: e.target.value })} />
            </div>
            <div style={{ flex: 1, minWidth: 110 }}>
              <div className="label">Phone</div>
              <input className="input" required type="tel" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div style={{ flex: 1, minWidth: 100 }}>
              <div className="label">Bus</div>
              <select className="input" required value={form.busNumber} onChange={e => setForm({ ...form, busNumber: e.target.value })}>
                <option value="">Select bus</option>
                {buses.map(b => <option key={b.busNumber} value={b.busNumber}>{b.busNumber}</option>)}
              </select>
            </div>
            <div style={{ flex: 1, minWidth: 80 }}>
              <div className="label">Class</div>
              <input className="input" required value={form.class} onChange={e => setForm({ ...form, class: e.target.value })} placeholder="5" />
            </div>
            <div style={{ flex: 1, minWidth: 80 }}>
              <div className="label">Section</div>
              <input className="input" required value={form.section} onChange={e => setForm({ ...form, section: e.target.value })} placeholder="A" />
            </div>
            <div style={{ flex: 'none', alignSelf: 'flex-end' }}>
              <button className="btn primary">Add</button>
            </div>
          </div>
        </form>
        {buses.length === 0 && <p className="small" style={{ marginTop: 10, color: '#b45309' }}>No buses yet — add a bus &amp; driver first (Buses &amp; Drivers page).</p>}
      </div>

      {loading ? <div className="empty">Loading…</div> : Object.keys(byBus).length === 0 ? (
        <div className="empty">No students yet.</div>
      ) : (
        Object.entries(byBus).map(([busNumber, list]) => (
          <div key={busNumber} className="panel" style={{ overflowX: 'auto' }}>
            <div className="row" style={{ justifyContent: 'space-between', marginBottom: 10 }}>
              <span className="bus-chip">🚌 Bus {busNumber}</span>
              <span className="small">{list.length} student{list.length === 1 ? '' : 's'}</span>
            </div>
            <table className="table">
              <thead><tr><th>Student</th><th>Class</th><th>Phone</th><th></th></tr></thead>
              <tbody>
                {list.map(s => (
                  <tr key={s.id}>
                    <td><div>{s.name}</div><div className="small">{s.fatherName}</div></td>
                    <td>{s.class} - {s.section}</td>
                    <td>{s.phone}</td>
                    <td><button className="btn danger" onClick={() => del(s.id, s.name)}>Remove</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))
      )}
    </div>
  )
}
