import { useState, useEffect, useRef } from 'react'
import $ from 'jquery'
import toast from 'react-hot-toast'
import { scoring } from '../api'
import ScoreGauge from '../components/ScoreGauge'
import ExplanationChart from '../components/ExplanationChart'
import { InputField, SelectField } from '../components/FormField'

const DEFAULTS = {
  age: 32, income: 80000, work_experience: 8, loan_amount: 500000,
  loan_term: 36, has_other_loans: false, overdue_count: 0,
  loan_purpose: 'consumer', employment_type: 'employed',
  education: 'bachelor', marital_status: 'married', dependents: 0,
}

const STEPS = [
  { id: 1, title: 'Личные данные',    fields: ['age','marital_status','dependents','education'] },
  { id: 2, title: 'Финансы',          fields: ['income','employment_type','has_other_loans','overdue_count'] },
  { id: 3, title: 'Параметры кредита',fields: ['loan_amount','loan_term','loan_purpose'] },
]

export default function ScoringPage() {
  const [step, setStep] = useState(1)
  const [form, setForm] = useState(DEFAULTS)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const resultRef = useRef(null)
  const formRef = useRef(null)

  const set = (field, val) => setForm(f => ({ ...f, [field]: val }))
  const num = (field, val) => set(field, Number(val))

  const handleSubmit = async () => {
    setLoading(true)
    try {
      const { data } = await scoring.predict({ ...form, has_other_loans: Boolean(form.has_other_loans) })
      setResult(data)
      // jQuery: scroll and animate result
      setTimeout(() => {
        if (resultRef.current) {
          $('html, body').animate({ scrollTop: $(resultRef.current).offset()?.top - 100 }, 600)
          $(resultRef.current).hide().fadeIn(500)
        }
      }, 100)
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Ошибка сервера')
    } finally {
      setLoading(false)
    }
  }

  const nextStep = () => {
    if (formRef.current) {
      $(formRef.current).css({ opacity: 1 }).animate({ opacity: 0 }, 150, () => {
        setStep(s => Math.min(s + 1, 3))
        $(formRef.current).animate({ opacity: 1 }, 250)
      })
    } else setStep(s => Math.min(s + 1, 3))
  }

  const prevStep = () => {
    if (formRef.current) {
      $(formRef.current).animate({ opacity: 0 }, 150, () => {
        setStep(s => Math.max(s - 1, 1))
        $(formRef.current).animate({ opacity: 1 }, 250)
      })
    } else setStep(s => Math.max(s - 1, 1))
  }

  const resetForm = () => {
    setResult(null)
    setStep(1)
    setForm(DEFAULTS)
    $('html, body').animate({ scrollTop: 0 }, 400)
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in">
      {/* Hero */}
      <div className="text-center space-y-2 py-4">
        <h1 className="text-4xl font-extrabold tracking-tight text-white">
          Кредитный <span className="text-brand-400">скоринг</span>
        </h1>
        <p className="text-slate-400 text-lg max-w-xl mx-auto">
          Заполните заявку — ИИ-модель оценит кредитоспособность и объяснит решение
        </p>
      </div>

      {/* Step indicator */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-6">
          {STEPS.map((s, i) => (
            <div key={s.id} className="flex items-center gap-3 flex-1">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 ${
                step === s.id ? 'bg-brand-600 text-white shadow-lg shadow-brand-900/40 scale-110'
                : step > s.id ? 'bg-brand-900 text-brand-400 border border-brand-700'
                : 'bg-slate-800 text-slate-500 border border-slate-700'
              }`}>
                {step > s.id ? '✓' : s.id}
              </div>
              <span className={`text-sm font-medium hidden sm:block ${step === s.id ? 'text-white' : 'text-slate-500'}`}>
                {s.title}
              </span>
              {i < STEPS.length - 1 && (
                <div className={`flex-1 h-px mx-2 transition-colors duration-300 ${
                  step > s.id ? 'bg-brand-700' : 'bg-slate-800'
                }`} />
              )}
            </div>
          ))}
        </div>

        {/* Form steps */}
        <div ref={formRef}>
          {step === 1 && (
            <div className="grid grid-cols-2 gap-5 animate-slide-up">
              <InputField label="Возраст" type="number" min={18} max={80}
                value={form.age} onChange={e => num('age', e.target.value)} />
              <SelectField label="Семейное положение"
                value={form.marital_status} onChange={e => set('marital_status', e.target.value)}
                options={[
                  { value: 'single',   label: 'Холост / Не замужем' },
                  { value: 'married',  label: 'Женат / Замужем' },
                  { value: 'divorced', label: 'Разведён(а)' },
                  { value: 'widowed',  label: 'Вдовец / Вдова' },
                ]} />
              <InputField label="Количество иждивенцев" type="number" min={0} max={10}
                value={form.dependents} onChange={e => num('dependents', e.target.value)} />
              <SelectField label="Образование"
                value={form.education} onChange={e => set('education', e.target.value)}
                options={[
                  { value: 'secondary',  label: 'Среднее' },
                  { value: 'vocational', label: 'Среднее специальное' },
                  { value: 'bachelor',   label: 'Бакалавр' },
                  { value: 'master',     label: 'Магистр' },
                  { value: 'phd',        label: 'Доктор наук' },
                ]} />
            </div>
          )}

          {step === 2 && (
            <div className="grid grid-cols-2 gap-5 animate-slide-up">
              <InputField label="Ежемесячный доход (₽)" type="number" min={5000}
                value={form.income} onChange={e => num('income', e.target.value)} />
              <SelectField label="Тип занятости"
                value={form.employment_type} onChange={e => set('employment_type', e.target.value)}
                options={[
                  { value: 'employed',      label: 'Работник по найму' },
                  { value: 'self_employed', label: 'Самозанятый' },
                  { value: 'business_owner',label: 'Владелец бизнеса' },
                  { value: 'pensioner',     label: 'Пенсионер' },
                  { value: 'unemployed',    label: 'Безработный' },
                ]} />
              <SelectField label="Есть другие кредиты?"
                value={form.has_other_loans ? '1' : '0'} onChange={e => set('has_other_loans', e.target.value === '1')}
                options={[
                  { value: '0', label: 'Нет' },
                  { value: '1', label: 'Да' },
                ]} />
              <InputField label="Количество просрочек" type="number" min={0} max={50}
                value={form.overdue_count} onChange={e => num('overdue_count', e.target.value)} />
            </div>
          )}

          {step === 3 && (
            <div className="grid grid-cols-2 gap-5 animate-slide-up">
              <InputField label="Сумма кредита (₽)" type="number" min={10000}
                value={form.loan_amount} onChange={e => num('loan_amount', e.target.value)} />
              <InputField label="Срок кредита (месяцев)" type="number" min={3} max={360}
                value={form.loan_term} onChange={e => num('loan_term', e.target.value)} />
              <div className="col-span-2">
                <SelectField label="Цель кредита"
                  value={form.loan_purpose} onChange={e => set('loan_purpose', e.target.value)}
                  options={[
                    { value: 'mortgage',     label: '🏠 Ипотека' },
                    { value: 'car',          label: '🚗 Автокредит' },
                    { value: 'consumer',     label: '🛒 Потребительский' },
                    { value: 'business',     label: '💼 Бизнес' },
                    { value: 'education',    label: '🎓 Образование' },
                    { value: 'refinancing',  label: '🔄 Рефинансирование' },
                  ]} />
              </div>
              {/* Summary */}
              <div className="col-span-2 bg-slate-800/40 rounded-xl p-4 border border-slate-700/40 text-sm text-slate-400 space-y-1">
                <p className="font-semibold text-slate-300 mb-2">Сводка заявки</p>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <span>Возраст: <b className="text-white">{form.age} лет</b></span>
                  <span>Доход: <b className="text-white">{form.income.toLocaleString('ru')} ₽</b></span>
                  <span>Стаж: <b className="text-white">{form.work_experience} лет</b></span>
                  <span>Сумма: <b className="text-white">{form.loan_amount.toLocaleString('ru')} ₽</b></span>
                  <span>Срок: <b className="text-white">{form.loan_term} мес.</b></span>
                  <span>Просрочки: <b className={form.overdue_count > 0 ? 'text-red-400' : 'text-white'}>{form.overdue_count}</b></span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Navigation */}
        <div className="flex justify-between mt-6 pt-5 border-t border-slate-800">
          <button onClick={prevStep} disabled={step === 1} className="btn-secondary disabled:opacity-30">
            ← Назад
          </button>
          {step < 3 ? (
            <button onClick={nextStep} className="btn-primary">
              Далее →
            </button>
          ) : (
            <button onClick={handleSubmit} disabled={loading} className="btn-primary min-w-[160px]">
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Анализируем...
                </span>
              ) : '🔍 Получить решение'}
            </button>
          )}
        </div>
      </div>

      {/* Result */}
      {result && (
        <div ref={resultRef} className="card p-8 result-pulse animate-slide-up">
          <h2 className="section-title mb-6 text-center">Результат скоринга</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Gauge */}
            <div className="flex flex-col items-center justify-center gap-4">
              <ScoreGauge score={result.score} decision={result.decision} />
              <div className="text-center space-y-1">
                <p className="text-xs text-slate-500">Вероятность одобрения</p>
                <p className="text-2xl font-bold text-white">
                  {(result.probability * 100).toFixed(1)}%
                </p>
                <p className="text-xs text-slate-500">Заявка № {result.application_id}</p>
              </div>
            </div>

            {/* Explanation */}
            <div>
              <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-4">
                Факторы решения
              </h3>
              <ExplanationChart items={result.explanation} />
              <div className="mt-4 pt-4 border-t border-slate-800 flex gap-4 text-xs text-slate-500">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Положительный вклад
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-500" /> Отрицательный вклад
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6 text-center">
            <button onClick={resetForm} className="btn-secondary">
              ← Новая заявка
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
