import { useEffect, useState } from 'react'
import { api, formatDate } from '../api'
import { Search, ShieldAlert, Code, Globe, Hash, Zap } from 'lucide-react'

export default function IOCHunter({ token }) {
  const [iocs, setIocs] = useState([])
  const [query, setQuery] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(true)
  const [searching, setSearch] = useState(false)

  useEffect(() => {
    api.get('/api/iocs', token).then(setIocs).finally(() => setLoading(false))
  }, [token])

  const searchIOC = async (e) => {
    e.preventDefault()
    if (!query.trim()) return
    setSearch(true)
    setResult(null)
    try {
      const res = await api.post('/api/iocs/search', { query }, token)
      setResult(res)
    } catch (err) { console.error(err) }
    finally { setSearch(false) }
  }

  const getRepColor = (score) => {
    if (score > 75) return 'var(--critical)'
    if (score > 40) return 'var(--high)'
    if (score > 0) return 'var(--medium)'
    return 'var(--low)'
  }

  return (
    <div className="fade-in">
      <div className="page-header flex-between" style={{marginBottom: '32px'}}>
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{width:'32px', height:'32px', background:'var(--primary)', borderRadius:'8px', display:'flex', alignItems:'center', justifyContent:'center'}}>
              <Zap size={18} color="#fff" />
            </div>
            IOC Hunter
          </h1>
          <p className="page-subtitle" style={{marginBottom:0}}>Hunt.io Engine: Deep search indicators of compromise across global nodes.</p>
        </div>
      </div>

      <div className="card" style={{ padding: '32px', background: 'radial-gradient(circle at top right, rgba(99, 102, 241, 0.05), var(--bg-card) 60%)' }}>
        <form onSubmit={searchIOC} style={{display:'flex', gap:'16px', maxWidth:'800px', margin:'0 auto'}}>
          <div style={{flex:1, position:'relative'}}>
            <Search size={20} style={{position:'absolute', left:'16px', top:'50%', transform:'translateY(-50%)', color:'var(--slate-400)'}} />
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Paste raw text to extract IOCs and hunt in your environment..."
              style={{width:'100%', padding:'16px 16px 16px 48px', fontSize:'15px', background:'var(--bg-surface)', border:'1px solid var(--border)', borderRadius:'8px'}}
            />
          </div>
          <button type="submit" className="btn" disabled={searching} style={{padding: '0 32px', fontSize: '15px'}}>
            {searching ? 'HUNTING...' : 'EXTRACT FROM TEXT'}
          </button>
        </form>
      </div>

      {result && (
        <div className="grid-2 fade-in" style={{marginBottom: '32px', gridTemplateColumns: '1fr 1.5fr'}}>
          <div className="card" style={{marginBottom: 0}}>
            <div className="card-header">
              <span className="card-title">Analysis Summary</span>
            </div>
            <div style={{display: 'flex', flexDirection: 'column', gap: '24px'}}>
              <div>
                <div style={{fontSize:'12px', color:'var(--slate-400)', marginBottom:'8px'}}>REPUTATION SCORE</div>
                <div style={{fontSize:'48px', fontWeight:'800', color: getRepColor(result.reputation_score), lineHeight:1}}>
                  {result.reputation_score}
                  <span style={{fontSize:'16px', color:'var(--slate-600)'}}>/100</span>
                </div>
              </div>

              <div className="grid-2" style={{gap: '12px'}}>
                <div style={{padding:'12px', background:'var(--bg-surface)', borderRadius:'6px', border:'1px solid var(--border)'}}>
                  <div style={{fontSize:'11px', color:'var(--slate-400)', marginBottom:'4px'}}>TYPE</div>
                  <div style={{fontWeight:'600', textTransform:'uppercase'}}>{result.ioc_type}</div>
                </div>
                <div style={{padding:'12px', background:'var(--bg-surface)', borderRadius:'6px', border:'1px solid var(--border)'}}>
                  <div style={{fontSize:'11px', color:'var(--slate-400)', marginBottom:'4px'}}>STATUS</div>
                  <div style={{fontWeight:'600', color: result.found ? 'var(--critical)' : 'var(--low)'}}>
                    {result.found ? 'KNOWN THREAT' : 'NOT FOUND'}
                  </div>
                </div>
              </div>
              
              {result.threat_tags && result.threat_tags.length > 0 && (
                <div>
                  <div style={{fontSize:'12px', color:'var(--slate-400)', marginBottom:'8px'}}>THREAT TAGS</div>
                  <div style={{display:'flex', gap:'8px', flexWrap:'wrap'}}>
                    {result.threat_tags.map(t => (
                      <span key={t} className="badge badge-critical">{t}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="card" style={{marginBottom: 0, padding: 0, display: 'flex', flexDirection: 'column'}}>
            <div className="card-header" style={{padding: '24px 24px 0'}}>
              <span className="card-title" style={{display:'flex', alignItems:'center', gap:'8px'}}><Code size={16}/> Extracted IOCs (JSON Viewer)</span>
            </div>
            <div style={{flex: 1, padding: '24px', overflowY:'auto'}}>
              <pre style={{
                margin: 0, padding: '20px', background: '#0a0f1c', borderRadius: '8px', 
                color: '#A5B4FC', fontFamily: 'var(--font-mono)', fontSize: '13px', border: '1px solid #1E293B',
                whiteSpace: 'pre-wrap'
              }}>
                {JSON.stringify({
                  query: result.value,
                  extracted_iocs: result.extracted || {},
                  enrichment_data: result.whois || {},
                  intel_flags: result.threat_tags || []
                }, null, 2)}
              </pre>
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <span className="card-title">Monitored Indicators Database</span>
        </div>
        {loading ? <div style={{padding:'40px', textAlign:'center', color:'var(--slate-400)'}}>Loading DB...</div> : (
          <div style={{overflowX: 'auto'}}>
            <table style={{width: '100%', borderCollapse: 'collapse'}}>
              <thead>
                <tr style={{borderBottom: '1px solid var(--border)'}}>
                  <th style={{textAlign: 'left', padding: '12px 16px', fontSize: '12px', color: 'var(--slate-400)'}}>INDICATOR</th>
                  <th style={{textAlign: 'left', padding: '12px 16px', fontSize: '12px', color: 'var(--slate-400)'}}>TYPE</th>
                  <th style={{textAlign: 'left', padding: '12px 16px', fontSize: '12px', color: 'var(--slate-400)'}}>SCORE</th>
                  <th style={{textAlign: 'left', padding: '12px 16px', fontSize: '12px', color: 'var(--slate-400)'}}>TAGS</th>
                </tr>
              </thead>
              <tbody>
                {iocs.map(ioc => (
                  <tr key={ioc.id} style={{borderBottom: '1px solid var(--border)'}}>
                    <td style={{padding: '16px', fontFamily: 'var(--font-mono)', fontSize: '13px', color: 'var(--slate-100)'}}>{ioc.value}</td>
                    <td style={{padding: '16px'}}><span className="badge badge-primary">{ioc.ioc_type}</span></td>
                    <td style={{padding: '16px', fontWeight: 'bold', color: getRepColor(ioc.reputation_score)}}>{ioc.reputation_score}</td>
                    <td style={{padding: '16px'}}>
                      <div style={{display:'flex', gap:'4px', flexWrap:'wrap'}}>
                        {(ioc.threat_tags ? JSON.parse(ioc.threat_tags) : []).slice(0, 2).map((t, i) => (
                          <span key={i} className="badge badge-critical" style={{fontSize: '9px'}}>{t}</span>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
