import { useEffect, useState, useRef } from 'react'
import $ from 'jquery'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  PieChart, Pie, Cell, ResponsiveContainer, LineChart, Line, Legend
} from 'recharts'
import { history as historyApi } from '../api'

const PIE_COLORS = ['#10b981', '#ef4444']

function StatCard({ label, value, sub, color = 'brand' }) {
  const valRef = useRef(null)
  const numericValue = parseFloat(value)

  useEffect(() => {
    if (!valRef.current || isNaN(numericValue)) return
    const isFloat = String(value).includes('.')
    const $el = $(valRef.current)
    $el.prop('counter', 0).animate(
      { counter: numericValue },
      {
        duration: 1000,
        easing: 'swing',
        step(now) {
          $el.text(isFloat ? now.toFixed(1) : Math.ceil(now).toLocaleString('ru'))
        },
        complete() { $el.text(value) },
      }
    )
  }, [value])

  const colorMap = {
    brand:   'text-brand-400 bg-brand-950/60 border-brand-800/40',
    green:   'text-emerald-400 bg-emerald-950/60 border-emerald-800/40',
    red:     'text-red-400 bg-red-950/60 border-red-800/40',
    yellow:  'text-yellow-400 bg-yellow-950/60 border-yellow-800/40',
  }

  return (
    <div className={`card-hover p-6 border rounded-2xl ${colorMap[color]}`}>
      <p className="text-xs font-semibold uppercase tracking-wider opacity-70 mb-3">{label}</p>
      <p ref={valRef} className="text-4xl font-extrabold">{value}</p>
      {sub && <p className="text-xs opacity-60 mt-1">{sub}</p>}
    </div>
  )
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-slate-800 border border-slate-700 rounded-xl px-4 py-2.5 text-xs shadow-xl">
      <p className="text-slate-400 mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }} className="font-semibold">{p.name}: {p.value}</p>
      ))}
    </div>
  )
}

export default function DashboardPage() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    historyApi.dashboard()
      .then(({ data }) => setStats(data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  if (loading) return (
    <div className="grid grid-cols-4 gap-4 animate-pulse">
      {Array(4).fill(0).map((_, i) => <div key={i} className="shimmer h-32 rounded-2xl" />)}
    </div>
  )

  if (!stats) return <p className="text-slate-500 text-center py-20">Нет данных</p>

  const pieData = [
    { name: 'Одобрено', value: stats.approved },
    { name: 'Отказано', value: stats.rejected },
  ]

  const approvalRate = (stats.approval_rate * 100).toFixed(1)

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h1 className="section-title mb-1">Дашборд</h1>
        <p className="text-slate-500 text-sm">Статистика по всем заявкам</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Всего заявок" value={stats.total.toLocaleString('ru')} color="brand" />
        <StatCard label="Одобрено" value={stats.approved.toLocaleString('ru')} sub={`${approvalRate}% от общего`} color="green" />
        <StatCard label="Отказано" value={stats.rejected.toLocaleString('ru')} color="red" />
        <StatCard label="Средний балл" value={`${stats.avg_score.toFixed(1)}`} sub="из 100" color="yellow" />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Pie */}
        <div className="card p-6">
          <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-4">Решения</h3>
          {stats.total === 0 ? (
            <p className="text-slate-600 text-sm text-center py-10">Нет данных</p>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" outerRadius={80}
                  dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  labelLine={false}>
                  {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i]} />)}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Score distribution */}
        <div className="card p-6 col-span-2">
          <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-4">Распределение баллов</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={stats.score_distribution} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="range" tick={{ fill: '#64748b', fontSize: 10 }} />
              <YAxis tick={{ fill: '#64748b', fontSize: 10 }} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="count" name="Заявок" fill="#6366f1" radius={[4, 4, 0, 0]}
                style={{ filter: 'drop-shadow(0 0 4px #6366f166)' }} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Daily chart */}
      {stats.daily_counts.length > 0 && (
        <div className="card p-6">
          <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-4">Динамика заявок (дней)</h3>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={[...stats.daily_counts].reverse()} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 10 }} />
              <YAxis tick={{ fill: '#64748b', fontSize: 10 }} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: 12, color: '#64748b' }} />
              <Line type="monotone" dataKey="total" name="Всего" stroke="#6366f1" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="approved" name="Одобрено" stroke="#10b981" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Avg loan */}
      <div className="card p-5 flex items-center gap-4">
        <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center text-lg">💰</div>
        <div>
          <p className="text-xs text-slate-500 uppercase tracking-wider">Средняя сумма кредита</p>
          <p className="text-xl font-bold text-white">{stats.avg_loan_amount.toLocaleString('ru')} ₽</p>
        </div>
      </div>
    </div>
  )
}
