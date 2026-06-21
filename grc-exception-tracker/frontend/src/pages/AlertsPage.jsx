import React, { useState, useEffect } from 'react'
import { api } from '../api'
import DetailPanel from '../components/DetailPanel'

function AlertsPage() {
  const [alerts, setAlerts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selectedExceptionId, setSelectedExceptionId] = useState(null)

  useEffect(() => {
    fetchAlerts()
  }, [])

  const fetchAlerts = () => {
    setLoading(true)
    api.getAlerts({ dismissed: 'false' })
      .then(res => {
        setAlerts(res || [])
        setLoading(false)
      })
      .catch(err => {
        setError(err.message)
        setLoading(false)
      })
  }

  const handleDismiss = (alertId) => {
    api.dismissAlert(alertId)
      .then(() => {
        setAlerts(prev => prev.filter(a => a.id !== alertId))
      })
      .catch(err => {
        alert("Failed to dismiss alert: " + err.message)
      })
  }

  // Count severities
  const critCount = alerts.filter(a => a.severity === 'Critical').length
  const highCount = alerts.filter(a => a.severity === 'High').length
  const medCount = alerts.filter(a => a.severity === 'Medium').length

  const getSeverityStyles = (sev) => {
    const s = String(sev).toLowerCase()
    if (s === 'critical') {
      return {
        card: 'border-l-4 border-l-red-500 bg-red-50/50 dark:bg-red-950/10 border border-slate-200 dark:border-border',
        badge: 'bg-red-100 text-red-800 dark:bg-red-500/10 dark:text-red-400 border border-red-500/20',
        icon: '🚨'
      }
    }
    if (s === 'high') {
      return {
        card: 'border-l-4 border-l-orange-500 bg-orange-50/50 dark:bg-orange-950/10 border border-slate-200 dark:border-border',
        badge: 'bg-orange-100 text-orange-800 dark:bg-orange-500/10 dark:text-orange-400 border border-orange-500/20',
        icon: '⚠️'
      }
    }
    if (s === 'medium') {
      return {
        card: 'border-l-4 border-l-yellow-500 bg-yellow-50/50 dark:bg-yellow-950/10 border border-slate-200 dark:border-border',
        badge: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-500/10 dark:text-yellow-400 border border-yellow-500/20',
        icon: '🔔'
      }
    }
    return {
      card: 'border-l-4 border-l-slate-400 bg-slate-50/50 dark:bg-slate-800/10 border border-slate-200 dark:border-border',
      badge: 'bg-slate-100 text-slate-800 dark:bg-slate-800/30 dark:text-slate-400 border border-slate-500/10',
      icon: 'ℹ️'
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Title Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-800 dark:text-slate-100 tracking-tight">
            Compliance Alerts & Escalations
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Real-time compliance validation and warnings generated from policy exceptions
          </p>
        </div>
        <button
          onClick={fetchAlerts}
          className="px-3.5 py-1.5 text-xs font-bold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg dark:bg-surface dark:text-slate-350 dark:border-border dark:hover:bg-slate-800 transition-all"
        >
          🔄 Refresh Feeds
        </button>
      </div>

      {/* Counts summary header banner */}
      {!loading && (
        <div className="bg-white dark:bg-surface border border-slate-200 dark:border-border rounded-xl p-5 shadow-sm flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <span className="text-slate-400">Active Alert Summary:</span>
            <span className="text-red-500 font-bold">{critCount} Critical</span>
            <span className="text-slate-300 dark:text-slate-700">•</span>
            <span className="text-orange-500 font-bold">{highCount} High</span>
            <span className="text-slate-300 dark:text-slate-700">•</span>
            <span className="text-yellow-500 font-bold">{medCount} Medium</span>
          </div>
          <span className="text-xs font-bold text-slate-450 uppercase tracking-widest bg-slate-100 dark:bg-bg-dark border border-slate-200 dark:border-border px-3 py-1 rounded-full">
            {alerts.length} Total Alerts
          </span>
        </div>
      )}

      {/* Alerts Feed */}
      {loading ? (
        <div className="flex flex-col gap-4 animate-pulse">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-24 bg-white dark:bg-surface border border-slate-200 dark:border-border rounded-xl p-6" />
          ))}
        </div>
      ) : error ? (
        <div className="bg-white dark:bg-surface border border-slate-200 dark:border-border rounded-xl p-8 text-center text-red-500">
          ⚠️ Failed to fetch alerts: {error}
        </div>
      ) : alerts.length === 0 ? (
        <div className="bg-white dark:bg-surface border border-slate-200 dark:border-border rounded-xl p-12 text-center text-slate-400">
          <div className="flex flex-col items-center justify-center gap-3">
            <span className="text-5xl">🛡️</span>
            <span className="font-extrabold text-slate-800 dark:text-slate-200">System Fully Compliant</span>
            <span className="text-xs max-w-sm leading-relaxed">
              No active exception alerts or escalation triggers detected in current GRC portfolio databases.
            </span>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {alerts.map((alert) => {
            const style = getSeverityStyles(alert.severity)
            return (
              <div
                key={alert.id}
                className={`p-5 rounded-xl shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-all hover:scale-[1.005] ${style.card}`}
              >
                <div className="flex items-start gap-4 flex-1">
                  <span className="text-2xl mt-0.5">{style.icon}</span>
                  <div className="flex flex-col gap-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${style.badge}`}>
                        {alert.severity}
                      </span>
                      <button
                        onClick={() => setSelectedExceptionId(alert.exception_id)}
                        className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
                      >
                        {alert.exception_id}
                      </button>
                      {alert.days_until_expiry !== null && (
                        <span className="text-[10px] text-slate-450 dark:text-slate-500 font-medium">
                          {alert.days_until_expiry < 0 
                            ? `(Expired ${Math.abs(alert.days_until_expiry)} days ago)` 
                            : `(Expires in ${alert.days_until_expiry} days)`}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-655 dark:text-slate-300 font-semibold leading-relaxed">
                      {alert.message}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 self-end sm:self-center">
                  <button
                    onClick={() => handleDismiss(alert.id)}
                    className="px-3 py-1 bg-white hover:bg-slate-100 text-slate-700 dark:bg-surface dark:text-slate-300 dark:hover:bg-slate-800 border border-slate-200 dark:border-border text-[10px] font-bold uppercase tracking-wider rounded transition-all"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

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

export default AlertsPage
