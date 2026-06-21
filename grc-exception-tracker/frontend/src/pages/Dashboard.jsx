import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { api } from '../api'
import StatCards from '../components/StatCards'
import RiskHeatmap from '../components/RiskHeatmap'
import ExpiryTimeline from '../components/ExpiryTimeline'
import ExceptionTable from '../components/ExceptionTable'
import DetailPanel from '../components/DetailPanel'

function Dashboard() {
  const [stats, setStats] = useState({})
  const [statsLoading, setStatsLoading] = useState(true)
  const [criticalAlertCount, setCriticalAlertCount] = useState(0)
  const [trendData, setTrendData] = useState([])
  const [trendLoading, setTrendLoading] = useState(true)
  const [selectedExceptionId, setSelectedExceptionId] = useState(null)

  useEffect(() => {
    // 1. Fetch Stats
    api.getStats()
      .then(res => {
        setStats(res)
        setStatsLoading(false)
      })
      .catch(err => {
        console.error(err)
        setStatsLoading(false)
      })

    // 2. Fetch Alerts to check for Critical alerts
    api.getAlerts({ severity: 'Critical', dismissed: 'false' })
      .then(res => {
        setCriticalAlertCount(res.length)
      })
      .catch(err => console.error(err))

    // 3. Fetch Trend Data for Line Chart
    api.getTrend()
      .then(res => {
        setTrendData(res)
        setTrendLoading(false)
      })
      .catch(err => {
        console.error(err)
        setTrendLoading(false)
      })
  }, [])

  // Format month "YYYY-MM" to readable label
  const formatMonthLabel = (mStr) => {
    try {
      const [year, month] = mStr.split('-')
      const date = new Date(parseInt(year), parseInt(month) - 1, 1)
      return date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' })
    } catch {
      return mStr
    }
  }

  const formattedTrendData = trendData.map(item => ({
    ...item,
    formattedMonth: formatMonthLabel(item.month)
  }))

  return (
    <div className="flex flex-col gap-8">
      {/* Page Title Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-800 dark:text-slate-100 tracking-tight">
            Security Exception Portfolio
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Governance, Risk & Compliance analytics engine and waiver lifecycle management
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => api.exportCsv()}
            className="px-4 py-2 text-xs font-bold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg dark:bg-surface dark:text-slate-300 dark:border-border dark:hover:bg-slate-800 transition-all flex items-center gap-2"
          >
            <span>📥</span> Export CSV Audit
          </button>
          <Link
            to="/audit"
            className="px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-lg shadow-indigo-500/20 transition-all flex items-center gap-2"
          >
            <span>📜</span> Auditor Portal
          </Link>
        </div>
      </div>

      {/* Section 1: Stat cards row */}
      <StatCards stats={stats} loading={statsLoading} />

      {/* Section 2: Alert banner */}
      {criticalAlertCount > 0 && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 flex items-center justify-between shadow-sm animate-soft-pulse">
          <div className="flex items-center gap-3 text-red-700 dark:text-red-400 text-xs font-semibold">
            <span className="text-xl">⚠️</span>
            <span>
              {criticalAlertCount} critical policy exceptions require immediate compliance attention.
            </span>
          </div>
          <Link
            to="/alerts"
            className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded text-[10px] font-bold uppercase tracking-wider transition-all"
          >
            Review Escalations
          </Link>
        </div>
      )}

      {/* Section 3: Two-column charts layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column (60% width -> spanning 2 of 3 grid cols) */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          <RiskHeatmap />
          
          {/* Trend Chart (Bonus 2) */}
          <div className="bg-white dark:bg-surface border border-slate-200 dark:border-border rounded-xl p-6 shadow-sm h-[320px] flex flex-col justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <span>📈</span> Historical Waiver Trends
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Waiver requests and cumulative active backlog counts over time
              </p>
            </div>

            <div className="h-[200px] w-full mt-4">
              {trendLoading ? (
                <div className="h-full bg-slate-100 dark:bg-slate-900/60 rounded animate-pulse" />
              ) : formattedTrendData.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-slate-400">No trend data available</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={formattedTrendData} margin={{ top: 5, right: 10, left: -25, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" className="dark:stroke-border/40" vertical={false} />
                    <XAxis
                      dataKey="formattedMonth"
                      tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 500 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: '#94a3b8', fontSize: 10 }}
                      axisLine={false}
                      tickLine={false}
                      allowDecimals={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f1117',
                        border: '1px solid #2a2d3a',
                        borderRadius: '8px',
                        color: '#f8fafc',
                        fontSize: '11px'
                      }}
                    />
                    <Legend verticalAlign="top" height={36} iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '10px', color: '#94a3b8' }} />
                    <Line
                      name="New Waivers Issued"
                      type="monotone"
                      dataKey="new_requests"
                      stroke="#6366f1"
                      strokeWidth={3}
                      dot={{ r: 3 }}
                      activeDot={{ r: 5 }}
                    />
                    <Line
                      name="Active Backlog"
                      type="monotone"
                      dataKey="cumulative_active"
                      stroke="#a855f7"
                      strokeWidth={3}
                      dot={{ r: 3 }}
                      activeDot={{ r: 5 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>

        {/* Right Column (40% width -> spanning 1 of 3 grid cols) */}
        <div className="flex flex-col gap-6">
          <ExpiryTimeline />
          
          {/* Quick GRC Mapping Card */}
          <div className="bg-gradient-to-br from-slate-900 to-indigo-950 text-white rounded-xl p-6 border border-slate-800 shadow-lg flex flex-col justify-between h-[320px]">
            <div className="flex flex-col gap-2">
              <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest">Framework Alignment</span>
              <h3 className="text-base font-extrabold tracking-tight">Compliance Readiness Matrix</h3>
              <p className="text-xs text-indigo-200/70 leading-relaxed mt-2">
                This dashboard translates real-time security exceptions into mapped regulatory standards:
              </p>
              <ul className="text-[11px] text-indigo-100/90 flex flex-col gap-2 mt-3 list-disc list-inside">
                <li><strong className="text-indigo-400">NIST AC-2</strong>: Lifecycle management of system waivers</li>
                <li><strong className="text-indigo-400">GDPR Art. 25</strong>: Anomaly tracking prevents unauthorized access leaks</li>
                <li><strong className="text-indigo-400">CIS Control 1.1</strong>: Policy exceptions audit log preservation</li>
              </ul>
            </div>
            <div className="text-[10px] text-indigo-350 font-bold tracking-wide uppercase border-t border-indigo-900/50 pt-3">
              🛡️ NIST Standard Compliance verified
            </div>
          </div>
        </div>
      </div>

      {/* Section 4: Recent anomalies table */}
      <div className="flex flex-col gap-4">
        <div>
          <h2 className="text-lg font-extrabold text-slate-850 dark:text-slate-100 tracking-tight">
            Compliance & Anomaly Tracker
          </h2>
          <p className="text-xs text-slate-550 dark:text-slate-400">
            Real-time anomaly feed from machine learning outliers and rules engine deviations
          </p>
        </div>
        <ExceptionTable
          filters={{ anomaly_only: 'true' }}
          pageSize={10}
          onRowClick={(id) => setSelectedExceptionId(id)}
        />
      </div>

      {/* Drawer slide-over Detail Panel */}
      {selectedExceptionId && (
        <DetailPanel
          exceptionId={selectedExceptionId}
          onClose={() => setSelectedExceptionId(null)}
        />
      )}
    </div>
  )
}

export default Dashboard
