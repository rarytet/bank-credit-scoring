import { useEffect, useRef } from 'react'
import $ from 'jquery'

export default function ScoreGauge({ score, decision }) {
  const numRef = useRef(null)

  const isApproved = decision === 'approved'
  const color = isApproved ? '#10b981' : '#ef4444'
  const trackColor = isApproved ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)'

  const radius = 54
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (score / 100) * circumference

  // jQuery counter animation
  useEffect(() => {
    if (!numRef.current) return
    const $el = $(numRef.current)
    $el.prop('counter', 0).animate(
      { counter: score },
      {
        duration: 1200,
        easing: 'swing',
        step(now) { $el.text(Math.ceil(now)) },
        complete() { $el.text(score) },
      }
    )
  }, [score])

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative w-36 h-36">
        <svg className="w-full h-full" viewBox="0 0 128 128">
          {/* Track */}
          <circle cx="64" cy="64" r={radius} fill="none"
            stroke={trackColor} strokeWidth="10" />
          {/* Progress */}
          <circle cx="64" cy="64" r={radius} fill="none"
            stroke={color} strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="score-ring transition-all duration-1000 ease-out"
            style={{ filter: `drop-shadow(0 0 6px ${color}66)` }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span ref={numRef} className="text-3xl font-bold" style={{ color }}>0</span>
          <span className="text-xs text-slate-500 mt-0.5">из 100</span>
        </div>
      </div>

      <div className={`px-5 py-2 rounded-full font-bold text-sm tracking-wide ${
        isApproved
          ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
          : 'bg-red-500/15 text-red-400 border border-red-500/30'
      }`}>
        {isApproved ? '✓ ОДОБРЕНО' : '✗ ОТКАЗАНО'}
      </div>
    </div>
  )
}
