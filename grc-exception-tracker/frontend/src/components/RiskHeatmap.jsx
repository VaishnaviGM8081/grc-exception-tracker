import React, { useState, useEffect } from 'react'
import { api } from '../api'

function RiskHeatmap() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [hoveredCell, setHoveredCell] = useState(null)

  useEffect(() => {
    api.getHeatmap()
      .then(res => {
        setData(res)
        setLoading(false)
      })
      .catch(err => {
        setError(err.message)
        setLoading(false)
      })
  }, [])

  if (loading) {
    return (
      <div className="bg-white dark:bg-surface border border-slate-200 dark:border-border rounded-xl p-6 shadow-sm">
        <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 mb-4 flex items-center gap-2">
          <span>📊</span> Enterprise Risk Heatmap
        </h3>
        <div className="animate-pulse flex flex-col gap-3">
          <div className="h-6 bg-slate-200 dark:bg-slate-800 rounded w-1/4 mb-4" />
          <div className="grid grid-cols-7 gap-2 h-48 bg-slate-100 dark:bg-slate-900 rounded p-3" />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-white dark:bg-surface border border-slate-200 dark:border-border rounded-xl p-6 shadow-sm text-center text-red-500">
        ⚠️ Failed to load risk heatmap: {error}
      </div>
    )
  }

  const { departments, exception_types, cells } = data

  const getCellColorClass = (count, score) => {
    if (count === 0) {
      return "bg-slate-100 dark:bg-slate-900/40 text-slate-300 dark:text-slate-800 border border-slate-200/50 dark:border-border/30"
    }
    if (score < 40) {
      return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20"
    }
    if (score < 60) {
      return "bg-yellow-500/15 text-yellow-600 dark:text-yellow-400 border border-yellow-500/25 hover:bg-yellow-500/25"
    }
    if (score < 80) {
      return "bg-orange-500/20 text-orange-600 dark:text-orange-400 border border-orange-500/30 hover:bg-orange-500/30"
    }
    return "bg-red-500/25 text-red-600 dark:text-red-400 border border-red-500/40 font-bold hover:bg-red-500/35 shadow-sm shadow-red-500/5"
  }

  return (
    <div className="bg-white dark:bg-surface border border-slate-200 dark:border-border rounded-xl p-6 shadow-sm relative transition-all">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mb-6">
        <div>
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
            <span>📊</span> Enterprise Risk Heatmap
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Avg Risk Score & Wave Count by Department × Exception Type
          </p>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-3 text-[10px] font-semibold text-slate-500">
          <div className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded bg-emerald-500/20 border border-emerald-500/30" /> Low (0-39)
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded bg-yellow-500/20 border border-yellow-500/30" /> Med (40-59)
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded bg-orange-500/20 border border-orange-500/30" /> High (60-79)
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded bg-red-500/20 border border-red-500/30" /> Critical (80+)
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[650px]">
          {/* Table Heatmap Grid */}
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className="p-2 text-left text-xs font-bold text-slate-400 dark:text-slate-500 w-1/4 border-b border-slate-200 dark:border-border">
                  Exception Type
                </th>
                {departments.map((dept, idx) => (
                  <th
                    key={idx}
                    className="p-2 text-center text-xs font-bold text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-border"
                  >
                    {dept}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {exception_types.map((type, tIdx) => (
                <tr key={tIdx} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                  <td className="p-2 text-xs font-semibold text-slate-700 dark:text-slate-350 border-b border-slate-100 dark:border-border/30">
                    {type}
                  </td>
                  {departments.map((dept, dIdx) => {
                    // Match cell coordinates
                    const cell = cells.find(
                      c => c.department === dept && c.exception_type === type
                    ) || { count: 0, avg_risk_score: 0.0 }
                    
                    return (
                      <td
                        key={dIdx}
                        className="p-1 border-b border-slate-100 dark:border-border/30 align-middle"
                        onMouseEnter={() => setHoveredCell({ type, dept, cell })}
                        onMouseLeave={() => setHoveredCell(null)}
                      >
                        <div
                          className={`flex flex-col items-center justify-center p-2 rounded-lg transition-all text-center cursor-help ${getCellColorClass(
                            cell.count,
                            cell.avg_risk_score
                          )}`}
                        >
                          {cell.count > 0 ? (
                            <>
                              <span className="text-xs font-bold">{cell.count}</span>
                              <span className="text-[9px] opacity-75">{Math.round(cell.avg_risk_score)}</span>
                            </>
                          ) : (
                            <span className="text-xs font-medium opacity-20">-</span>
                          )}
                        </div>
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Floating Tooltip Card */}
      {hoveredCell && hoveredCell.cell.count > 0 && (
        <div className="absolute z-20 bg-slate-900 border border-slate-700 rounded-xl p-3 shadow-xl text-white text-xs max-w-xs transition-opacity duration-150 shadow-indigo-500/10"
             style={{ right: '20px', bottom: '-40px' }}
        >
          <div className="font-extrabold text-indigo-400 border-b border-slate-800 pb-1 mb-1.5 uppercase text-[9px] tracking-wider">
            Cell Details
          </div>
          <div><span className="text-slate-400">Department:</span> <span className="font-semibold">{hoveredCell.dept}</span></div>
          <div><span className="text-slate-400">Type:</span> <span className="font-semibold">{hoveredCell.type}</span></div>
          <div className="mt-1 flex items-center justify-between border-t border-slate-800/50 pt-1.5">
            <span>Waiver Count: <strong className="text-indigo-300">{hoveredCell.cell.count}</strong></span>
            <span>Avg Risk: <strong className="text-indigo-300">{hoveredCell.cell.avg_risk_score}</strong></span>
          </div>
        </div>
      )}
    </div>
  )
}

export default RiskHeatmap
