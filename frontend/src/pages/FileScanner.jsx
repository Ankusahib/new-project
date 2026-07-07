import { useState } from 'react'
import { api } from '../api'

export default function FileScanner({ token }) {
  const [file, setFile] = useState(null)
  const [scanning, setScanning] = useState(false)
  const [results, setResults] = useState(null)
  const [error, setError] = useState('')

  const handleScan = async (e) => {
    e.preventDefault()
    if (!file) return
    
    setScanning(true)
    setError('')
    setResults(null)
    
    const formData = new FormData()
    formData.append('file', file)
    
    try {
      const res = await fetch('http://localhost:8000/api/scan/file', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`
        },
        body: formData
      })
      
      if (!res.ok) throw new Error('File scan failed')
      const data = await res.json()
      setResults(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setScanning(false)
    }
  }

  return (
    <div className="fade-in">
      <div className="page-header">
        <h1>🔍 AI File Scanner</h1>
        <p className="page-subtitle">Upload a suspicious file to scan it against YARA rules and AI heuristics.</p>
      </div>

      <div className="card" style={{ marginBottom: '24px' }}>
        <form onSubmit={handleScan} style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
          <input
            type="file"
            onChange={(e) => setFile(e.target.files[0])}
            style={{ flex: 1, padding: '12px', background: 'var(--bg-surface)' }}
          />
          <button
            type="submit"
            disabled={scanning || !file}
            className="btn"
          >
            {scanning ? 'SCANNING...' : 'SCAN ARTIFACT'}
          </button>
        </form>
        {error && <p style={{ color: 'var(--critical)', marginTop: '16px' }}>{error}</p>}
      </div>

      {results && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px' }}>
          <div className="card">
            <div className="card-header">
              <span className="card-title">Analysis Results</span>
            </div>
            <div className="terminal">
              <div className="terminal-line"><span className="terminal-prompt">&gt;</span> Filename: {results.filename}</div>
              <div className="terminal-line"><span className="terminal-prompt">&gt;</span> MD5: {results.hashes.md5}</div>
              <div className="terminal-line"><span className="terminal-prompt">&gt;</span> SHA256: {results.hashes.sha256}</div>
              
              <div className="terminal-line" style={{ marginTop: '16px', color: 'var(--volt-green)' }}><span className="terminal-prompt">&gt;</span> YARA MATCH</div>
              {results.yara?.error ? (
                 <div className="terminal-line" style={{ color: 'var(--critical)' }}>{results.yara.error}</div>
              ) : (
                 <>
                   <div className="terminal-line">Status: {results.yara?.is_malicious ? <span style={{ color: 'var(--critical)', fontWeight: 'bold' }}>MALICIOUS</span> : <span style={{ color: 'var(--low)', fontWeight: 'bold' }}>CLEAN</span>}</div>
                   {results.yara?.matches?.length > 0 && (
                     <div className="terminal-line" style={{ color: 'var(--critical)' }}>
                       Matches: {results.yara.matches.join(', ')}
                     </div>
                   )}
                 </>
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <span className="card-title" style={{ color: 'var(--slate-400)' }}>External Intelligence</span>
            </div>
            {results.external?.error ? (
              <p style={{ color: 'var(--slate-400)' }}>Not available: {results.external.error}</p>
            ) : (
              <div className="terminal">
                <div className="terminal-line"><span className="terminal-prompt">&gt;</span> Source: {results.external?.source}</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px', marginTop: '16px' }}>
                  <div style={{ background: '#000', padding: '12px', textAlign: 'center', border: '1px solid var(--border)' }}>
                    <div style={{ fontSize: '24px', fontWeight: 'bold', color: 'var(--critical)' }}>{results.external?.malicious}</div>
                    <div style={{ fontSize: '12px', color: 'var(--slate-400)' }}>MALICIOUS</div>
                  </div>
                  <div style={{ background: '#000', padding: '12px', textAlign: 'center', border: '1px solid var(--border)' }}>
                    <div style={{ fontSize: '24px', fontWeight: 'bold', color: 'var(--high)' }}>{results.external?.suspicious}</div>
                    <div style={{ fontSize: '12px', color: 'var(--slate-400)' }}>SUSPICIOUS</div>
                  </div>
                  <div style={{ background: '#000', padding: '12px', textAlign: 'center', border: '1px solid var(--border)' }}>
                    <div style={{ fontSize: '24px', fontWeight: 'bold', color: 'var(--low)' }}>{results.external?.undetected}</div>
                    <div style={{ fontSize: '12px', color: 'var(--slate-400)' }}>UNDETECTED</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
