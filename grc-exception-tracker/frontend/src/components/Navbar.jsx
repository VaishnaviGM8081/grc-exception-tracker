import React from 'react'
import { NavLink } from 'react-router-dom'

function Navbar({ theme, toggleTheme }) {
  const getLinkClass = ({ isActive }) =>
    `px-3 py-2 rounded-lg text-sm font-semibold transition-all duration-150 flex items-center gap-2 ${
      isActive
        ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20'
        : 'text-slate-600 hover:text-indigo-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-indigo-400 dark:hover:bg-slate-800'
    }`

  return (
    <nav className="sticky top-0 z-40 bg-white/80 dark:bg-[#1a1d27]/80 backdrop-blur-md border-b border-slate-200 dark:border-border transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Brand Header */}
          <div className="flex items-center gap-3">
            <span className="text-2xl text-indigo-600 dark:text-indigo-400 animate-pulse">🛡️</span>
            <div>
              <span className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-indigo-600 to-violet-500 dark:from-indigo-400 dark:to-violet-400 bg-clip-text text-transparent">
                GRC Guard
              </span>
              <span className="hidden sm:inline text-xs block text-slate-400 dark:text-slate-500 font-medium">
                Exception & Waiver Portal
              </span>
            </div>
          </div>

          {/* Navigation Links */}
          <div className="hidden md:flex items-center gap-2">
            <NavLink to="/" getLinkClass={getLinkClass}>
              Dashboard
            </NavLink>
            <NavLink to="/exceptions" getLinkClass={getLinkClass}>
              Waiver Registry
            </NavLink>
            <NavLink to="/alerts" getLinkClass={getLinkClass}>
              Alerts & Escalations
            </NavLink>
            <NavLink to="/audit" getLinkClass={getLinkClass}>
              Audit Report
            </NavLink>
          </div>

          {/* Right Actions: Theme Toggle & Responsive Menu */}
          <div className="flex items-center gap-3">
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-850 dark:hover:bg-slate-800 border border-slate-200 dark:border-border text-slate-600 dark:text-slate-350 transition-all"
              aria-label="Toggle Theme"
              id="theme-toggle"
            >
              {theme === 'dark' ? (
                // Sun Icon
                <svg className="w-5 h-5 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 9H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m12.728 0l-.707-.707M6.343 6.343l-.707-.707m2.828 9.9a5 5 0 117.072 0l-7.072-7.072z" />
                </svg>
              ) : (
                // Moon Icon
                <svg className="w-5 h-5 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                </svg>
              )}
            </button>
          </div>
        </div>
        
        {/* Mobile menu (always loaded, layout responsive) */}
        <div className="md:hidden flex items-center justify-around py-2 border-t border-slate-200 dark:border-border">
          <NavLink to="/" className={({ isActive }) => `text-xs font-semibold ${isActive ? 'text-indigo-500' : 'text-slate-550 dark:text-slate-400'}`}>
            Dashboard
          </NavLink>
          <NavLink to="/exceptions" className={({ isActive }) => `text-xs font-semibold ${isActive ? 'text-indigo-500' : 'text-slate-550 dark:text-slate-400'}`}>
            Registry
          </NavLink>
          <NavLink to="/alerts" className={({ isActive }) => `text-xs font-semibold ${isActive ? 'text-indigo-500' : 'text-slate-550 dark:text-slate-400'}`}>
            Alerts
          </NavLink>
          <NavLink to="/audit" className={({ isActive }) => `text-xs font-semibold ${isActive ? 'text-indigo-500' : 'text-slate-550 dark:text-slate-400'}`}>
            Audit
          </NavLink>
        </div>
      </div>
    </nav>
  )
}

export default Navbar
