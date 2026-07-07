const API = 'http://localhost:8000'

export const api = {
  async request(method, path, body, token) {
    const res = await fetch(`${API}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Network error' }))
      throw new Error(err.detail || 'Request failed')
    }
    return res.json()
  },
  get: (path, token) => api.request('GET', path, null, token),
  post: (path, body, token) => api.request('POST', path, body, token),
  delete: (path, token) => api.request('DELETE', path, null, token),
}

export const WS_URL = 'ws://localhost:8000/ws/feed'

export const formatDate = (iso) => {
  const d = new Date(iso)
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}

export const getRepColor = (score) => {
  if (score >= 80) return '#ef4444'
  if (score >= 60) return '#f97316'
  if (score >= 40) return '#eab308'
  return '#22c55e'
}
