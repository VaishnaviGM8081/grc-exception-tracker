import React, { useState, useEffect } from 'react'
import { api } from '../api'
import DetailPanel from '../components/DetailPanel'

function AuditReport() {
  const [summary, setSummary] = useState(null)
  const [stats, setStats] = useState(null)
  const [activeWaivers, setActiveWaivers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selectedExceptionId, setSelectedExceptionId] = useState(null)

  useEffect(() => {
    setLoading(true)
    Promise.all([
      api.getAuditSummary(),
      api.getStats(),
      api.getExceptions({ status: 'Active', per_page: 150 })
    ])
      .then(([summaryRes, statsRes, waiversRes]) => {
        setSummary(summaryRes)
        setStats(statsRes)
        setActiveWaivers(waiversRes.data || [])
        setLoading(false)
      })
      .catch(err => {
        setError(err.message)
        setLoading(false)
      })
  }, [])

  if (loading) {
    return (
      <div className="flex flex-col gap-6 animate-pulse">
        <div className="h-8 bg-slate-200 dark:bg-slate-800 rounded w-1/4" />
        <div className="h-40 bg-slate-100 dark:bg-slate-900 rounded" />
        <div className="h-80 bg-slate-100 dark:bg-slate-900 rounded" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-white dark:bg-surface border border-slate-200 dark:border-border rounded-xl p-8 text-center text-red-500">
        ⚠️ Failed to load audit parameters: {error}
      </div>
    )
  }

  // Filter lists
  const criticalActive = activeWaivers.filter(w => w.risk_level === 'Critical')
  
  // Expired active exceptions (status Active and expiry_date < today 2026-06-21)
  const today = new Date("2026-06-21")
  const expiredActive = activeWaivers.filter(w => {
    if (!w.expiry_date) return false
    const expDate = new Date(w.expiry_date)
    return expDate < today
  })

  return (
    <div className="flex flex-col gap-8 max-w-4xl mx-auto bg-white dark:bg-surface border border-slate-200 dark:border-border rounded-2xl p-8 shadow-sm transition-all text-slate-800 dark:text-slate-250">
      
      {/* Formal Audit Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 border-b border-slate-200 dark:border-border/60 pb-6">
        <div>
          <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest block font-mono">
            Compliance Evidence Dossier
          </span>
          <h1 className="text-2xl font-black tracking-tight text-slate-800 dark:text-slate-100 mt-1">
            GRC Exception Audit Report
          </h1>
          <div className="text-xs text-slate-500 mt-1">
            Report Created: <strong className="font-semibold">{new Date(summary.generated_at).toLocaleString()}</strong>
          </div>
        </div>

        {/* Exporters Button Row */}
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => api.exportCsv()}
            className="px-3.5 py-2 text-xs font-bold bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-lg dark:bg-bg-dark/40 dark:text-slate-350 dark:border-border dark:hover:bg-slate-950/20 transition-all flex items-center gap-1.5"
          >
            📊 CSV Report
          </button>
          <button
            onClick={() => api.exportPdf()}
            className="px-3.5 py-2 text-xs font-bold bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 rounded-lg dark:bg-indigo-500/10 dark:text-indigo-400 dark:border-indigo-500/20 dark:hover:bg-indigo-500/20 transition-all flex items-center gap-1.5"
          >
            📄 PDF Report
          </button>
          <a
            href="/api/export/audit-summary"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-2 text-xs font-bold bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-lg dark:bg-bg-dark/40 dark:text-slate-350 dark:border-border dark:hover:bg-slate-950/20 transition-all flex items-center gap-1.5"
          >
            ⚙️ JSON Summary
          </a>
        </div>
      </div>

      {/* Summary Stats Table */}
      <div className="flex flex-col gap-3">
        <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          Portfolio Overview Metrics
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="border border-slate-200 dark:border-border/50 rounded-xl p-4 text-center">
            <div className="text-2xl font-black text-slate-800 dark:text-slate-100">{stats.total_exceptions}</div>
            <div className="text-[10px] text-slate-450 dark:text-slate-500 mt-1 uppercase font-semibold">Total Waivers</div>
          </div>
          <div className="border border-slate-200 dark:border-border/50 rounded-xl p-4 text-center">
            <div className="text-2xl font-black text-slate-800 dark:text-slate-100">{stats.active}</div>
            <div className="text-[10px] text-slate-450 dark:text-slate-500 mt-1 uppercase font-semibold">Active waivers</div>
          </div>
          <div className="border border-slate-200 dark:border-border/50 rounded-xl p-4 text-center">
            <div className="text-2xl font-black text-red-500">{expiredActive.length}</div>
            <div className="text-[10px] text-slate-450 dark:text-slate-500 mt-1 uppercase font-semibold">Expired Active</div>
          </div>
          <div className="border border-slate-200 dark:border-border/50 rounded-xl p-4 text-center">
            <div className="text-2xl font-black text-orange-500">{stats.anomaly_count}</div>
            <div className="text-[10px] text-slate-450 dark:text-slate-500 mt-1 uppercase font-semibold">Anomalies Labeled</div>
          </div>
        </div>
      </div>

      {/* Recommendations & Remediation Roadmap */}
      {summary.key_recommendations && summary.key_recommendations.length > 0 && (
        <div className="bg-indigo-500/5 border border-indigo-500/20 rounded-xl p-5 flex flex-col gap-3">
          <h3 className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider flex items-center gap-1.5">
            <span>🛡️</span> Compliance Recommendations
          </h3>
          <div className="flex flex-col gap-3">
            {summary.key_recommendations.map((rec, idx) => (
              <div key={idx} className="flex gap-3 text-xs leading-relaxed">
                <span className={`px-2 py-0.5 rounded text-[8px] font-bold self-start mt-0.5 ${
                  rec.priority === 'CRITICAL' 
                    ? 'bg-red-500/10 text-red-500 border border-red-500/20' 
                    : rec.priority === 'HIGH' 
                      ? 'bg-orange-500/10 text-orange-500 border border-orange-500/20' 
                      : 'bg-yellow-500/10 text-yellow-500 border border-yellow-500/20'
                }`}>
                  {rec.priority}
                </span>
                <div>
                  <span className="font-bold text-slate-700 dark:text-slate-200 mr-1 font-mono">[{rec.category}]</span>
                  <span className="text-slate-655 dark:text-slate-350">{rec.action}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Anomaly Breakdown Matrix Table */}
      <div className="flex flex-col gap-3">
        <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          Anomaly Types & Breakdown
        </h2>
        <div className="border border-slate-200 dark:border-border rounded-xl overflow-hidden">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900/40 border-b border-slate-200 dark:border-border">
                <th className="p-3 font-bold text-slate-500 dark:text-slate-400">Anomaly Type</th>
                <th className="p-3 font-bold text-slate-500 dark:text-slate-400">Flag Severity</th>
                <th className="p-3 font-bold text-slate-500 dark:text-slate-400 text-center w-[120px]">Record Count</th>
              </tr>
            </thead>
            <tbody>
              {summary.anomalies_breakdown && summary.anomalies_breakdown.length > 0 ? (
                summary.anomalies_breakdown.map((ab, idx) => (
                  <tr key={idx} className="border-b border-slate-100 dark:border-border/30 last:border-0 hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                    <td className="p-3 font-mono font-semibold text-slate-700 dark:text-slate-300">{ab.anomaly_type}</td>
                    <td className="p-3 uppercase">
                      <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                        ab.severity === 'CRITICAL' ? 'text-red-500' : ab.severity === 'HIGH' ? 'text-orange-500' : 'text-yellow-500'
                      }`}>
                        {ab.severity}
                      </span>
                    </td>
                    <td className="p-3 font-bold text-center">{ab.count}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={3} className="p-4 text-center text-slate-450 italic">No anomalies currently stored in registry.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* critical active exceptions list */}
      <div className="flex flex-col gap-3">
        <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          Critical Risk Active Waivers ({criticalActive.length})
        </h2>
        <div className="border border-slate-200 dark:border-border rounded-xl overflow-hidden">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900/40 border-b border-slate-200 dark:border-border">
                <th className="p-3 font-bold text-slate-500 dark:text-slate-400">ID</th>
                <th className="p-3 font-bold text-slate-500 dark:text-slate-400">Policy Standard</th>
                <th className="p-3 font-bold text-slate-500 dark:text-slate-400">Owner & Dept</th>
                <th className="p-3 font-bold text-slate-500 dark:text-slate-400 text-center">Score</th>
              </tr>
            </thead>
            <tbody>
              {criticalActive.length > 0 ? (
                criticalActive.map((w) => (
                  <tr
                    key={w.id}
                    onClick={() => setSelectedExceptionId(w.exception_id)}
                    className="border-b border-slate-100 dark:border-border/30 last:border-0 hover:bg-slate-50/50 dark:hover:bg-slate-900/10 cursor-pointer"
                  >
                    <td className="p-3 font-mono font-bold text-indigo-500">{w.exception_id}</td>
                    <td className="p-3">
                      <div className="font-semibold">{w.policy_name}</div>
                      <div className="text-[10px] text-slate-450 dark:text-slate-500">{w.exception_type}</div>
                    </td>
                    <td className="p-3">
                      <div>{w.requester}</div>
                      <div className="text-[10px] text-slate-450 dark:text-slate-500">{w.department}</div>
                    </td>
                    <td className="p-3 text-center font-bold text-red-500">{Math.round(w.risk_score)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="p-4 text-center text-slate-450 italic">No Active Critical-risk exceptions found in system.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* expired active exceptions list */}
      <div className="flex flex-col gap-3 border-t border-slate-150 dark:border-border/40 pt-6">
        <h2 className="text-xs font-extrabold uppercase tracking-wider text-red-500 dark:text-red-400">
          Escalated compliance breaches: Expired Active Waivers ({expiredActive.length})
        </h2>
        <div className="border border-slate-200 dark:border-border rounded-xl overflow-hidden">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-red-500/5 border-b border-slate-200 dark:border-border">
                <th className="p-3 font-bold text-slate-500 dark:text-slate-400">ID</th>
                <th className="p-3 font-bold text-slate-500 dark:text-slate-400">Policy Standard</th>
                <th className="p-3 font-bold text-slate-500 dark:text-slate-400">Expiry Date</th>
                <th className="p-3 font-bold text-slate-500 dark:text-slate-400 text-center">Score</th>
              </tr>
            </thead>
            <tbody>
              {expiredActive.length > 0 ? (
                expiredActive.map((w) => (
                  <tr
                    key={w.id}
                    onClick={() => setSelectedExceptionId(w.exception_id)}
                    className="border-b border-slate-100 dark:border-border/30 last:border-0 hover:bg-slate-50/50 dark:hover:bg-slate-900/10 cursor-pointer"
                  >
                    <td className="p-3 font-mono font-bold text-red-500">{w.exception_id}</td>
                    <td className="p-3">
                      <div className="font-semibold">{w.policy_name}</div>
                      <div className="text-[10px] text-slate-450 dark:text-slate-500">{w.exception_type}</div>
                    </td>
                    <td className="p-3 font-semibold text-red-500 dark:text-red-400">{w.expiry_date}</td>
                    <td className="p-3 text-center font-bold">{Math.round(w.risk_score)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="p-4 text-center text-slate-450 italic">No expired active exceptions detected.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Security mapping footnote */}
      <div className="border-t border-slate-150 dark:border-border/40 pt-4 flex flex-wrap justify-between items-center text-[10px] text-slate-400 dark:text-slate-500 font-semibold">
        <span>Framework Mapping: {summary.security_frameworks_mapped.join(' · ')}</span>
        <span>GRC Guard Integrity Engine</span>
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

export default AuditReport
