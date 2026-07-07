import { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import Feed from './pages/Feed'
import BreachMonitor from './pages/BreachMonitor'
import IOCHunter from './pages/IOCHunter'
import BrandMonitor from './pages/BrandMonitor'
import Reports from './pages/Reports'
import FileScanner from './pages/FileScanner'
import AIAssistant from './pages/AIAssistant'
import Profile from './pages/Profile'
import './index.css'

function App() {
  const [auth, setAuth] = useState(() => {
    const token = localStorage.getItem('st_token')
    const user = localStorage.getItem('st_user')
    return token ? { token, user: JSON.parse(user) } : null
  })

  const login = (token, user) => {
    localStorage.setItem('st_token', token)
    localStorage.setItem('st_user', JSON.stringify(user))
    setAuth({ token, user })
  }

  const logout = () => {
    localStorage.removeItem('st_token')
    localStorage.removeItem('st_user')
    setAuth(null)
  }

  if (!auth) {
    return (
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login onLogin={login} />} />
          <Route path="/register" element={<Register onLogin={login} />} />
          <Route path="*" element={<Navigate to="/login" />} />
        </Routes>
      </BrowserRouter>
    )
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout user={auth.user} onLogout={logout} />}>
          <Route index element={<Navigate to="/dashboard" />} />
          <Route path="dashboard" element={<Dashboard token={auth.token} />} />
          <Route path="feed" element={<Feed token={auth.token} />} />
          <Route path="breaches" element={<BreachMonitor token={auth.token} />} />
          <Route path="iocs" element={<IOCHunter token={auth.token} />} />
          <Route path="brands" element={<BrandMonitor token={auth.token} />} />
          <Route path="reports" element={<Reports token={auth.token} />} />
          <Route path="scanner" element={<FileScanner token={auth.token} />} />
          <Route path="ai-chat" element={<AIAssistant token={auth.token} />} />
          <Route path="profile" element={<Profile token={auth.token} username={auth.user.username} />} />
          <Route path="*" element={<Navigate to="/dashboard" />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
