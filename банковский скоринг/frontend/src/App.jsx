import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import ScoringPage from './pages/ScoringPage'
import TrainingPage from './pages/TrainingPage'
import DashboardPage from './pages/DashboardPage'
import HistoryPage from './pages/HistoryPage'

function NavItem({ to, icon, label }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
    >
      <span className="mr-1.5">{icon}</span>{label}
    </NavLink>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          style: { background: '#1e293b', color: '#f1f5f9', border: '1px solid #334155' },
          success: { iconTheme: { primary: '#10b981', secondary: '#f1f5f9' } },
          error:   { iconTheme: { primary: '#ef4444', secondary: '#f1f5f9' } },
        }}
      />

      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-slate-800/60 bg-slate-950/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center shadow-lg shadow-brand-900/40">
              <svg viewBox="0 0 24 24" className="w-4.5 h-4.5 text-white fill-current" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
              </svg>
            </div>
            <div>
              <span className="font-bold text-white text-lg tracking-tight">CreditScore</span>
              <span className="ml-2 tag bg-brand-950/60 text-brand-400 border border-brand-800/40">AI</span>
            </div>
          </div>

          <nav className="flex items-center gap-1">
            <NavItem to="/"          icon="📋" label="Скоринг" />
            <NavItem to="/dashboard" icon="📊" label="Дашборд" />
            <NavItem to="/history"   icon="🕐" label="История" />
            <NavItem to="/training"  icon="🧠" label="Обучение" />
          </nav>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        <Routes>
          <Route path="/"          element={<ScoringPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/history"   element={<HistoryPage />} />
          <Route path="/training"  element={<TrainingPage />} />
        </Routes>
      </main>

      <footer className="border-t border-slate-800/40 mt-16 py-6 text-center text-slate-600 text-xs">
        CreditScore AI — Система кредитного скоринга на основе машинного обучения
      </footer>
    </BrowserRouter>
  )
}
