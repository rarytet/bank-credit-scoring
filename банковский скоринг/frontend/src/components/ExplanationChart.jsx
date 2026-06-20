import { useEffect, useRef } from 'react'
import $ from 'jquery'

export default function ExplanationChart({ items }) {
  const barsRef = useRef(null)

  const maxAbs = Math.max(...items.map(i => Math.abs(i.impact)), 0.01)

  useEffect(() => {
    if (!barsRef.current) return
    // jQuery: animate bar widths on mount
    $(barsRef.current).find('.impact-bar').each(function () {
      const target = $(this).data('width')
      $(this).css('width', 0).animate({ width: target }, { duration: 700, easing: 'swing' })
    })
  }, [items])

  return (
    <div ref={barsRef} className="space-y-2.5">
      {items.map((item, i) => {
        const pct = Math.round((Math.abs(item.impact) / maxAbs) * 100)
        const isPos = item.direction === 'positive'
        return (
          <div key={i} className="group">
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm text-slate-300 font-medium">{item.label}</span>
              <span className={`text-xs font-mono font-semibold ${
                isPos ? 'text-emerald-400' : 'text-red-400'
              }`}>
                {isPos ? '+' : ''}{item.impact.toFixed(3)}
              </span>
            </div>
            <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`impact-bar h-full rounded-full ${
                  isPos ? 'bg-emerald-500' : 'bg-red-500'
                }`}
                style={{ filter: `drop-shadow(0 0 3px ${isPos ? '#10b981' : '#ef4444'}66)` }}
                data-width={`${pct}%`}
              />
            </div>
          </div>
        )
      })}
    </div>
  )
}
