import React from 'react'

function StatCards({ stats, loading }) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="animate-pulse bg-white dark:bg-surface border border-slate-200 dark:border-border rounded-xl p-6 h-28 flex flex-col justify-between" />
        ))}
      </div>
    )
  }

  const cards = [
    {
      title: "Total Exceptions",
      value: stats.total_exceptions || 0,
      label: "All portfolio submissions",
      border: "border-l-4 border-l-blue-500",
      bg: "bg-blue-50/50 dark:bg-blue-950/10",
      text: "text-blue-600 dark:text-blue-400",
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      )
    },
    {
      title: "Active Exceptions",
      value: stats.active || 0,
      label: "Currently authorized",
      border: "border-l-4 border-l-emerald-500",
      bg: "bg-emerald-50/50 dark:bg-emerald-950/10",
      text: "text-emerald-600 dark:text-emerald-400",
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
        </svg>
      )
    },
    {
      title: "Expired Active / Critical",
      value: stats.expired_active || 0,
      label: "Active policy violations",
      border: "border-l-4 border-l-red-500",
      bg: "bg-red-50/50 dark:bg-red-950/10",
      text: "text-red-600 dark:text-red-400",
      hasWarning: (stats.expired_active || 0) > 0,
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
      )
    },
    {
      title: "Expiring In 30 Days",
      value: stats.expiring_30_days || 0,
      label: "Nearing compliance end",
      border: "border-l-4 border-l-amber-500",
      bg: "bg-amber-50/50 dark:bg-amber-950/10",
      text: "text-amber-600 dark:text-amber-400",
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      )
    }
  ]

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {cards.map((card, idx) => (
        <div
          key={idx}
          className={`relative overflow-hidden bg-white dark:bg-surface border border-slate-200 dark:border-border rounded-xl p-6 shadow-sm flex items-center justify-between transition-all hover:scale-[1.01] hover:shadow-md ${card.border}`}
        >
          <div className="flex flex-col gap-1 z-10">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              {card.title}
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold tracking-tight text-slate-800 dark:text-slate-100">
                {card.value}
              </span>
              {card.hasWarning && (
                <span className="flex h-3 w-3 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                </span>
              )}
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              {card.label}
            </span>
          </div>

          <div className={`p-3 rounded-lg ${card.bg} ${card.text} z-10`}>
            {card.icon}
          </div>
        </div>
      ))}
    </div>
  )
}

export default StatCards
