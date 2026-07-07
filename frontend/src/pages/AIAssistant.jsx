import { useState, useRef, useEffect } from 'react'
import { api } from '../api'

export default function AIAssistant({ token }) {
  const [messages, setMessages] = useState([
    { role: 'assistant', content: 'Hello! I am ShadowTrace AI. How can I help you analyze threats today?' }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const endRef = useRef(null)

  const scrollToBottom = () => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleSend = async (e) => {
    e.preventDefault()
    if (!input.trim()) return

    const userMsg = input.trim()
    setMessages(prev => [...prev, { role: 'user', content: userMsg }])
    setInput('')
    setLoading(true)

    try {
      const res = await api.post('/api/ai/chat', { message: userMsg }, token)
      setMessages(prev => [...prev, { role: 'assistant', content: res.response }])
    } catch (err) {
      setMessages(prev => [...prev, { role: 'assistant', content: `Error: ${err.message}` }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 80px)' }}>
      <div className="page-header" style={{ marginBottom: '16px' }}>
        <h1 style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ width: '12px', height: '12px', background: 'var(--volt-green)', display: 'inline-block', boxShadow: 'var(--volt-green-glow)' }}></span>
          ShadowTrace Advanced AI
        </h1>
        <p className="page-subtitle">Powered by Gemini & Heuristics</p>
      </div>

      <div className="card" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', padding: 0 }}>
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {messages.map((msg, i) => (
            <div key={i} style={{ display: 'flex', justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start' }}>
              <div style={{
                maxWidth: '80%',
                padding: '16px 20px',
                background: msg.role === 'user' ? 'var(--volt-green)' : 'var(--bg-surface)',
                color: msg.role === 'user' ? '#000' : 'var(--slate-100)',
                border: msg.role === 'user' ? 'none' : '1px solid var(--border)',
                fontWeight: msg.role === 'user' ? '600' : '400',
              }}>
                <p style={{ whiteSpace: 'pre-wrap', margin: 0, fontFamily: msg.role === 'user' ? 'var(--font-sans)' : 'var(--font-mono)', fontSize: '14px', lineHeight: '1.6' }}>
                  {msg.content}
                </p>
              </div>
            </div>
          ))}
          {loading && (
            <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
              <div style={{
                padding: '16px 20px',
                background: 'var(--bg-surface)',
                color: 'var(--volt-green)',
                border: '1px solid var(--border)',
                fontFamily: 'var(--font-mono)',
                fontSize: '14px'
              }}>
                <span className="terminal-prompt">&gt;</span> Processing Request...
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        <div style={{ padding: '16px', background: 'var(--bg-surface)', borderTop: '1px solid var(--border)' }}>
          <form onSubmit={handleSend} style={{ display: 'flex', gap: '16px' }}>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask the AI about threats, IOCs, or reports..."
              disabled={loading}
              style={{ flex: 1, fontSize: '16px' }}
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="btn"
            >
              TRANSMIT
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
