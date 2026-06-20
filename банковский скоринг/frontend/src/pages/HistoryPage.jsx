import { useEffect, useState, useRef } from 'react'
import $ from 'jquery'
import { scoring as scoringApi } from '../api'

const PURPOSE_MAP = {
  mortgage: '🏠 Ипотека', car: '🚗 Авто', consumer: '🛒 Потреб.',
  business: '💼 Бизнес', education: '🎓 Образование', refinancing: '🔄 Рефинан.',
}

function DecisionBadge({ decision }) {
  return (
    <span className={`tag font-semibold ${
      decision === 'approved'
        ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25'
        : 'bg-red-500/15 text-red-400 border border-red-500/25'
    }`}>
      {decision === 'approved' ? '✓ Одобрено' : '✗ Отказано'}
    </span>
  )
}

export default function HistoryPage() {
  const [apps, setApps] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(0)
  const [selected, setSelected] = useState(null)
  const tableRef = useRef(null)
  const LIMIT = 15

  useEffect(() => {
    setLoading(true)
    scoringApi.applications(LIMIT, page * LIMIT)
      .then(({ data }) => {
        setApps(data)
        // jQuery: fade in rows
        if (tableRef.current) {
          $(tableRef.current).find('tr').css('opacity', 0).each(function (i) {
            $(this).delay(i * 40).animate({ opacity: 1 }, 250)
          })
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [page])

  const openDetail = async (id) => {
    try {
      const { data } = await scoringApi.application(id)
      setSelected(data)
    } catch {}
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="section-title mb-1">История заявок</h1>
        <p className="text-slate-500 text-sm">Все поданные заявки и решения модели</p>
      </div>

      {loading ? (
        <div className="space-y-2">
          {Array(8).fill(0).map((_, i) => <div key={i} className="shimmer h-12 rounded-xl" />)}
        </div>
      ) : apps.length === 0 ? (
        <div className="card p-16 text-center">
          <p className="text-4xl mb-3">📋</p>
          <p className="text-slate-400 font-medium">Заявок пока нет</p>
          <p className="text-slate-600 text-sm mt-1">Подайте первую заявку на странице Скоринга</p>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-sm" ref={tableRef}>
            <thead>
              <tr className="border-b border-slate-800 text-slate-500 text-xs uppercase tracking-wider">
                <th className="text-left px-5 py-3">№</th>
                <th className="text-left px-3 py-3">Дата</th>
                <th className="text-left px-3 py-3">Возраст</th>
                <th className="text-left px-3 py-3">Доход</th>
                <th className="text-left px-3 py-3">Сумма</th>
                <th className="text-left px-3 py-3">Цель</th>
                <th className="text-left px-3 py-3">Балл</th>
                <th className="text-left px-3 py-3">Решение</th>
              </tr>
            </thead>
            <tbody>
              {apps.map(app => (
                <tr key={app.id}
                  className="border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors cursor-pointer"
                  onClick={() => openDetail(app.id)}>
                  <td className="px-5 py-3 font-mono text-slate-500">#{app.id}</td>
                  <td className="px-3 py-3 text-slate-400 whitespace-nowrap">
                    {new Date(app.created_at).toLocaleDateString('ru', { day: '2-digit', month: '2-digit', year: '2-digit' })}
                  </td>
                  <td className="px-3 py-3 text-slate-300">{app.age}</td>
                  <td className="px-3 py-3 text-slate-300">{app.income?.toLocaleString('ru')} ₽</td>
                  <td className="px-3 py-3 text-slate-300">{app.loan_amount?.toLocaleString('ru')} ₽</td>
                  <td className="px-3 py-3 text-slate-400">{PURPOSE_MAP[app.loan_purpose] ?? app.loan_purpose}</td>
                  <td className="px-3 py-3">
                    <span className={`font-bold font-mono ${app.score >= 50 ? 'text-emerald-400' : 'text-red-400'}`}>
                      {app.score}
                    </span>
                  </td>
                  <td className="px-3 py-3"><DecisionBadge decision={app.decision} /></td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Pagination */}
          <div className="flex items-center justify-between px-5 py-3 border-t border-slate-800 text-sm text-slate-500">
            <span>Страница {page + 1}</span>
            <div className="flex gap-2">
              <button onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0}
                className="btn-secondary text-xs px-3 py-1.5 disabled:opacity-30">← Пред.</button>
              <button onClick={() => setPage(p => p + 1)} disabled={apps.length < LIMIT}
                className="btn-secondary text-xs px-3 py-1.5 disabled:opacity-30">След. →</button>
            </div>
          </div>
        </div>
      )}

      {/* Detail modal */}
      {selected && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setSelected(null)}>
          <div className="card max-w-lg w-full p-7 animate-slide-up" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-start mb-5">
              <div>
                <h3 className="text-lg font-bold text-white">Заявка #{selected.id}</h3>
                <p className="text-xs text-slate-500">{new Date(selected.created_at).toLocaleString('ru')}</p>
              </div>
              <button onClick={() => setSelected(null)} className="text-slate-600 hover:text-white text-xl leading-none">×</button>
            </div>

            <div className="text-center mb-5">
              <DecisionBadge decision={selected.decision} />
              <div className="text-3xl font-extrabold mt-2 font-mono" style={{
                color: selected.decision === 'approved' ? '#10b981' : '#ef4444'
              }}>{selected.score}<span className="text-lg text-slate-500">/100</span></div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm mb-5">
              {[
                ['Возраст', `${selected.age} лет`],
                ['Доход', `${selected.income?.toLocaleString('ru')} ₽`],
                ['Сумма', `${selected.loan_amount?.toLocaleString('ru')} ₽`],
                ['Срок', `${selected.loan_term} мес.`],
                ['Просрочки', selected.overdue_count],
                ['Вероятность', `${(selected.probability * 100).toFixed(1)}%`],
              ].map(([k, v]) => (
                <div key={k} className="bg-slate-800/40 rounded-lg px-3 py-2">
                  <span className="text-slate-500 text-xs block">{k}</span>
                  <span className="text-white font-medium">{v}</span>
                </div>
              ))}
            </div>

            {selected.explanation?.length > 0 && (
              <div>
                <p className="text-xs text-slate-500 uppercase tracking-wider mb-3">Факторы</p>
                <div className="space-y-1.5">
                  {selected.explanation.slice(0, 5).map((f, i) => (
                    <div key={i} className="flex justify-between text-xs">
                      <span className="text-slate-400">{f.label}</span>
                      <span className={f.direction === 'positive' ? 'text-emerald-400' : 'text-red-400'}>
                        {f.direction === 'positive' ? '+' : ''}{f.impact.toFixed(3)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
