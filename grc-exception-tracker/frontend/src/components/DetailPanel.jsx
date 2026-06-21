import React, { useState, useEffect } from 'react'
import { api } from '../api'
import AnomalyBadge from './AnomalyBadge'

function DetailPanel({ exceptionId, onClose }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!exceptionId) return
    setLoading(true)
    api.getException(exceptionId)
      .then(res => {
        setData(res)
        setLoading(false)
      })
      .catch(err => {
        setError(err.message)
        setLoading(false)
      })
  }, [exceptionId])

  if (!exceptionId) return null

  const getRiskColor = (level) => {
    const l = String(level).toLowerCase()
    if (l === 'critical') return 'text-red-500 bg-red-500/10 border-red-500/30'
    if (l === 'high') return 'text-orange-500 bg-orange-500/10 border-orange-500/30'
    if (l === 'medium') return 'text-yellow-500 bg-yellow-500/10 border-yellow-500/30'
    return 'text-emerald-500 bg-emerald-500/10 border-emerald-500/30'
  }

  const getRiskBg = (level) => {
    const l = String(level).toLowerCase()
    if (l === 'critical') return 'bg-red-500'
    if (l === 'high') return 'bg-orange-500'
    if (l === 'medium') return 'bg-yellow-500'
    return 'bg-emerald-500'
  }

  return (
    <div className="fixed inset-0 z-50 overflow-hidden" aria-labelledby="slide-over-title" role="dialog" aria-modal="true">
      <div className="absolute inset-0 overflow-hidden">
        {/* Dark overlay background */}
        <div className="absolute inset-0 bg-slate-900/60 dark:bg-black/70 backdrop-blur-sm transition-opacity" onClick={onClose}></div>

        <div className="pointer-events-none fixed inset-y-0 right-0 flex max-w-full pl-10">
          <div className="pointer-events-auto w-screen max-w-lg">
            <div className="flex h-full flex-col overflow-y-auto bg-white dark:bg-surface border-l border-slate-200 dark:border-border p-6 shadow-2xl transition-all duration-300">
              
              {/* Header */}
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-border/40 pb-4 mb-6">
                <div>
                  <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-widest font-mono">
                    Audit Inspection
                  </span>
                  <h2 className="text-lg font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-2" id="slide-over-title">
                    Waiver: {exceptionId}
                  </h2>
                </div>
                <button
                  onClick={onClose}
                  className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-600 dark:hover:text-slate-200 transition-all"
                >
                  <span className="sr-only">Close panel</span>
                  {/* Close Icon */}
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {loading ? (
                <div className="flex flex-col gap-6 animate-pulse">
                  <div className="h-8 bg-slate-200 dark:bg-slate-850 rounded w-3/4" />
                  <div className="h-32 bg-slate-150 dark:bg-slate-850 rounded" />
                  <div className="h-48 bg-slate-150 dark:bg-slate-850 rounded" />
                </div>
              ) : error ? (
                <div className="text-center py-12 text-red-500">
                  ⚠️ Error loading exception details: {error}
                </div>
              ) : (
                <div className="flex-1 flex flex-col gap-6">
                  
                  {/* Key Waiver Info */}
                  <div className="bg-slate-50 dark:bg-slate-900/30 rounded-xl p-4 border border-slate-200/50 dark:border-border/30">
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Waiver Summary</h3>
                    <div className="grid grid-cols-2 gap-4 text-xs">
                      <div>
                        <div className="text-slate-450 dark:text-slate-500 font-medium">Status</div>
                        <div className="font-bold text-slate-700 dark:text-slate-200 mt-0.5 uppercase tracking-wide">
                          {data.status}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-450 dark:text-slate-500 font-medium">Waiver Type</div>
                        <div className="font-bold text-slate-700 dark:text-slate-200 mt-0.5">
                          {data.exception_type}
                        </div>
                      </div>
                      <div className="col-span-2">
                        <div className="text-slate-450 dark:text-slate-500 font-medium">Policy Reference</div>
                        <div className="font-semibold text-slate-700 dark:text-slate-200 mt-0.5">
                          {data.policy_name}
                        </div>
                      </div>
                      <div className="col-span-2">
                        <div className="text-slate-450 dark:text-slate-500 font-medium">Justification Statement</div>
                        <div className="text-slate-650 dark:text-slate-350 italic mt-1 bg-white dark:bg-bg-dark/40 p-2.5 rounded border border-slate-200 dark:border-border/40 leading-relaxed">
                          "{data.justification || 'No justification provided'}"
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Explainable Risk Score Breakdown */}
                  <div className="bg-slate-50 dark:bg-slate-900/30 rounded-xl p-4 border border-slate-200/50 dark:border-border/30">
                    <div className="flex justify-between items-baseline mb-4">
                      <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Risk Profile Analysis</h3>
                      <span className={`px-2 py-0.5 rounded border text-[10px] font-bold ${getRiskColor(data.risk_level)}`}>
                        {data.risk_level} Risk ({Math.round(data.risk_score)}/100)
                      </span>
                    </div>

                    <div className="flex flex-col gap-3">
                      {/* Component 1: Type weight */}
                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-slate-500 dark:text-slate-400">Exception Type Weight</span>
                          <span className="font-semibold">{data.score_breakdown?.type_weight}/30</span>
                        </div>
                        <div className="w-full bg-slate-200 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                          <div className="h-full bg-indigo-500" style={{ width: `${(data.score_breakdown?.type_weight / 30) * 100}%` }} />
                        </div>
                      </div>

                      {/* Component 2: Duration */}
                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-slate-500 dark:text-slate-400">Waiver Duration Multiplier</span>
                          <span className="font-semibold">{data.score_breakdown?.duration_score}/25</span>
                        </div>
                        <div className="w-full bg-slate-200 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                          <div className="h-full bg-indigo-500" style={{ width: `${(data.score_breakdown?.duration_score / 25) * 100}%` }} />
                        </div>
                      </div>

                      {/* Component 3: Anomaly */}
                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-slate-500 dark:text-slate-400">Anomaly Deviation Score</span>
                          <span className="font-semibold">{data.score_breakdown?.anomaly_score}/30</span>
                        </div>
                        <div className="w-full bg-slate-200 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                          <div className="h-full bg-indigo-500" style={{ width: `${(data.score_breakdown?.anomaly_score / 30) * 100}%` }} />
                        </div>
                      </div>

                      {/* Component 4: Justification */}
                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-slate-500 dark:text-slate-400">Justification Vagueness penalty</span>
                          <span className="font-semibold">{data.score_breakdown?.justification_score}/15</span>
                        </div>
                        <div className="w-full bg-slate-200 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                          <div className="h-full bg-indigo-500" style={{ width: `${(data.score_breakdown?.justification_score / 15) * 100}%` }} />
                        </div>
                      </div>

                      <div className="border-t border-slate-250 dark:border-border/40 mt-3 pt-3 text-[10px] text-slate-500 dark:text-slate-400 font-semibold leading-relaxed">
                        📊 Formula: Type ({data.score_breakdown?.type_weight}) + Duration ({data.score_breakdown?.duration_score}) + Anomaly ({data.score_breakdown?.anomaly_score}) + Justification ({data.score_breakdown?.justification_score}) = <strong className="text-indigo-600 dark:text-indigo-400">{Math.round(data.risk_score)}/100</strong>
                      </div>
                    </div>
                  </div>

                  {/* Compliance & Anomaly Flags */}
                  <div className="bg-slate-50 dark:bg-slate-900/30 rounded-xl p-4 border border-slate-200/50 dark:border-border/30">
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Anomaly & Escalation Status</h3>
                    <div className="flex flex-col gap-3">
                      
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500 dark:text-slate-400">Is Marked Anomaly?</span>
                        <span>
                          {data.is_anomaly ? (
                            <AnomalyBadge
                              isAnomaly={data.is_anomaly}
                              anomalyType={data.anomaly_type}
                              severity={data.anomaly_severity}
                              explanation={data.anomaly_explanation}
                            />
                          ) : (
                            <span className="text-emerald-500 font-bold uppercase tracking-wider text-[10px] bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                              NORMAL
                            </span>
                          )}
                        </span>
                      </div>

                      {data.is_anomaly && (
                        <div className="bg-red-500/5 dark:bg-red-950/10 border border-red-500/25 rounded-lg p-3 text-xs text-red-650 dark:text-red-400">
                          <strong className="block mb-0.5 uppercase tracking-wide text-[9px]">Anomaly Explanation:</strong>
                          {data.anomaly_explanation}
                        </div>
                      )}

                      {data.rule_flags && data.rule_flags.length > 0 && (
                        <div className="flex flex-col gap-2">
                          <strong className="text-[10px] text-slate-400 uppercase tracking-wider">Compliance Breaches Detected ({data.rule_flags.length})</strong>
                          {data.rule_flags.map((flag, idx) => (
                            <div key={idx} className="bg-amber-500/5 dark:bg-amber-950/10 border border-amber-500/20 rounded-lg p-2 text-[10px] text-amber-600 dark:text-amber-400 flex items-start gap-2">
                              <span className="font-mono text-slate-400">[{flag.severity}]</span>
                              <span>{flag.explanation}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="flex items-center justify-between text-xs border-t border-slate-200 dark:border-border/40 pt-3">
                        <span className="text-slate-500 dark:text-slate-400">ML Outlier Score (Isolation Forest)</span>
                        <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                          {data.ml_anomaly_score !== null ? data.ml_anomaly_score.toFixed(3) : "N/A"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Requester Details & Identity Risk Accumulation (Bonus 1) */}
                  {data.identity_risk && (
                    <div className="bg-slate-50 dark:bg-slate-900/30 rounded-xl p-4 border border-slate-200/50 dark:border-border/30">
                      <div className="flex justify-between items-baseline mb-3">
                        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Requester Risk Accumulation</h3>
                        <span className={`px-2 py-0.5 rounded border text-[9px] font-bold ${getRiskColor(data.identity_risk.identity_risk_score >= 80 ? 'critical' : data.identity_risk.identity_risk_score >= 60 ? 'high' : 'medium')}`}>
                          Index: {Math.round(data.identity_risk.identity_risk_score)}/100
                        </span>
                      </div>
                      
                      <div className="flex flex-col gap-2 text-xs">
                        <div className="flex justify-between">
                          <span className="text-slate-500 dark:text-slate-400">Requester Account</span>
                          <span className="font-bold text-slate-700 dark:text-slate-200">{data.identity_risk.requester_name}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500 dark:text-slate-400">Waivers Held by Requester</span>
                          <span className="font-semibold text-slate-700 dark:text-slate-200">
                            {data.identity_risk.total_exceptions_owned} total ({data.identity_risk.active_exceptions_owned} active)
                          </span>
                        </div>

                        {data.identity_risk.other_exceptions && data.identity_risk.other_exceptions.length > 0 ? (
                          <div className="mt-2 flex flex-col gap-1.5">
                            <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Other Waivers Held</span>
                            {data.identity_risk.other_exceptions.map((other, idx) => (
                              <div key={idx} className="flex justify-between bg-white dark:bg-bg-dark/30 p-2 rounded border border-slate-200 dark:border-border/30 text-[10px]">
                                <span className="font-mono text-indigo-500">{other.exception_id}</span>
                                <span className="text-slate-400 truncate max-w-[200px]">{other.policy_name}</span>
                                <span className={`px-1.5 py-0.1 border rounded font-semibold ${getRiskColor(other.risk_level)}`}>
                                  {Math.round(other.risk_score)}
                                </span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="text-[10px] text-slate-500 italic mt-1">No other active waivers requested by this user.</div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Dates Timeline */}
                  <div className="text-[10px] text-slate-450 dark:text-slate-500 flex flex-col gap-1 border-t border-slate-200 dark:border-border/40 pt-4">
                    <div>Requested: <span className="font-semibold text-slate-700 dark:text-slate-350">{data.request_date}</span> by {data.requester}</div>
                    {data.approval_date && <div>Approved: <span className="font-semibold text-slate-700 dark:text-slate-350">{data.approval_date}</span> by {data.approver}</div>}
                    {data.start_date && <div>Start Date: <span className="font-semibold text-slate-700 dark:text-slate-350">{data.start_date}</span> | Expiry: <span className="font-semibold text-slate-700 dark:text-slate-350">{data.expiry_date || "Permanent"}</span></div>}
                    {data.last_reviewed_date && <div>Last Reviewed: <span className="font-semibold text-slate-700 dark:text-slate-350">{data.last_reviewed_date}</span></div>}
                  </div>

                </div>
              )}

            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default DetailPanel
