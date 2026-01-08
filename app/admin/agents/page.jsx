"use client"
import React, { useEffect, useState } from 'react'
import { api } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'
import { useRouter } from 'next/navigation'

export default function AdminAgents() {
    const { adminToken, ready } = useAuth()
    const router = useRouter()
    const [agents, setAgents] = useState([])
    const [loading, setLoading] = useState(false)
    const [err, setErr] = useState('')

    const [form, setForm] = useState({
        name: '',
        phone: '',
        email: ''
    })

    useEffect(() => {
        if (!ready) return
        if (!adminToken) { router.push('/'); return }
        loadAgents()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [adminToken, ready])

    async function loadAgents() {
        setLoading(true); setErr('')
        try {
            const data = await api('/admin/agents', { token: adminToken })
            setAgents(Array.isArray(data) ? data : [])
        } catch (e) { setErr(e.message) }
        finally { setLoading(false) }
    }

    async function createAgent(e) {
        e.preventDefault()
        setErr('')
        if (!form.name || !form.phone) {
            setErr('Name and phone are required')
            return
        }
        try {
            await api('/admin/agents', { method: 'POST', body: form, token: adminToken })
            await loadAgents()
            setForm({ name: '', phone: '', email: '' })
            alert('Agent created')
        } catch (e) { setErr(e.message) }
    }

    async function del(id) {
        if (!confirm('Delete this agent?')) return
        try {
            await api(`/admin/agents/${id}`, { method: 'DELETE', token: adminToken })
            setAgents(a => a.filter(x => (x.id || x._id) !== id))
        } catch (e) { alert(e.message) }
    }

    return (
        <div className="content">
            <div className="panel">
                <h2>Agents</h2>
                <p className="small">Create and manage agents. Agent IDs can be linked to schools.</p>
            </div>

            <div className="grid">
                <div className="panel">
                    <h3>Create Agent</h3>
                    <form onSubmit={createAgent}>
                        <div className="label">Name *</div>
                        <input
                            className="input"
                            value={form.name}
                            onChange={e => setForm({ ...form, name: e.target.value })}
                            placeholder="Agent Name"
                        />
                        <div className="label" style={{ marginTop: 8 }}>Phone *</div>
                        <input
                            className="input"
                            value={form.phone}
                            onChange={e => setForm({ ...form, phone: e.target.value })}
                            placeholder="Phone Number"
                        />
                        <div className="label" style={{ marginTop: 8 }}>Email</div>
                        <input
                            className="input"
                            type="email"
                            value={form.email}
                            onChange={e => setForm({ ...form, email: e.target.value })}
                            placeholder="Email (optional)"
                        />
                        {err && <div className="small" style={{ color: '#b91c1c', marginTop: 8 }}>{err}</div>}
                        <div className="row" style={{ marginTop: 12, justifyContent: 'space-between' }}>
                            <button className="btn primary">Create Agent</button>
                            <a className="small" href="/admin/schools">Back to Schools</a>
                        </div>
                    </form>
                </div>

                <div className="panel">
                    <h3>All Agents</h3>
                    {loading ? <p>Loading...</p> : (
                        <table className="table">
                            <thead>
                                <tr><th>Name</th><th>Phone</th><th>Email</th><th>Actions</th></tr>
                            </thead>
                            <tbody>
                                {agents.map(a => {
                                    const id = a.id || a._id
                                    return (
                                        <tr key={id}>
                                            <td>
                                                <div>{a.name}</div>
                                                <div className="small" style={{ color: '#888' }}>ID: {id}</div>
                                            </td>
                                            <td>{a.phone}</td>
                                            <td>{a.email || '-'}</td>
                                            <td>
                                                <button className="btn danger" onClick={() => del(id)}>Delete</button>
                                            </td>
                                        </tr>
                                    )
                                })}
                                {agents.length === 0 && (
                                    <tr><td colSpan={4} style={{ textAlign: 'center', color: '#888' }}>No agents yet</td></tr>
                                )}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>
        </div>
    )
}
