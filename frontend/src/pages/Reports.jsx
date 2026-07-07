import { useEffect, useState } from 'react'
import { api, formatDate } from '../api'
import { FileText, Download, Share2 } from 'lucide-react'

export default function Reports({ token }) {
  const [reports, setReports]   = useState([])
  const [entity, setEntity]     = useState('')
  const [current, setCurrent]   = useState(null)
  const [loading, setLoading]   = useState(true)
  const [generating, setGen]    = useState(false)
  const [tab, setTab]           = useState('executive')

  const load = () => api.get('/api/reports', token).then(setReports).finally(()=>setLoading(false))
  useEffect(()=>{ load() }, [token])

  const generateReport = async (e) => {
    e.preventDefault()
    if (!entity.trim()) return
    setGen(true); setCurrent(null)
    try {
      const res = await api.post('/api/reports/generate', { entity }, token)
      setCurrent(res); load()
    } catch(err) { console.error(err) }
    finally { setGen(false) }
  }

  const getRiskClass = (score) => {
    if (score>=80) return 'critical-score'
    if (score>=60) return 'high-score'
    return 'medium-score'
  }

  const downloadJSON = () => {
    if (!current) return
    const blob = new Blob([JSON.stringify(current, null, 2)], {type:'application/json'})
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a'); a.href = url
    a.download = `shadowtrace_report_${current.entity.replace(/\s+/g,'_')}.json`
    a.click(); URL.revokeObjectURL(url)
  }

  const shareReport = () => {
    if (!current) return
    const textToShare = `ShadowTrace Intelligence Report: ${current.entity}\nRisk Score: ${current.risk_score}/100\n\nExecutive Summary:\n${current.executive_summary}`
    if (navigator.share) {
      navigator.share({ title: `Report: ${current.entity}`, text: textToShare }).catch(console.error)
    } else {
      navigator.clipboard.writeText(textToShare)
      alert('Report summary copied to clipboard for sharing!')
    }
  }

  return (
    <div className="fade-in">
      <div className="page-header">
        <h1>📊 Threat Dossier Generator</h1>
        <p>Generate AI-powered threat intelligence reports for any entity, domain, or organization</p>
      </div>
      <div className="page-body">

        <div className="grid-2" style={{alignItems:'start'}}>
          {/* Generator */}
          <div>
            <div className="card" style={{marginBottom:20}}>
              <div className="card-header"><span className="card-title">🔎 Generate Report</span></div>
              <p style={{fontSize:13,color:'var(--text-secondary)',marginBottom:16}}>
                Enter a company, domain, or entity name to generate a comprehensive threat dossier.
              </p>
              <form onSubmit={generateReport}>
                <div className="form-field">
                  <label>Target Entity</label>
                  <input
                    value={entity}
                    onChange={e=>setEntity(e.target.value)}
                    placeholder="e.g. ACME Corporation, acmecorp.com, Cloudflare..."
                    required
                  />
                </div>
                <button type="submit" className="btn btn-primary" style={{width:'100%',justifyContent:'center'}} disabled={generating}>
                  {generating ? '🔄 Generating Intelligence...' : '📋 Generate Threat Dossier'}
                </button>
              </form>
            </div>

            {/* Past Reports */}
            <div className="card">
              <div className="card-header">
                <span className="card-title">📁 Generated Reports</span>
                <span style={{fontSize:12,color:'var(--text-muted)'}}>{reports.length} reports</span>
              </div>
              {loading ? <div className="skeleton" style={{height:100,borderRadius:8}} /> :
              reports.length===0 ? (
                <div className="empty-state" style={{padding:'30px 0'}}>
                  <div className="empty-icon">📄</div>
                  <p>No reports yet. Generate your first dossier.</p>
                </div>
              ) : (
                reports.map(r=>(
                  <div key={r.id} style={{display:'flex',alignItems:'center',gap:12,padding:'12px 0',
                    borderBottom:'1px solid rgba(99,179,237,0.05)'}}>
                    <div style={{width:36,height:36,borderRadius:8,background:'rgba(59,130,246,0.1)',
                      display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>
                      <FileText size={16} color="#3b82f6" />
                    </div>
                    <div style={{flex:1,minWidth:0}}>
                      <div style={{fontSize:13,fontWeight:600,marginBottom:2}}>{r.entity}</div>
                      <div style={{fontSize:11,color:'var(--text-muted)'}}>{r.report_type} · {formatDate(r.created_at)}</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Report Viewer */}
          <div>
            {!current ? (
              <div className="card" style={{textAlign:'center',padding:'60px 20px'}}>
                <div style={{fontSize:48,marginBottom:16}}>📋</div>
                <div style={{fontSize:16,fontWeight:600,marginBottom:8}}>No Report Generated</div>
                <div style={{fontSize:13,color:'var(--text-secondary)'}}>
                  Generate a threat dossier to view it here.
                </div>
              </div>
            ) : (
              <div className="report-card">
                <div className="report-header">
                  <div>
                    <div className="report-title">Threat Dossier: {current.entity}</div>
                    <div className="report-meta">
                      Generated {formatDate(current.generated_at)} · ShadowTrace Intelligence Engine
                    </div>
                  </div>
                  <div style={{textAlign:'right'}}>
                    <div style={{fontSize:10,color:'var(--text-muted)',marginBottom:2}}>RISK SCORE</div>
                    <div className={`risk-score-display ${getRiskClass(current.risk_score)}`}>
                      {current.risk_score}<span style={{fontSize:16}}>/100</span>
                    </div>
                  </div>
                </div>

                <div style={{display:'flex',gap:8,marginBottom:16}}>
                  <button className="btn btn-outline btn-sm" onClick={downloadJSON}>
                    <Download size={13} /> Export JSON
                  </button>
                  <button className="btn btn-outline btn-sm" onClick={shareReport}>
                    <Share2 size={13} /> Share Report
                  </button>
                </div>

                <div className="tabs">
                  {['executive','technical','recommendations'].map(t=>(
                    <button key={t} className={`tab-btn${tab===t?' active':''}`} onClick={()=>setTab(t)}>
                      {t.charAt(0).toUpperCase()+t.slice(1)}
                    </button>
                  ))}
                </div>

                {tab==='executive' && (
                  <div>
                    <div style={{fontSize:13,color:'var(--text-secondary)',lineHeight:1.7,marginBottom:16,
                      background:'var(--bg-surface)',borderRadius:8,padding:14}}>
                      {current.executive_summary}
                    </div>
                    <div style={{fontSize:12,fontWeight:600,color:'var(--text-muted)',marginBottom:8}}>THREAT NARRATIVE</div>
                    <div style={{fontSize:13,color:'var(--text-secondary)',lineHeight:1.7,
                      background:'rgba(239,68,68,0.05)',borderRadius:8,padding:14,
                      border:'1px solid rgba(239,68,68,0.1)'}}>
                      {current.threat_narrative}
                    </div>
                  </div>
                )}

                {tab==='technical' && (
                  <div>
                    {current.breach_summary?.length>0 && (
                      <div style={{marginBottom:16}}>
                        <div style={{fontSize:12,fontWeight:600,color:'var(--text-muted)',marginBottom:8}}>BREACH RECORDS</div>
                        {current.breach_summary.map((b,i)=>(
                          <div key={i} style={{background:'var(--bg-surface)',borderRadius:8,padding:'10px 14px',
                            marginBottom:8,display:'flex',justifyContent:'space-between',alignItems:'center',
                            border:'1px solid var(--border)'}}>
                            <span style={{fontSize:13}}>{b.entity}</span>
                            <div style={{display:'flex',gap:8,alignItems:'center'}}>
                              <span style={{fontSize:12,color:'#f97316',fontFamily:'var(--font-mono)'}}>
                                {b.records?.toLocaleString()} records
                              </span>
                              <span className={`badge ${b.severity}`}>{b.severity}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    <div style={{fontSize:12,fontWeight:600,color:'var(--text-muted)',marginBottom:8}}>IOC SUMMARY</div>
                    {current.ioc_summary?.map((ioc,i)=>(
                      <div key={i} style={{background:'var(--bg-surface)',borderRadius:8,padding:'8px 14px',
                        marginBottom:6,display:'flex',justifyContent:'space-between',border:'1px solid var(--border)'}}>
                        <span className="ioc-value">{ioc.value}</span>
                        <span style={{fontSize:12,color:'#ef4444',fontWeight:700}}>Score: {ioc.score}</span>
                      </div>
                    ))}
                  </div>
                )}

                {tab==='recommendations' && (
                  <div>
                    <div style={{fontSize:12,fontWeight:600,color:'var(--text-muted)',marginBottom:12}}>
                      RECOMMENDED ACTIONS
                    </div>
                    {current.recommendations?.map((rec,i)=>(
                      <div key={i} style={{display:'flex',gap:12,padding:'10px 0',
                        borderBottom:'1px solid rgba(99,179,237,0.06)'}}>
                        <div style={{width:24,height:24,borderRadius:6,background:'rgba(59,130,246,0.15)',
                          display:'flex',alignItems:'center',justifyContent:'center',
                          fontSize:11,fontWeight:700,color:'#3b82f6',flexShrink:0}}>
                          {i+1}
                        </div>
                        <div style={{fontSize:13,color:'var(--text-secondary)',paddingTop:3}}>{rec}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
