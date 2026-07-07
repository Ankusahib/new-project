import { useEffect, useState } from 'react'
import { api, formatDate } from '../api'

export default function BreachMonitor({ token }) {
  const [breaches, setBreaches] = useState([])
  const [query, setQuery]       = useState('')
  const [result, setResult]     = useState(null)
  const [loading, setLoading]   = useState(true)
  const [checking, setChecking] = useState(false)

  useEffect(() => {
    api.get('/api/breaches', token).then(setBreaches).finally(()=>setLoading(false))
  }, [token])

  const checkBreach = async (e) => {
    e.preventDefault()
    if (!query.trim()) return
    setChecking(true); setResult(null)
    try {
      const res = await api.post('/api/breaches/check', { query }, token)
      setResult(res)
    } catch(err) { console.error(err) }
    finally { setChecking(false) }
  }

  const totalRecords = breaches.reduce((s,b)=>s+b.records_exposed,0)

  return (
    <div className="fade-in">
      <div className="page-header">
        <h1>🔓 Breach Monitor</h1>
        <p>Search for leaked credentials, data breaches, and compromised entities</p>
      </div>
      <div className="page-body">

        {/* Search */}
        <div className="card" style={{marginBottom:24}}>
          <div className="card-header">
            <span className="card-title">🔍 Breach Intelligence Search</span>
          </div>
          <p style={{fontSize:13,color:'var(--text-secondary)',marginBottom:16}}>
            Search by email, domain, company name, or IP address to check for data exposure.
          </p>
          <form onSubmit={checkBreach} className="search-bar">
            <input
              value={query}
              onChange={e=>setQuery(e.target.value)}
              placeholder="e.g. john@company.com, acmecorp.com, 192.168.1.1..."
            />
            <button type="submit" className="btn btn-primary" disabled={checking}>
              {checking ? '🔄 Scanning...' : '🔍 Scan for Breaches'}
            </button>
          </form>

          {result && (
            <div style={{marginTop:20}}>
              <div className="alert-banner" style={{
                background: result.risk_score>60?'rgba(239,68,68,0.1)':'rgba(16,185,129,0.1)',
                border:`1px solid ${result.risk_score>60?'rgba(239,68,68,0.2)':'rgba(16,185,129,0.2)'}`,
                color: result.risk_score>60?'#fca5a5':'#6ee7b7'
              }}>
                {result.risk_score>60?'⚠':'✅'}
                <span>
                  Risk Score: <strong>{result.risk_score}/100</strong> — 
                  Found {result.breach_hits.length} breach(es) + {result.ioc_hits.length} IOC hit(s) for "{result.query}"
                </span>
              </div>

              {result.breach_hits.length > 0 && (
                <div style={{marginTop:12}}>
                  <div style={{fontSize:13,fontWeight:600,marginBottom:8,color:'var(--text-secondary)'}}>Breach Records Found:</div>
                  {result.breach_hits.map((b,i)=>(
                    <div key={i} style={{background:'var(--bg-surface)',borderRadius:8,padding:'12px 14px',marginBottom:8,border:'1px solid var(--border)'}}>
                      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                        <span style={{fontWeight:600}}>{b.entity}</span>
                        <span className={`badge ${b.severity}`}>{b.severity}</span>
                      </div>
                      <div style={{fontSize:12,color:'var(--text-muted)',marginTop:4}}>
                        {b.records.toLocaleString()} records exposed · {b.types.join(', ')} · {formatDate(b.date)}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {result.ioc_hits.length > 0 && (
                <div style={{marginTop:12}}>
                  <div style={{fontSize:13,fontWeight:600,marginBottom:8,color:'var(--text-secondary)'}}>IOC Matches:</div>
                  {result.ioc_hits.map((ioc,i)=>(
                    <div key={i} style={{background:'var(--bg-surface)',borderRadius:8,padding:'10px 14px',marginBottom:6,border:'1px solid var(--border)'}}>
                      <span className="ioc-value">{ioc.value}</span>
                      <span style={{fontSize:11,color:'var(--text-muted)',marginLeft:10}}>
                        Score: <strong style={{color:'#ef4444'}}>{ioc.score}</strong> · {ioc.tags.join(', ')}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {result.breach_hits.length===0 && result.ioc_hits.length===0 && (
                <div className="alert-banner success" style={{marginTop:8}}>
                  ✅ No direct breach records found. Low risk score ({result.risk_score}/100).
                </div>
              )}
            </div>
          )}
        </div>

        {/* Stats */}
        <div className="grid-3" style={{marginBottom:24}}>
          <div className="stat-card" style={{'--gradient':'linear-gradient(90deg,#ef4444,#f97316)'}}>
            <div className="stat-value" style={{color:'#ef4444'}}>{breaches.length}</div>
            <div className="stat-label">Tracked Breach Events</div>
            <div className="stat-icon">💀</div>
          </div>
          <div className="stat-card" style={{'--gradient':'linear-gradient(90deg,#8b5cf6,#ec4899)'}}>
            <div className="stat-value" style={{color:'#8b5cf6',fontSize:24}}>
              {(totalRecords/1000000).toFixed(1)}M
            </div>
            <div className="stat-label">Records Exposed</div>
            <div className="stat-icon">📋</div>
          </div>
          <div className="stat-card" style={{'--gradient':'linear-gradient(90deg,#f97316,#eab308)'}}>
            <div className="stat-value" style={{color:'#f97316'}}>
              {breaches.filter(b=>b.severity==='critical').length}
            </div>
            <div className="stat-label">Critical Severity Breaches</div>
            <div className="stat-icon">🔥</div>
          </div>
        </div>

        {/* Table */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">📊 Recent Breach Intelligence</span>
            <span style={{fontSize:12,color:'var(--text-muted)'}}>{breaches.length} events tracked</span>
          </div>
          {loading ? <div className="skeleton" style={{height:200,borderRadius:8}} /> : (
            <div style={{overflowX:'auto'}}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Entity</th>
                    <th>Breach Type</th>
                    <th>Records Exposed</th>
                    <th>Data Types</th>
                    <th>Severity</th>
                    <th>Detected</th>
                  </tr>
                </thead>
                <tbody>
                  {breaches.map(b=>(
                    <tr key={b.id}>
                      <td><span style={{fontWeight:600}}>{b.entity}</span></td>
                      <td><span style={{fontSize:12,color:'var(--text-secondary)'}}>{b.breach_type}</span></td>
                      <td>
                        <span style={{fontFamily:'var(--font-mono)',fontSize:12,color:'#f97316'}}>
                          {b.records_exposed.toLocaleString()}
                        </span>
                      </td>
                      <td>
                        <div style={{display:'flex',gap:4,flexWrap:'wrap'}}>
                          {b.data_types.slice(0,2).map((t,i)=>(
                            <span key={i} style={{fontSize:10,background:'rgba(99,179,237,0.08)',color:'var(--text-secondary)',padding:'2px 6px',borderRadius:4}}>
                              {t}
                            </span>
                          ))}
                          {b.data_types.length>2 && <span style={{fontSize:10,color:'var(--text-muted)'}}>+{b.data_types.length-2}</span>}
                        </div>
                      </td>
                      <td><span className={`badge ${b.severity}`}>{b.severity}</span></td>
                      <td><span style={{fontSize:12,color:'var(--text-muted)'}}>{formatDate(b.detected_at)}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
