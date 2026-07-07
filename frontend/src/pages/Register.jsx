import { useState } from 'react'
import { api } from '../api'
import { Link } from 'react-router-dom'

export default function Register({ onLogin }) {
  const [form, setForm] = useState({ username: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(''); setLoading(true)
    try {
      const res = await api.post('/api/auth/register', form)
      onLogin(res.token, { username: res.username, role: res.role })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-bg-glow left" />
      <div className="auth-bg-glow right" />
      <div className="auth-card fade-in-up">
        <div className="auth-logo">
          <div className="logo-mark" style={{ display:'flex', alignItems:'center', gap:10, justifyContent:'center' }}>
            <div className="logo-icon">🕵️</div>
            <div className="logo-text">Shadow<span>Trace</span></div>
          </div>
          <p style={{ color:'var(--text-muted)', fontSize:12, marginTop:6 }}>Dark Web Monitoring & Threat Intelligence</p>
        </div>
        <div className="auth-title">Create Analyst Account</div>
        <div className="auth-subtitle">Join the intelligence network</div>
        {error && <div className="alert-banner danger">⚠ {error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-field">
            <label>Username</label>
            <input placeholder="analyst_handle" value={form.username} onChange={e => setForm(f=>({...f, username:e.target.value}))} required />
          </div>
          <div className="form-field">
            <label>Email Address</label>
            <input type="email" placeholder="you@org.com" value={form.email} onChange={e => setForm(f=>({...f, email:e.target.value}))} required />
          </div>
          <div className="form-field">
            <label>Password</label>
            <input type="password" placeholder="••••••••" value={form.password} onChange={e => setForm(f=>({...f, password:e.target.value}))} required />
          </div>
          <button type="submit" className="btn btn-primary" style={{ width:'100%', justifyContent:'center' }} disabled={loading}>
            {loading ? 'Creating Account...' : '🛡 Create Account'}
          </button>
        </form>
        <div className="auth-footer">Already have an account? <Link to="/login">Sign in</Link></div>
      </div>
    </div>
  )
}
