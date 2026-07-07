import { Outlet, NavLink, useLocation } from 'react-router-dom'
import {
  LayoutDashboard, Radio, ShieldAlert, Search,
  Eye, FileText, LogOut, Activity, FileSearch, Bot
} from 'lucide-react'

const NAV = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/feed', icon: Radio, label: 'Dark Web Feed', badge: 'LIVE' },
  { to: '/breaches', icon: ShieldAlert, label: 'Breach Monitor' },
  { to: '/iocs', icon: Search, label: 'IOC Hunter' },
  { to: '/brands', icon: Eye, label: 'Brand Monitor' },
  { to: '/reports', icon: FileText, label: 'Reports' },
  { to: '/scanner', icon: FileSearch, label: 'AI File Scanner', badge: 'AI' },
  { to: '/ai-chat', icon: Bot, label: 'AI Assistant', badge: 'NEW' },
]

export default function Layout({ user, onLogout }) {
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <div className="logo-mark">
            <div className="logo-icon">🕵️</div>
            <div className="logo-text">Shadow<span>Trace</span></div>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section-label">Intelligence</div>
          {NAV.map(({ to, icon: Icon, label, badge }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
            >
              <Icon className="nav-icon" size={16} />
              {label}
              {badge && <span className="nav-badge">{badge}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div style={{display: 'flex', alignItems: 'center', justifyItems: 'space-between', padding: '16px 24px', borderTop: '1px solid var(--border)'}}>
            <NavLink to="/profile" style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '12px', textDecoration: 'none', color: 'inherit' }}>
              <div className="user-avatar" style={{width:'36px', height:'36px', borderRadius:'50%', background:'rgba(99, 102, 241, 0.2)', border: '1px solid var(--primary)', display:'flex', alignItems:'center', justifyContent:'center', color:'var(--primary)', fontWeight:'bold'}}>
                {(user?.username || 'A')[0].toUpperCase()}
              </div>
              <div>
                <div className="user-name" style={{fontSize:'13px', fontWeight:'600', color:'var(--slate-100)'}}>{user?.username || 'Analyst'}</div>
                <div className="user-role" style={{fontSize:'11px', color:'var(--slate-400)', textTransform:'uppercase'}}>{user?.role || 'analyst'}</div>
              </div>
            </NavLink>
            <button className="logout-btn" onClick={onLogout} title="Logout" style={{background:'transparent', border:'none', color:'var(--slate-400)', cursor:'pointer'}}>
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <Outlet />
      </main>
    </div>
  )
}
