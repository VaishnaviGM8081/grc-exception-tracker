import React from 'react'

function AnomalyBadge({ isAnomaly, anomalyType, severity, explanation }) {
  if (!isAnomaly) return null

  const getSeverityStyle = (sev) => {
    const s = String(sev).toUpperCase()
    if (s.includes("CRITICAL")) {
      return "bg-red-550/15 border-red-500/30 text-red-500 hover:bg-red-500/20"
    }
    if (s.includes("HIGH")) {
      return "bg-orange-550/15 border-orange-500/30 text-orange-500 hover:bg-orange-500/20"
    }
    if (s.includes("MEDIUM")) {
      return "bg-yellow-550/15 border-yellow-500/30 text-yellow-500 hover:bg-yellow-500/20"
    }
    return "bg-slate-550/15 border-slate-500/30 text-slate-400 dark:text-slate-350 hover:bg-slate-550/20"
  }

  return (
    <div className="relative group inline-block">
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold border transition-all cursor-help uppercase ${getSeverityStyle(
          severity
        )}`}
      >
        <span className="flex h-1.5 w-1.5 relative">
          {(severity === "CRITICAL" || severity === "HIGH") && (
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-current opacity-75"></span>
          )}
          <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-current"></span>
        </span>
        {anomalyType || "ANOMALY"}
      </span>

      {/* Popover explaining anomaly on hover */}
      {explanation && (
        <div className="invisible group-hover:visible absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 bg-slate-900 border border-slate-700 p-2.5 rounded-lg text-[10px] text-slate-200 shadow-xl z-30 leading-relaxed font-normal">
          <div className="font-extrabold text-indigo-400 uppercase tracking-wider mb-0.5 text-[8px]">
            Anomaly Context ({severity || "INFO"})
          </div>
          {explanation}
        </div>
      )}
    </div>
  )
}

export default AnomalyBadge
