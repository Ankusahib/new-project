import { useState, useEffect } from 'react'
import { api } from '../api'

export default function Profile({ token, username }) {
  const [profile, setProfile] = useState({
    email: '',
    username: '',
    role: '',
    avatar_url: '',
    bio: '',
    job_title: '',
    slack_webhook: ''
  })
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    api.get('/api/users/me', token)
      .then(data => {
        setProfile(data)
      })
      .finally(() => setLoading(false))
  }, [token])

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    setMessage('')
    try {
      const payload = { ...profile }
      if (password) payload.password = password
      
      await api.put('/api/users/me', payload, token)
      setMessage('Profile updated successfully!')
      setPassword('')
    } catch (err) {
      setMessage(`Error: ${err.message}`)
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="fade-in"><p>Loading profile...</p></div>

  return (
    <div className="fade-in">
      <div className="page-header" style={{ marginBottom: '40px', display: 'flex', alignItems: 'center', gap: '24px' }}>
        <div style={{
          width: '80px', height: '80px', borderRadius: '50%', background: 'var(--bg-surface)', 
          border: '2px solid var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center',
          overflow: 'hidden', fontSize: '32px', color: 'var(--primary)'
        }}>
          {profile.avatar_url ? <img src={profile.avatar_url} alt="Avatar" style={{width:'100%', height:'100%', objectFit:'cover'}} /> : username.charAt(0).toUpperCase()}
        </div>
        <div>
          <h1 style={{ color: 'var(--slate-100)', marginBottom: '4px' }}>Good morning, {profile.username}</h1>
          <p style={{ color: 'var(--secondary)', fontWeight: '600' }}>{profile.job_title} | {profile.role.toUpperCase()}</p>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <span className="card-title">Profile Overview</span>
          </div>
          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label className="stat-label" style={{display:'block', marginBottom:'8px'}}>Email</label>
              <input type="email" value={profile.email} disabled style={{opacity: 0.7}} />
            </div>
            <div>
              <label className="stat-label" style={{display:'block', marginBottom:'8px'}}>Bio</label>
              <textarea 
                rows="3"
                value={profile.bio || ''} 
                onChange={e => setProfile({...profile, bio: e.target.value})}
                placeholder="Brief description about yourself..."
              />
            </div>
            <div>
              <label className="stat-label" style={{display:'block', marginBottom:'8px'}}>Job Title</label>
              <input 
                type="text" 
                value={profile.job_title || ''} 
                onChange={e => setProfile({...profile, job_title: e.target.value})}
              />
            </div>
            <div>
              <label className="stat-label" style={{display:'block', marginBottom:'8px'}}>Avatar Image URL</label>
              <input 
                type="text" 
                value={profile.avatar_url || ''} 
                onChange={e => setProfile({...profile, avatar_url: e.target.value})}
                placeholder="https://..."
              />
            </div>
            <button type="submit" className="btn" disabled={saving}>
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
            {message && <p style={{ color: message.includes('Error') ? 'var(--critical)' : 'var(--low)', fontSize: '14px' }}>{message}</p>}
          </form>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div className="card" style={{ marginBottom: 0 }}>
            <div className="card-header">
              <span className="card-title">Security</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label className="stat-label" style={{display:'block', marginBottom:'8px'}}>New Password</label>
                <input 
                  type="password" 
                  value={password} 
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Leave blank to keep current"
                />
              </div>
            </div>
          </div>

          <div className="card" style={{ marginBottom: 0 }}>
            <div className="card-header">
              <span className="card-title">Integrations (Slack)</span>
            </div>
            <p style={{fontSize: '13px', color: 'var(--slate-400)', marginBottom: '16px'}}>
              Receive mentions in real-time to the channel of your choice. Set up a Webhook URL below to automatically push critical threat alerts.
            </p>
            <div>
              <label className="stat-label" style={{display:'block', marginBottom:'8px'}}>Webhook URL</label>
              <input 
                type="text" 
                value={profile.slack_webhook || ''} 
                onChange={e => setProfile({...profile, slack_webhook: e.target.value})}
                placeholder="https://hooks.slack.com/services/..."
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
