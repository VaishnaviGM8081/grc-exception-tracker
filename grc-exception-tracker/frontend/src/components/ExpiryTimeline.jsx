import React, { useState, useEffect } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { api } from '../api'

function ExpiryTimeline() {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    api.getExpiryTimeline()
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
      <div className="bg-white dark:bg-surface border border-slate-200 dark:border-border rounded-xl p-6 shadow-sm h-[320px] flex flex-col justify-between">
        <div className="animate-pulse flex flex-col gap-2">
          <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-1/3" />
          <div className="h-3 bg-slate-100 dark:bg-slate-900 rounded w-1/4" />
        </div>
        <div className="animate-pulse h-[200px] bg-slate-100 dark:bg-slate-900/60 rounded" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-white dark:bg-surface border border-slate-200 dark:border-border rounded-xl p-6 shadow-sm h-[320px] flex items-center justify-center text-red-500">
        ⚠️ Failed to load timeline: {error}
      </div>
    )
  }

  // Format month label "YYYY-MM" to readable "MMM YY" (e.g. "Jun 26")
  const formatMonthLabel = (mStr) => {
    try {
      const [year, month] = mStr.split('-')
      const date = new Date(parseInt(year), parseInt(month) - 1, 1)
      return date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' })
    } catch {
      return mStr
    }
  }

  const chartData = data.map(item => ({
    ...item,
    formattedMonth: formatMonthLabel(item.month)
  }))

  const getBarColor = (count) => {
    if (count > 10) return '#ef4444' // Red
    if (count > 5) return '#f97316'  // Orange
    return '#6366f1'                 // Indigo
  }

  return (
    <div className="bg-white dark:bg-surface border border-slate-200 dark:border-border rounded-xl p-6 shadow-sm h-[320px] flex flex-col justify-between">
      <div>
        <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
          <span>📅</span> Expiry Timeline
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Monthly waiver expirations scheduled (next 12 months)
        </p>
      </div>

      <div className="h-[200px] w-full mt-4">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 5, right: 5, left: -25, bottom: 5 }}>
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
                fontSize: '11px',
                boxShadow: '0 10px 15px -3px rgba(0,0,0,0.3)'
              }}
              labelFormatter={(val) => `Month: ${val}`}
              cursor={{ fill: 'rgba(99, 102, 241, 0.05)' }}
            />
            <Bar dataKey="count" radius={[4, 4, 0, 0]}>
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={getBarColor(entry.count)} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

export default ExpiryTimeline
