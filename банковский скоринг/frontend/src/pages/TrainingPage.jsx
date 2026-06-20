import { useState, useEffect, useRef } from 'react'
import $ from 'jquery'
import toast from 'react-hot-toast'
import { training as trainingApi } from '../api'

const MODEL_LABELS = {
  gradient_boosting: 'Градиентный бустинг',
  logistic_regression: 'Логистическая регрессия',
}

function MetricCard({ label, value, desc, color = '#6366f1' }) {
  const ref = useRef(null)
  useEffect(() => {
    if (!ref.current) return
    const num = parseFloat(value)
    if (isNaN(num)) return
    $(ref.current).prop('counter', 0).animate(
      { counter: num },
      {
        duration: 800,
        easing: 'swing',
        step(now) { $(ref.current).text(now.toFixed(4)) },
        complete() { $(ref.current).text(value) },
      }
    )
  }, [value])
  return (
    <div className="card p-5 text-center">
      <p className="text-xs text-slate-500 uppercase tracking-wider mb-2">{label}</p>
      <p ref={ref} className="text-3xl font-extrabold" style={{ color }}>{value}</p>
      {desc && <p className="text-xs text-slate-600 mt-1">{desc}</p>}
    </div>
  )
}

function ConfusionMatrix({ cm }) {
  if (!cm?.length) return null
  const labels = ['Отказ', 'Одобрено']
  return (
    <div>
      <p className="text-xs text-slate-500 uppercase tracking-wider mb-3">Матрица ошибок</p>
      <div className="grid grid-cols-2 gap-1 max-w-xs">
        {cm.map((row, i) =>
          row.map((val, j) => (
            <div key={`${i}-${j}`}
              className={`rounded-xl p-4 text-center ${i === j ? 'bg-brand-900/50 border border-brand-700/40' : 'bg-slate-800/50 border border-slate-700/40'}`}>
              <p className="text-2xl font-bold text-white">{val}</p>
              <p className="text-xs text-slate-500 mt-1">
                {i === 0 && j === 0 && 'TN'}
                {i === 0 && j === 1 && 'FP'}
                {i === 1 && j === 0 && 'FN'}
                {i === 1 && j === 1 && 'TP'}
              </p>
              <p className="text-xs text-slate-600">Реал: {labels[i]}</p>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

export default function TrainingPage() {
  const [file, setFile] = useState(null)
  const [modelType, setModelType] = useState('gradient_boosting')
  const [loading, setLoading] = useState(false)
  const [metrics, setMetrics] = useState(null)
  const [models, setModels] = useState([])
  const [active, setActive] = useState(null)
  const metricsRef = useRef(null)
  const dropRef = useRef(null)

  const loadModels = async () => {
    try {
      const [mRes, aRes] = await Promise.all([trainingApi.models(), trainingApi.active()])
      setModels(mRes.data)
      setActive(aRes.data)
    } catch {}
  }

  useEffect(() => { loadModels() }, [])

  // jQuery drag-and-drop highlight
  useEffect(() => {
    if (!dropRef.current) return
    const $drop = $(dropRef.current)
    $drop
      .on('dragover', e => { e.preventDefault(); $drop.addClass('border-brand-500 bg-brand-950/30') })
      .on('dragleave', () => $drop.removeClass('border-brand-500 bg-brand-950/30'))
      .on('drop', e => {
        e.preventDefault()
        $drop.removeClass('border-brand-500 bg-brand-950/30')
        const f = e.originalEvent.dataTransfer?.files?.[0]
        if (f?.name.endsWith('.csv')) setFile(f)
        else toast.error('Только CSV файлы')
      })
    return () => $drop.off('dragover dragleave drop')
  }, [])

  const handleTrain = async () => {
    if (!file) { toast.error('Выберите CSV файл'); return }
    setLoading(true)
    setMetrics(null)
    try {
      const { data } = await trainingApi.train(file, modelType)
      setMetrics(data.metrics)
      toast.success(`Модель обучена! ROC-AUC: ${data.metrics.roc_auc}`)
      await loadModels()
      setTimeout(() => {
        if (metricsRef.current) {
          $(metricsRef.current).hide().fadeIn(600)
        }
      }, 50)
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Ошибка обучения')
    } finally {
      setLoading(false)
    }
  }

  const handleActivate = async (version, mType) => {
    try {
      await trainingApi.activate(version, mType)
      toast.success('Модель активирована')
      await loadModels()
    } catch { toast.error('Ошибка') }
  }

  const csvColumns = [
    'age', 'income', 'work_experience', 'loan_amount', 'loan_term',
    'has_other_loans', 'overdue_count', 'loan_purpose', 'employment_type',
    'education', 'marital_status', 'dependents', 'target'
  ]

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-fade-in">
      <div>
        <h1 className="section-title mb-1">Обучение модели</h1>
        <p className="text-slate-500 text-sm">Загрузите исторический датасет и обучите новую версию</p>
      </div>

      {/* Active model status */}
      {active?.active && (
        <div className="card p-5 flex items-center gap-4 border-brand-800/40">
          <div className="w-2.5 h-2.5 rounded-full bg-brand-500 animate-pulse-slow" />
          <div>
            <p className="text-sm font-semibold text-white">
              Активная модель: <span className="text-brand-400">{MODEL_LABELS[active.model_type]}</span>
            </p>
            <p className="text-xs text-slate-500">
              v{active.version} · ROC-AUC {active.metrics?.roc_auc} · {active.rows_trained?.toLocaleString('ru')} строк
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Upload & train */}
        <div className="space-y-5">
          <div className="card p-6">
            <h2 className="font-semibold text-white mb-4">Загрузка датасета</h2>

            {/* Drop zone */}
            <div ref={dropRef}
              className="border-2 border-dashed border-slate-700 rounded-xl p-8 text-center cursor-pointer transition-all duration-200 mb-4"
              onClick={() => document.getElementById('csvInput').click()}>
              <input id="csvInput" type="file" accept=".csv" className="hidden"
                onChange={e => setFile(e.target.files?.[0] || null)} />
              {file ? (
                <div>
                  <p className="text-2xl mb-2">📄</p>
                  <p className="text-white font-medium">{file.name}</p>
                  <p className="text-slate-500 text-xs mt-1">{(file.size / 1024).toFixed(1)} KB</p>
                </div>
              ) : (
                <div>
                  <p className="text-3xl mb-3">📂</p>
                  <p className="text-slate-400 font-medium">Перетащите CSV или нажмите</p>
                  <p className="text-slate-600 text-xs mt-1">Минимум 50 строк</p>
                </div>
              )}
            </div>

            {/* Model type */}
            <div className="mb-5">
              <label className="label">Тип модели</label>
              <div className="grid grid-cols-2 gap-2">
                {['gradient_boosting', 'logistic_regression'].map(m => (
                  <button key={m} onClick={() => setModelType(m)}
                    className={`px-4 py-3 rounded-xl border text-sm font-medium transition-all ${
                      modelType === m
                        ? 'bg-brand-600/20 border-brand-500/50 text-brand-300'
                        : 'bg-slate-800/50 border-slate-700/50 text-slate-400 hover:border-slate-600'
                    }`}>
                    {m === 'gradient_boosting' ? '🚀 Бустинг' : '📐 Логрег'}
                    <br/><span className="text-xs opacity-70">{MODEL_LABELS[m]}</span>
                  </button>
                ))}
              </div>
            </div>

            <button onClick={handleTrain} disabled={loading || !file} className="btn-primary w-full">
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Обучаем модель...
                </span>
              ) : '🧠 Обучить модель'}
            </button>
          </div>

          {/* CSV format */}
          <div className="card p-5">
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Формат CSV</h3>
            <div className="flex flex-wrap gap-1.5">
              {csvColumns.map(c => (
                <span key={c} className={`tag font-mono text-xs ${
                  c === 'target'
                    ? 'bg-brand-900/50 text-brand-400 border border-brand-700/40'
                    : 'bg-slate-800 text-slate-400 border border-slate-700/50'
                }`}>{c}</span>
              ))}
            </div>
            <p className="text-xs text-slate-600 mt-3">
              target: 1 = одобрено, 0 = отказано
            </p>
            <a href="/api/health" className="text-xs text-brand-500 hover:text-brand-400 mt-1 block"
               onClick={e => {
                 e.preventDefault()
                 // Download synthetic CSV from backend (show hint)
                 toast('Используйте generate_dataset.py для генерации данных', { icon: '💡' })
               }}>
              ↓ Как получить тестовый датасет?
            </a>
          </div>
        </div>

        {/* Metrics */}
        <div className="space-y-5">
          {metrics && (
            <div ref={metricsRef} className="space-y-4">
              <h2 className="font-semibold text-white">Метрики модели</h2>
              <div className="grid grid-cols-2 gap-3">
                <MetricCard label="Accuracy" value={metrics.accuracy} color="#6366f1" />
                <MetricCard label="ROC-AUC" value={metrics.roc_auc} color="#10b981" />
                <MetricCard label="Precision" value={metrics.precision} color="#f59e0b" />
                <MetricCard label="Recall" value={metrics.recall} color="#8b5cf6" />
              </div>
              <div className="card p-5">
                <ConfusionMatrix cm={metrics.confusion_matrix} />
                <div className="mt-4 pt-4 border-t border-slate-800 text-xs text-slate-500 flex gap-4">
                  <span>Train: {metrics.train_size?.toLocaleString('ru')} строк</span>
                  <span>Test: {metrics.test_size?.toLocaleString('ru')} строк</span>
                  <span>Одобрений: {(metrics.approval_rate * 100).toFixed(1)}%</span>
                </div>
              </div>
            </div>
          )}

          {/* Model versions */}
          {models.length > 0 && (
            <div className="card p-5">
              <h3 className="font-semibold text-white mb-4">Версии моделей</h3>
              <div className="space-y-2">
                {models.map(m => (
                  <div key={m.version}
                    className={`flex items-center justify-between p-3 rounded-xl border text-sm ${
                      m.active
                        ? 'bg-brand-950/50 border-brand-700/40'
                        : 'bg-slate-800/30 border-slate-700/30'
                    }`}>
                    <div>
                      <div className="flex items-center gap-2">
                        {m.active && <span className="w-1.5 h-1.5 rounded-full bg-brand-500" />}
                        <span className="font-medium text-white">{MODEL_LABELS[m.model_type]}</span>
                        {m.active && <span className="tag bg-brand-900/50 text-brand-400 border border-brand-700/30 text-xs">Активна</span>}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        AUC: {m.metrics?.roc_auc} · {m.rows_trained?.toLocaleString('ru')} строк · {m.version}
                      </p>
                    </div>
                    {!m.active && (
                      <button onClick={() => handleActivate(m.version, m.model_type)}
                        className="btn-secondary text-xs px-3 py-1.5">
                        Активировать
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
