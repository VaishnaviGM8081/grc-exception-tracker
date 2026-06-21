import React, { useState } from 'react'
import ExceptionTable from '../components/ExceptionTable'
import DetailPanel from '../components/DetailPanel'

function ExceptionList() {
  const [status, setStatus] = useState("")
  const [riskLevel, setRiskLevel] = useState("")
  const [exceptionType, setExceptionType] = useState("")
  const [department, setDepartment] = useState("")
  const [search, setSearch] = useState("")
  const [anomalyOnly, setAnomalyOnly] = useState(false)
  const [selectedExceptionId, setSelectedExceptionId] = useState(null)

  const handleClearFilters = () => {
    setStatus("")
    setRiskLevel("")
    setExceptionType("")
    setDepartment("")
    setSearch("")
    setAnomalyOnly(false)
  }

  // Combine filters for the table API
  const filters = {
    status,
    risk_level: riskLevel,
    exception_type: exceptionType,
    department,
    search,
    anomaly_only: anomalyOnly ? 'true' : 'false'
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Title Header */}
      <div>
        <h1 className="text-2xl font-black text-slate-800 dark:text-slate-100 tracking-tight">
          Exception & Waiver Registry
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Search, filter, and inspect security policy waivers granted across the enterprise GRC portfolio.
        </p>
      </div>

      {/* Modern Filter Bar */}
      <div className="bg-white dark:bg-surface border border-slate-200 dark:border-border rounded-xl p-5 shadow-sm flex flex-col gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          
          {/* Dropdown 1: Status */}
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="bg-slate-50 dark:bg-bg-dark border border-slate-200 dark:border-border text-xs rounded-lg p-2.5 outline-none focus:border-indigo-500 transition-all font-semibold"
            >
              <option value="">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Pending">Pending</option>
              <option value="Expired">Expired</option>
              <option value="Revoked">Revoked</option>
            </select>
          </div>

          {/* Dropdown 2: Risk Level */}
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Risk Profile</label>
            <select
              value={riskLevel}
              onChange={(e) => setRiskLevel(e.target.value)}
              className="bg-slate-50 dark:bg-bg-dark border border-slate-200 dark:border-border text-xs rounded-lg p-2.5 outline-none focus:border-indigo-500 transition-all font-semibold"
            >
              <option value="">All Risk Levels</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>

          {/* Dropdown 3: Exception Type */}
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Exception Type</label>
            <select
              value={exceptionType}
              onChange={(e) => setExceptionType(e.target.value)}
              className="bg-slate-50 dark:bg-bg-dark border border-slate-200 dark:border-border text-xs rounded-lg p-2.5 outline-none focus:border-indigo-500 transition-all font-semibold"
            >
              <option value="">All Exception Types</option>
              <option value="Admin/Root access">Admin/Root Access</option>
              <option value="Firewall rule">Firewall Rule Exception</option>
              <option value="Encryption waiver">Encryption Waiver</option>
              <option value="Data access">Data Access Exception</option>
              <option value="Dev environment">Development Environment Exception</option>
            </select>
          </div>

          {/* Dropdown 4: Department */}
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Department</label>
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="bg-slate-50 dark:bg-bg-dark border border-slate-200 dark:border-border text-xs rounded-lg p-2.5 outline-none focus:border-indigo-500 transition-all font-semibold"
            >
              <option value="">All Departments</option>
              <option value="Engineering">Engineering</option>
              <option value="Finance">Finance</option>
              <option value="HR">HR</option>
              <option value="IT Security">IT Security</option>
              <option value="Sales">Sales</option>
              <option value="Legal">Legal</option>
              <option value="Operations">Operations</option>
              <option value="Marketing">Marketing</option>
            </select>
          </div>

        </div>

        {/* Text search & checkboxes row */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 border-t border-slate-100 dark:border-border/30 pt-4">
          {/* Text Search Input */}
          <div className="relative flex-1 max-w-md">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400 dark:text-slate-500 pointer-events-none text-xs">
              🔍
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by policy standard, owner account, justifications..."
              className="w-full bg-slate-50 dark:bg-bg-dark border border-slate-200 dark:border-border rounded-lg pl-9 pr-4 py-2 text-xs outline-none focus:border-indigo-500 transition-all font-semibold"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600 text-xs"
              >
                ✕
              </button>
            )}
          </div>

          <div className="flex items-center gap-4">
            {/* Toggle checkbox */}
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={anomalyOnly}
                onChange={(e) => setAnomalyOnly(e.target.checked)}
                className="w-4.5 h-4.5 accent-indigo-600 rounded border-slate-300 focus:ring-indigo-500 dark:bg-bg-dark dark:border-border"
              />
              <span className="text-xs font-bold text-slate-600 dark:text-slate-350">
                Show anomalies only
              </span>
            </label>

            {/* Clear filters */}
            {(status || riskLevel || exceptionType || department || search || anomalyOnly) && (
              <button
                onClick={handleClearFilters}
                className="text-xs font-bold text-indigo-550 dark:text-indigo-400 hover:underline"
              >
                Clear all filters
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Waiver Registry Table */}
      <ExceptionTable
        filters={filters}
        pageSize={15}
        onRowClick={(id) => setSelectedExceptionId(id)}
      />

      {/* Details Slide Over Panel */}
      {selectedExceptionId && (
        <DetailPanel
          exceptionId={selectedExceptionId}
          onClose={() => setSelectedExceptionId(null)}
        />
      )}
    </div>
  )
}

export default ExceptionList
