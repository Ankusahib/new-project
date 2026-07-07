import { useEffect, useState, useRef } from 'react'
import { api, WS_URL, formatDate } from '../api'

const CATS = ['all','credentials','malware','exploit','fraud','phishing']
const SEVS = ['all','critical','high','medium','low']

export default function Feed({ token }) {
  const [items, setItems]     = useState([])
  const [live, setLive]       = useState([])
  const [catFilter, setCat]   = useState('all')
  const [sevFilter, setSev]   = useState('all')
  const [page, setPage]       = useState(1)
  const [total, setTotal]     = useState(0)
  const [pages, setPages]     = useState(1)
  const [loading, setLoading] = useState(true)
  const [wsStatus, setWs]     = useState('connecting')
  const liveRef = useRef(null)

  useEffect(() => {
    setLoading(true)
    api.get(`/api/feed?page=${page}&category=${catFilter}&severity=${sevFilter}`, token)
      .then(d => { setItems(d.items); setTotal(d.total); setPages(d.pages) })
      .finally(() => setLoading(false))
  }, [token, catFilter, sevFilter, page])

  useEffect(() => {
    const ws = new WebSocket(WS_URL)
    ws.onopen = () => setWs('connected')
    ws.onclose = () => setWs('disconnected')
    ws.onerror = () => setWs('error')
    ws.onmessage = (e) => {
      const msg = JSON.parse(e.data)
      setLive(prev => [msg, ...prev].slice(0, 25))
    }
    return () => ws.close()
  }, [])

  const wsColor = { connected:'#22c55e', connecting:'#eab308', disconnected:'#ef4444', error:'#ef4444' }

  return (
    <div className="fade-in">
      <div className="page-header">
        <h1>🌑 Dark Web Intelligence Feed</h1>
        <p>Real-time threat intelligence from dark web forums, paste sites & Telegram channels</p>
      </div>
      <div className="page-body">
        <div className="grid-2" style={{gridTemplateColumns:'1fr 1fr', alignItems:'start'}}>

          <div>
            <div className="card">
              <div className="card-header">
                <span className="card-title">📂 Intelligence Archive</span>
                <span style={{fontSize:12,color:'var(--text-muted)'}}>{total.toLocaleString()} entries</span>
              </div>
              <div style={{marginBottom:12}}>
                <div style={{fontSize:11,color:'var(--text-muted)',marginBottom:6,fontWeight:600}}>CATEGORY</div>
                <div className="filter-bar">
                  {CATS.map(c=>(
                    <button key={c} className={`filter-chip${catFilter===c?' active':''}`} onClick={()=>{setCat(c);setPage(1)}}>
                      {c.toUpperCase()}
                    </button>
                  ))}
                </div>
                <div style={{fontSize:11,color:'var(--text-muted)',marginBottom:6,fontWeight:600}}>SEVERITY</div>
                <div className="filter-bar">
                  {SEVS.map(s=>(
                    <button key={s} className={`filter-chip${sevFilter===s?' active':''}`} onClick={()=>{setSev(s);setPage(1)}}>
                      {s.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              {loading ? [1,2,3,4,5].map(i=><div key={i} className="skeleton" style={{height:70,marginBottom:8,borderRadius:8}} />) : (
                items.map(f=>(
                  <div key={f.id} className="feed-item">
                    <div className={`feed-dot ${f.severity}`} />
                    <div className="feed-content">
                      <div className="feed-source">[{f.source}] · {f.country}</div>
                      <div className="feed-text">{f.content}</div>
                      <div className="feed-meta">
                        <span className={`badge ${f.severity}`}>{f.severity}</span>
                        <span className={`badge ${f.category}`}>{f.category}</span>
                        <span className="feed-time">{formatDate(f.timestamp)}</span>
                      </div>
                    </div>
                  </div>
                ))
              )}

              <div style={{display:'flex',gap:8,justifyContent:'center',marginTop:16}}>
                <button className="btn btn-outline btn-sm" disabled={page<=1} onClick={()=>setPage(p=>p-1)}>← Prev</button>
                <span style={{display:'flex',alignItems:'center',fontSize:13,color:'var(--text-secondary)'}}>
                  Page {page} of {pages}
                </span>
                <button className="btn btn-outline btn-sm" disabled={page>=pages} onClick={()=>setPage(p=>p+1)}>Next →</button>
              </div>
            </div>
          </div>

          <div>
            <div className="card">
              <div className="card-header">
                <span className="card-title">⚡ Live Threat Stream</span>
                <span style={{fontSize:11,fontWeight:600,color:wsColor[wsStatus]}}>● {wsStatus.toUpperCase()}</span>
              </div>
              <div style={{fontSize:12,color:'var(--text-muted)',marginBottom:12}}>
                Threats appear in real-time as detected across monitored channels.
              </div>
              <div ref={liveRef} style={{maxHeight:580,overflowY:'auto'}}>
                {live.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-icon">📡</div>
                    <p>Listening for live threats...</p>
                  </div>
                ) : live.map((f,i)=>(
                  <div key={`${f.id}-${i}`} className="feed-item fade-in">
                    <div className={`feed-dot ${f.severity}`} />
                    <div className="feed-content">
                      <div className="feed-source">[{f.source}] · {f.country}</div>
                      <div className="feed-text">{f.content}</div>
                      <div className="feed-meta">
                        <span className={`badge ${f.severity}`}>{f.severity}</span>
                        <span className={`badge ${f.category}`}>{f.category}</span>
                        {i===0 && <span style={{fontSize:10,color:'var(--critical)',fontWeight:700}}>🔴 JUST NOW</span>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
