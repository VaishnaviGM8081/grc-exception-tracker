import React, { useState, useEffect } from 'react'
import { api } from '../api'
import AnomalyBadge from './AnomalyBadge'

function ExceptionTable({ filters = {}, pageSize = 25, onRowClick }) {
  const [data, setData] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [sortBy, setSortBy] = useState('risk_score')
  const [sortDir, setSortDir] = useState('desc')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Reset page when filters change
  useEffect(() => {
    setPage(1)
  }, [filters])

  // Fetch data
  useEffect(() => {
    setLoading(true)
    api.getExceptions({
      ...filters,
      page,
      per_page: pageSize,
      sort_by: sortBy,
      sort_dir: sortDir
    })
      .then(res => {
        setData(res.data || [])
        setTotal(res.total || 0)
        setPages(res.pages || 1)
        setLoading(false)
      })
      .catch(err => {
        setError(err.message)
        setLoading(false)
      })
  }, [filters, page, sortBy, sortDir, pageSize])

  const handleSort = (columnName) => {
    if (sortBy === columnName) {
      setSortDir(prev => (prev === 'desc' ? 'asc' : 'desc'))
    } else {
      setSortBy(columnName)
      setSortDir('desc')
    }
  }

  const getSortIcon = (columnName) => {
    if (sortBy !== columnName) return "↕"
    return sortDir === 'desc' ? "↓" : "↑"
  }

  const getRiskColor = (level) => {
    const l = String(level).toLowerCase()
    if (l === 'critical') return 'text-red-500 bg-red-500/10 border-red-500/30'
    if (l === 'high') return 'text-orange-500 bg-orange-500/10 border-orange-500/30'
    if (l === 'medium') return 'text-yellow-500 bg-yellow-500/10 border-yellow-500/30'
    return 'text-emerald-500 bg-emerald-500/10 border-emerald-500/30'
  }

  const getRiskBarColor = (level) => {
    const l = String(level).toLowerCase()
    if (l === 'critical') return 'bg-red-500'
    if (l === 'high') return 'bg-orange-500'
    if (l === 'medium') return 'bg-yellow-500'
    return 'bg-emerald-500'
  }

  const getStatusColor = (status) => {
    const s = String(status).toLowerCase()
    if (s === 'active') return 'text-emerald-600 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-950/20'
    if (s === 'pending') return 'text-yellow-600 bg-yellow-50 dark:text-yellow-400 dark:bg-yellow-950/20'
    if (s === 'expired') return 'text-red-600 bg-red-50 dark:text-red-400 dark:bg-red-950/20 shadow-sm border border-red-500/10'
    return 'text-slate-500 bg-slate-50 dark:text-slate-400 dark:bg-slate-800/40'
  }

  if (error) {
    return (
      <div className="bg-white dark:bg-surface border border-slate-200 dark:border-border rounded-xl p-8 text-center text-red-500 shadow-sm">
        ⚠️ Error loading exceptions: {error}
      </div>
    )
  }

  return (
    <div className="bg-white dark:bg-surface border border-slate-200 dark:border-border rounded-xl shadow-sm overflow-hidden flex flex-col justify-between">
      {/* Table grid wrapper */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-900/40 border-b border-slate-200 dark:border-border">
              <th
                onClick={() => handleSort('exception_id')}
                className="p-4 text-xs font-bold uppercase tracking-wider text-slate-400 cursor-pointer hover:text-slate-700 dark:hover:text-slate-200 w-[120px]"
              >
                ID {getSortIcon('exception_id')}
              </th>
              <th
                onClick={() => handleSort('policy_name')}
                className="p-4 text-xs font-bold uppercase tracking-wider text-slate-400 cursor-pointer hover:text-slate-700 dark:hover:text-slate-200"
              >
                Policy Waiver {getSortIcon('policy_name')}
              </th>
              <th
                onClick={() => handleSort('requester')}
                className="p-4 text-xs font-bold uppercase tracking-wider text-slate-400 cursor-pointer hover:text-slate-700 dark:hover:text-slate-200"
              >
                Owner & Dept {getSortIcon('requester')}
              </th>
              <th
                onClick={() => handleSort('status')}
                className="p-4 text-xs font-bold uppercase tracking-wider text-slate-400 cursor-pointer hover:text-slate-700 dark:hover:text-slate-200 w-[110px]"
              >
                Status {getSortIcon('status')}
              </th>
              <th
                onClick={() => handleSort('risk_score')}
                className="p-4 text-xs font-bold uppercase tracking-wider text-slate-400 cursor-pointer hover:text-slate-700 dark:hover:text-slate-200 w-[200px]"
              >
                Risk Profile {getSortIcon('risk_score')}
              </th>
              <th className="p-4 text-xs font-bold uppercase tracking-wider text-slate-400 w-[140px]">
                Anomaly Flags
              </th>
              <th
                onClick={() => handleSort('expiry_date')}
                className="p-4 text-xs font-bold uppercase tracking-wider text-slate-400 cursor-pointer hover:text-slate-700 dark:hover:text-slate-200 w-[120px]"
              >
                Expiry {getSortIcon('expiry_date')}
              </th>
              <th className="p-4 text-xs font-bold uppercase tracking-wider text-slate-400 w-[100px] text-center">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              [...Array(pageSize > 5 ? 5 : pageSize)].map((_, rIdx) => (
                <tr key={rIdx} className="border-b border-slate-100 dark:border-border/30">
                  {[...Array(8)].map((_, cIdx) => (
                    <td key={cIdx} className="p-4">
                      <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded animate-pulse w-full" />
                    </td>
                  ))}
                </tr>
              ))
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={8} className="p-12 text-center text-slate-400 dark:text-slate-500">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <span className="text-4xl">🔍</span>
                    <span className="font-bold text-sm">No exceptions matching query filter</span>
                    <span className="text-xs">Adjust your search or filter inputs</span>
                  </div>
                </td>
              </tr>
            ) : (
              data.map((exc) => (
                <tr
                  key={exc.id}
                  onClick={() => onRowClick && onRowClick(exc.exception_id)}
                  className="border-b border-slate-100 dark:border-border/30 hover:bg-slate-50/50 dark:hover:bg-slate-900/20 transition-all cursor-pointer"
                >
                  {/* ID */}
                  <td className="p-4 font-mono font-bold text-xs text-indigo-600 dark:text-indigo-400">
                    {exc.exception_id}
                  </td>
                  {/* Policy and Type */}
                  <td className="p-4">
                    <div className="font-semibold text-xs text-slate-700 dark:text-slate-250 truncate max-w-[220px]" title={exc.policy_name}>
                      {exc.policy_name}
                    </div>
                    <div className="text-[10px] text-slate-450 dark:text-slate-400 font-medium">
                      {exc.exception_type}
                    </div>
                  </td>
                  {/* Owner & Department */}
                  <td className="p-4">
                    <div className="font-semibold text-xs text-slate-700 dark:text-slate-250">
                      {exc.requester}
                    </div>
                    <div className="text-[10px] text-slate-450 dark:text-slate-400 font-medium">
                      {exc.department}
                    </div>
                  </td>
                  {/* Status badge */}
                  <td className="p-4">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${getStatusColor(exc.status)}`}>
                      {exc.status}
                    </span>
                  </td>
                  {/* Risk Profile */}
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <div className="w-16 bg-slate-200 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${getRiskBarColor(exc.risk_level)}`}
                          style={{ width: `${exc.risk_score}%` }}
                        />
                      </div>
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-250">
                        {Math.round(exc.risk_score)}
                      </span>
                      <span className={`px-2 py-0.2 rounded border text-[9px] font-bold ${getRiskColor(exc.risk_level)}`}>
                        {exc.risk_level}
                      </span>
                    </div>
                  </td>
                  {/* Anomaly Badge */}
                  <td className="p-4">
                    {exc.is_anomaly ? (
                      <AnomalyBadge
                        isAnomaly={exc.is_anomaly}
                        anomalyType={exc.anomaly_type}
                        severity={exc.anomaly_severity}
                        explanation={exc.anomaly_explanation}
                      />
                    ) : (
                      <span className="text-[10px] text-slate-400 dark:text-slate-600 font-medium">—</span>
                    )}
                  </td>
                  {/* Expiry */}
                  <td className="p-4 text-xs font-semibold text-slate-655 dark:text-slate-350">
                    {exc.expiry_date || "Permanent"}
                  </td>
                  {/* Actions */}
                  <td className="p-4 text-center">
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        onRowClick && onRowClick(exc.exception_id)
                      }}
                      className="px-2.5 py-1 text-[10px] font-bold text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-500/30 rounded hover:bg-indigo-50 dark:hover:bg-indigo-500/10 transition-all"
                    >
                      Audit
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination control panel */}
      {pages > 1 && !loading && (
        <div className="flex items-center justify-between p-4 border-t border-slate-200 dark:border-border bg-slate-50/50 dark:bg-slate-900/10">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Showing <strong className="text-slate-800 dark:text-slate-200">{data.length}</strong> of{" "}
            <strong className="text-slate-800 dark:text-slate-200">{total}</strong> waivers
          </span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="px-2 py-1 text-xs font-bold bg-white dark:bg-surface border border-slate-200 dark:border-border rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            >
              Prev
            </button>
            {[...Array(pages)].map((_, idx) => (
              <button
                key={idx}
                onClick={() => setPage(idx + 1)}
                className={`w-6 h-6 rounded text-xs font-bold transition-all ${
                  page === idx + 1
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-white dark:bg-surface border border-slate-200 dark:border-border text-slate-650 dark:text-slate-350 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {idx + 1}
              </button>
            ))}
            <button
              onClick={() => setPage(p => Math.min(pages, p + 1))}
              disabled={page === pages}
              className="px-2 py-1 text-xs font-bold bg-white dark:bg-surface border border-slate-200 dark:border-border rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default ExceptionTable
