import { useState } from 'react'
import { daysOffText as t } from '../../config/labels.ts'
import { daysOffName, isWeekendOnly, MONDAY_FIRST, WEEKDAY_SHORT, WEEKEND, type Weekday } from './activityRules.ts'

/**
 * One switch for the common case (weekends off), and the other days tucked
 * into a small Customize pop-up.
 */
export function DaysOffSetting({
  daysOff,
  onChange,
  failed,
}: {
  daysOff: Weekday[]
  onChange: (next: Weekday[]) => void
  failed: boolean
}) {
  const [picking, setPicking] = useState(false)
  // What switching back on brings back.
  const [last, setLast] = useState<Weekday[]>(daysOff.length ? daysOff : WEEKEND)

  function change(next: Weekday[]) {
    if (next.length) setLast(next)
    onChange(next)
  }

  const on = daysOff.length > 0
  const label = !on || isWeekendOnly(daysOff) ? t.weekendsOff : t.daysOff(daysOffName(daysOff))

  function toggleDay(d: Weekday) {
    const next = daysOff.includes(d) ? daysOff.filter((x) => x !== d) : [...daysOff, d]
    if (next.length < 7) change(next)
  }

  return (
    <div className="relative">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <button
          type="button"
          role="switch"
          aria-checked={on}
          onClick={() => change(on ? [] : last)}
          className="flex min-w-0 items-center gap-2 text-sm"
        >
          <span className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${on ? 'bg-indigo' : 'bg-ink/20'}`}>
            <span
              className={`absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${on ? 'translate-x-4' : ''}`}
            />
          </span>
          <span className="truncate">{label}</span>
        </button>
        <button
          type="button"
          onClick={() => setPicking((p) => !p)}
          aria-expanded={picking}
          className="text-sm font-medium text-indigo underline-offset-2 hover:underline"
        >
          {t.customize}
        </button>
      </div>

      {picking && (
        <div
          role="dialog"
          aria-label={t.pickTitle}
          className="absolute top-full left-0 z-30 mt-2 w-[300px] max-w-[calc(100vw-3rem)] rounded-2xl border border-line bg-white p-4 shadow-lg"
        >
          <p className="text-sm font-medium">{t.pickTitle}</p>
          <div className="mt-3 grid grid-cols-7 gap-1">
            {MONDAY_FIRST.map((d) => {
              const off = daysOff.includes(d)
              return (
                <button
                  key={d}
                  type="button"
                  aria-pressed={off}
                  onClick={() => toggleDay(d)}
                  disabled={!off && daysOff.length === 6}
                  className={`rounded-lg py-1.5 text-xs font-medium transition-colors ${
                    off ? 'bg-plum text-white' : 'bg-mist text-ink/70 hover:bg-line'
                  }`}
                >
                  {WEEKDAY_SHORT[d]}
                </button>
              )
            })}
          </div>
          <div className="mt-3 flex items-center justify-between gap-3">
            <p className="text-xs text-ink/55">{t.pickHint}</p>
            <button type="button" onClick={() => setPicking(false)} className="btn btn-line h-8 shrink-0 px-3 text-sm">
              {t.done}
            </button>
          </div>
        </div>
      )}
      {failed && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {t.saveFailed}
        </p>
      )}
    </div>
  )
}
