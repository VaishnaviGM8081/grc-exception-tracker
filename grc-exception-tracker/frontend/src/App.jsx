import React, { useState, useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar'
import Dashboard from './pages/Dashboard'
import ExceptionList from './pages/ExceptionList'
import AlertsPage from './pages/AlertsPage'
import AuditReport from './pages/AuditReport'

function App() {
  // Theme management (default to dark mode for premium look)
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('theme') || 'dark'
  })

  useEffect(() => {
    const root = window.document.documentElement
    if (theme === 'dark') {
      root.classList.add('dark')
    } else {
      root.classList.remove('dark')
    }
    localStorage.setItem('theme', theme)
  }, [theme])

  const toggleTheme = () => {
    setTheme(prev => (prev === 'dark' ? 'light' : 'dark'))
  }

  return (
    <Router>
      <div className="min-h-screen bg-slate-50 dark:bg-bg-dark text-slate-800 dark:text-slate-100 transition-colors duration-200">
        <Navbar theme={theme} toggleTheme={toggleTheme} />
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/exceptions" element={<ExceptionList />} />
            <Route path="/alerts" element={<AlertsPage />} />
            <Route path="/audit" element={<AuditReport />} />
          </Routes>
        </main>
      </div>
    </Router>
  )
}

export default App
