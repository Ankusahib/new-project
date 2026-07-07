import { useEffect, useState } from 'react'
import { api, formatDate } from '../api'
import { Trash2, Plus, Eye } from 'lucide-react'

const TYPE_OPTS = ['keyword','domain','brand','email']

export default function BrandMonitor({ token }) {
  const [items, setItems]     = useState([])
  const [loading, setLoading] = useState(true)
  const [form, setForm]       = useState({ keyword:'', item_type:'brand' })
  const [adding, setAdding]   = useState(false)
  const [error, setError]     = useState('')
  const [success, setSuccess] = useState('')

  const load = () => api.get('/api/watchlist', token).then(setItems).finally(()=>setLoading(false))
  useEffect(() => { load() }, [token])

  const addItem = async (e) => {
    e.preventDefault()
    if (!form.keyword.trim()) return
    setAdding(true); setError(''); setSuccess('')
    try {
      await api.post('/api/watchlist', form, token)
      setSuccess(`✅ "${form.keyword}" added to watchlist`)
      setForm(f=>({...f, keyword:''}))
      load()
    } catch(err) { setError(err.message) }
    finally { setAdding(false) }
  }

  const deleteItem = async (id) => {
    await api.delete(`/api/watchlist/${id}`, token)
    setItems(prev=>prev.filter(i=>i.id!==id))
  }

  const totalAlerts = items.reduce((s,i)=>s+i.alert_count, 0)

  return (
    <div className="fade-in">
      <div className="page-header">
        <h1>👁 Brand Monitor</h1>
        <p>Track keywords, domains, and brand mentions across dark web channels</p>
      </div>
      <div className="page-body">

        <div className="grid-3" style={{marginBottom:24}}>
          <div className="stat-card" style={{'--gradient':'linear-gradient(90deg,#06b6d4,#3b82f6)'}}>
            <div className="stat-value" style={{color:'#06b6d4'}}>{items.length}</div>
            <div className="stat-label">Active Watchlist Items</div>
            <div className="stat-icon">👁</div>
          </div>
          <div className="stat-card" style={{'--gradient':'linear-gradient(90deg,#f97316,#ef4444)'}}>
            <div className="stat-value" style={{color:'#f97316'}}>{totalAlerts}</div>
            <div className="stat-label">Total Alerts Generated</div>
            <div className="stat-icon">🔔</div>
          </div>
          <div className="stat-card" style={{'--gradient':'linear-gradient(90deg,#10b981,#06b6d4)'}}>
            <div className="stat-value" style={{color:'#10b981'}}>{items.filter(i=>i.is_active).length}</div>
            <div className="stat-label">Active Monitors</div>
            <div className="stat-icon">✅</div>
          </div>
        </div>

        <div className="grid-2" style={{alignItems:'start'}}>
          {/* Add new */}
          <div className="card">
            <div className="card-header"><span className="card-title">➕ Add to Watchlist</span></div>
            <p style={{fontSize:13,color:'var(--text-secondary)',marginBottom:16}}>
              Monitor any keyword, domain, brand name, or email address for dark web mentions.
            </p>
            {error && <div className="alert-banner danger" style={{marginBottom:12}}>⚠ {error}</div>}
            {success && <div className="alert-banner success" style={{marginBottom:12}}>{success}</div>}
            <form onSubmit={addItem}>
              <div className="form-field">
                <label>Keyword / Domain / Brand Name</label>
                <input
                  placeholder="e.g. acmecorp.com, ACME Corporation, admin@acme.com"
                  value={form.keyword}
                  onChange={e=>setForm(f=>({...f, keyword:e.target.value}))}
                  required
                />
              </div>
              <div className="form-field">
                <label>Monitor Type</label>
                <select value={form.item_type} onChange={e=>setForm(f=>({...f, item_type:e.target.value}))}>
                  {TYPE_OPTS.map(t=><option key={t} value={t}>{t.charAt(0).toUpperCase()+t.slice(1)}</option>)}
                </select>
              </div>
              <button type="submit" className="btn btn-primary" style={{width:'100%',justifyContent:'center'}} disabled={adding}>
                <Plus size={16} /> {adding ? 'Adding...' : 'Add to Watchlist'}
              </button>
            </form>

            <div style={{marginTop:24,padding:'16px',background:'var(--bg-surface)',borderRadius:10,border:'1px solid var(--border)'}}>
              <div style={{fontSize:12,fontWeight:600,color:'var(--text-secondary)',marginBottom:10}}>HOW IT WORKS</div>
              <div style={{fontSize:12,color:'var(--text-muted)',lineHeight:1.7}}>
                • Add your brand/domain to the watchlist<br/>
                • ShadowTrace scans 50+ dark web sources 24/7<br/>
                • Get alerted when your keywords appear in:<br/>
                &nbsp;&nbsp;— Leaked credential databases<br/>
                &nbsp;&nbsp;— Fraud forums & paste sites<br/>
                &nbsp;&nbsp;— Telegram threat channels<br/>
                • Each alert includes context, severity, and source
              </div>
            </div>
          </div>

          {/* Watchlist table */}
          <div className="card">
            <div className="card-header">
              <span className="card-title">📋 Your Watchlist</span>
              <span style={{fontSize:12,color:'var(--text-muted)'}}>{items.length} items</span>
            </div>
            {loading ? <div className="skeleton" style={{height:200,borderRadius:8}} /> : items.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">👁</div>
                <p>No watchlist items yet. Add your brand above.</p>
              </div>
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Keyword</th>
                    <th>Type</th>
                    <th>Alerts</th>
                    <th>Added</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map(item=>(
                    <tr key={item.id}>
                      <td>
                        <div style={{display:'flex',alignItems:'center',gap:8}}>
                          <span style={{width:6,height:6,borderRadius:'50%',
                            background:item.is_active?'#22c55e':'#475569',
                            display:'inline-block',flexShrink:0}} />
                          <span style={{fontWeight:500,fontFamily:'var(--font-mono)',fontSize:12}}>{item.keyword}</span>
                        </div>
                      </td>
                      <td>
                        <span style={{fontSize:11,background:'rgba(6,182,212,0.08)',color:'var(--accent-cyan)',
                          padding:'2px 8px',borderRadius:4,fontWeight:600,textTransform:'uppercase'}}>
                          {item.item_type}
                        </span>
                      </td>
                      <td>
                        <span style={{fontSize:13,fontWeight:700,color:item.alert_count>5?'#ef4444':item.alert_count>0?'#f97316':'var(--text-muted)'}}>
                          {item.alert_count}
                        </span>
                      </td>
                      <td><span style={{fontSize:11,color:'var(--text-muted)'}}>{formatDate(item.created_at)}</span></td>
                      <td>
                        <button className="btn btn-danger btn-icon btn-sm" onClick={()=>deleteItem(item.id)}>
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
