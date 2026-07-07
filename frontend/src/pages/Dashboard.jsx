import { useState, useEffect } from 'react'
import { api, formatDate } from '../api'
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, ArcElement, BarElement, Filler } from 'chart.js'
import { Line, Doughnut, Bar } from 'react-chartjs-2'
import { ShieldAlert, Activity, Database, Lock, AlertTriangle } from 'lucide-react'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Title, Tooltip, Legend, Filler)

// Premium Chart Theme Defaults
ChartJS.defaults.color = '#94A3B8'
ChartJS.defaults.font.family = 'Inter, sans-serif'
ChartJS.defaults.plugins.tooltip.backgroundColor = 'rgba(15, 23, 42, 0.9)'
ChartJS.defaults.plugins.tooltip.titleColor = '#F1F5F9'
ChartJS.defaults.plugins.tooltip.padding = 12
ChartJS.defaults.plugins.tooltip.borderColor = '#1E293B'
ChartJS.defaults.plugins.tooltip.borderWidth = 1

export default function Dashboard({ token }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/api/dashboard', token)
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [token])

  if (loading) return <div className="fade-in" style={{padding: '40px', color:'var(--slate-400)'}}>Initializing Core Systems...</div>
  if (!data) return <div className="fade-in" style={{color:'var(--critical)'}}>Connection to intelligence nodes failed.</div>

  // Line Chart Data (Trend)
  const lineData = {
    labels: data.trend.map(t => t.date),
    datasets: [{
      label: 'Threats Detected',
      data: data.trend.map(t => t.count),
      borderColor: '#6366F1',
      backgroundColor: 'rgba(99, 102, 241, 0.1)',
      borderWidth: 2,
      tension: 0.4,
      fill: true,
      pointBackgroundColor: '#06B6D4',
      pointBorderColor: '#0E1629',
      pointRadius: 4,
      pointHoverRadius: 6
    }]
  }

  // Doughnut Data (Severity)
  const colors = {
    'critical': '#EF4444',
    'high': '#F59E0B',
    'medium': '#3B82F6',
    'low': '#10B981'
  }
  
  const sevLabels = data.by_severity.map(s => s.severity.toUpperCase())
  const sevData = data.by_severity.map(s => s.count)
  const sevColors = data.by_severity.map(s => colors[s.severity] || '#6366F1')

  const doughnutData = {
    labels: sevLabels,
    datasets: [{
      data: sevData,
      backgroundColor: sevColors,
      borderColor: '#0E1629',
      borderWidth: 4,
      hoverOffset: 4
    }]
  }

  // Bar Data (Category)
  const barData = {
    labels: data.by_category.map(c => c.category.toUpperCase()),
    datasets: [{
      label: 'Incidents by Category',
      data: data.by_category.map(c => c.count),
      backgroundColor: '#06B6D4',
      borderRadius: 4
    }]
  }

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false }
    },
    scales: {
      y: { grid: { color: 'rgba(30, 41, 59, 0.5)' }, border: { display: false } },
      x: { grid: { display: false }, border: { display: false } }
    }
  }

  return (
    <div className="fade-in">
      <div className="page-header flex-between" style={{marginBottom: '24px'}}>
        <div>
          <h1>Global Threat Dashboard</h1>
          <p className="page-subtitle" style={{marginBottom:0}}>Real-time unified cyber intelligence overview</p>
        </div>
        <div style={{textAlign: 'right'}}>
          <div style={{fontSize: '24px', fontWeight: 'bold', color: data.threat_score > 75 ? 'var(--critical)' : 'var(--primary)'}}>
            {data.threat_score} / 100
          </div>
          <div style={{fontSize: '11px', color: 'var(--slate-400)', textTransform: 'uppercase'}}>Overall Risk Score</div>
        </div>
      </div>

      <div className="stat-grid">
        <div className={`stat-box ${data.critical_count > 0 ? 'critical' : 'success'}`}>
          <AlertTriangle size={20} style={{position:'absolute', top: 20, right: 20, color: 'var(--slate-600)', opacity: 0.3}} />
          <div className="stat-val">{data.critical_count.toLocaleString()}</div>
          <div className="stat-label">Critical Alerts</div>
        </div>
        <div className="stat-box">
          <ShieldAlert size={20} style={{position:'absolute', top: 20, right: 20, color: 'var(--slate-600)', opacity: 0.3}} />
          <div className="stat-val">{data.total_threats.toLocaleString()}</div>
          <div className="stat-label">Monitored Threats</div>
        </div>
        <div className="stat-box">
          <Database size={20} style={{position:'absolute', top: 20, right: 20, color: 'var(--slate-600)', opacity: 0.3}} />
          <div className="stat-val">{data.breach_count.toLocaleString()}</div>
          <div className="stat-label">Breach Records</div>
        </div>
        <div className="stat-box">
          <Activity size={20} style={{position:'absolute', top: 20, right: 20, color: 'var(--slate-600)', opacity: 0.3}} />
          <div className="stat-val">{data.active_iocs.toLocaleString()}</div>
          <div className="stat-label">Tracked IOCs</div>
        </div>
      </div>

      <div className="grid-2" style={{marginBottom: '24px'}}>
        <div className="card" style={{marginBottom: 0}}>
          <div className="card-header">
            <span className="card-title">30-Day Threat Volume</span>
          </div>
          <div style={{height: '250px'}}>
            <Line data={lineData} options={chartOptions} />
          </div>
        </div>
        
        <div className="card" style={{marginBottom: 0}}>
          <div className="card-header">
            <span className="card-title">Severity Breakdown</span>
          </div>
          <div style={{height: '250px', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
            <Doughnut data={doughnutData} options={{...chartOptions, scales: {}}} />
            <div style={{position: 'absolute', display: 'flex', flexDirection: 'column', alignItems: 'center', pointerEvents: 'none'}}>
              <span style={{fontSize: '32px', fontWeight: 'bold', color: 'var(--slate-100)'}}>{data.total_threats}</span>
              <span style={{fontSize: '11px', color: 'var(--slate-400)'}}>TOTAL</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <span className="card-title">Category Distribution</span>
          </div>
          <div style={{height: '250px'}}>
            <Bar data={barData} options={chartOptions} />
          </div>
        </div>

        <div className="card" style={{padding: 0}}>
          <div className="card-header" style={{padding: '24px 24px 0'}}>
            <span className="card-title">Recent Intelligence</span>
          </div>
          <div style={{padding: '16px 0'}}>
            {data.recent_feeds.slice(0, 5).map(f => (
              <div key={f.id} className="feed-item" style={{borderLeft: `4px solid ${colors[f.severity] || '#6366F1'}`}}>
                <div className="feed-content">
                  <div className="flex-between" style={{marginBottom: '4px'}}>
                    <span className="feed-source">[{f.source}]</span>
                    <span className="feed-time" style={{fontSize: '11px', color: 'var(--slate-600)'}}>{formatDate(f.timestamp)}</span>
                  </div>
                  <div className="feed-text" style={{fontSize: '13px'}}>{f.content}</div>
                </div>
              </div>
            ))}
            {data.recent_feeds.length === 0 && (
              <div style={{padding: '24px', textAlign: 'center', color: 'var(--slate-400)', fontSize: '13px'}}>No recent intelligence found.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
