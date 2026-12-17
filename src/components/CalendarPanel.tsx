import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { WorkoutLog } from '../types'
import {
  formatMonthTitle,
  hasWorkoutWeightIncrease,
  parseDateKey,
  toDateKey,
} from '../storage'

interface CalendarPanelProps {
  selectedDate: string
  viewYear: number
  viewMonth: number // 0-11
  workouts: Record<string, WorkoutLog>
  onSelectDate: (dateKey: string) => void
  onChangeMonth: (year: number, month: number) => void
}

const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']

export function CalendarPanel({
  selectedDate,
  viewYear,
  viewMonth,
  workouts,
  onSelectDate,
  onChangeMonth,
}: CalendarPanelProps) {
  const todayKey = toDateKey(new Date())

  const firstOfMonth = new Date(viewYear, viewMonth, 1)
  // Convert Sunday=0 to Monday=0..Sunday=6
  const startOffset = (firstOfMonth.getDay() + 6) % 7
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate()

  const cells: Array<{ key: string; day: number; otherMonth: boolean }> = []

  // Previous month trailing days
  const prevMonthLastDay = new Date(viewYear, viewMonth, 0).getDate()
  for (let i = startOffset - 1; i >= 0; i--) {
    const d = new Date(viewYear, viewMonth - 1, prevMonthLastDay - i)
    cells.push({ key: toDateKey(d), day: d.getDate(), otherMonth: true })
  }

  // Current month days
  for (let day = 1; day <= daysInMonth; day++) {
    const d = new Date(viewYear, viewMonth, day)
    cells.push({ key: toDateKey(d), day, otherMonth: false })
  }

  // Next month leading days to fill 35 or 42 cells
  const totalCells = cells.length <= 35 ? 35 : 42
  let nextDay = 1
  while (cells.length < totalCells) {
    const d = new Date(viewYear, viewMonth + 1, nextDay++)
    cells.push({ key: toDateKey(d), day: d.getDate(), otherMonth: true })
  }

  const handlePrev = () => {
    if (viewMonth === 0) onChangeMonth(viewYear - 1, 11)
    else onChangeMonth(viewYear, viewMonth - 1)
  }

  const handleNext = () => {
    if (viewMonth === 11) onChangeMonth(viewYear + 1, 0)
    else onChangeMonth(viewYear, viewMonth + 1)
  }

  const handleToday = () => {
    const now = new Date()
    onChangeMonth(now.getFullYear(), now.getMonth())
    onSelectDate(toDateKey(now))
  }

  // Monthly stats
  const monthPrefix = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`
  const monthWorkouts = Object.values(workouts).filter((w) => w.date.startsWith(monthPrefix))

  // Latest body weight overall
  const weightedLogs = Object.values(workouts)
    .filter((w) => typeof w.bodyWeight === 'number')
    .sort((a, b) => (a.date < b.date ? -1 : 1))
  const latestWeight =
    weightedLogs.length > 0 ? (weightedLogs[weightedLogs.length - 1].bodyWeight as number) : null
  const prevWeight =
    weightedLogs.length > 1 ? (weightedLogs[weightedLogs.length - 2].bodyWeight as number) : null
  const weightDelta =
    latestWeight !== null && prevWeight !== null
      ? Number((latestWeight - prevWeight).toFixed(2))
      : null

  return (
    <div className="sidebar-sticky">
      <div className="panel panel-pad">
        <div className="cal-header">
          <span className="cal-month-title">{formatMonthTitle(viewYear, viewMonth)}</span>
          <div className="cal-nav">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={handleToday}
              title="Перейти к сегодняшнему дню"
            >
              Сегодня
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={handlePrev}
              aria-label="Предыдущий месяц"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={handleNext}
              aria-label="Следующий месяц"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        <div className="cal-weekdays">
          {WEEKDAYS.map((wd) => (
            <div key={wd} className="cal-weekday">
              {wd}
            </div>
          ))}
        </div>

        <div className="cal-days">
          {cells.map((cell) => {
            const log = workouts[cell.key]
            const hasWorkout = Boolean(log)
            const hasProgress = log ? hasWorkoutWeightIncrease(workouts, log) : false
            const isSelected = cell.key === selectedDate
            const isToday = cell.key === todayKey
            return (
              <button
                key={cell.key}
                type="button"
                className={[
                  'cal-day tabular',
                  cell.otherMonth ? 'other-month' : '',
                  isToday ? 'today' : '',
                  isSelected ? 'selected' : '',
                  hasWorkout ? 'has-workout' : '',
                  hasProgress ? 'has-progress' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                title={
                  hasProgress
                    ? 'Тренировка с ростом рабочих весов'
                    : hasWorkout
                      ? 'Есть тренировка'
                      : undefined
                }
                onClick={() => {
                  const d = parseDateKey(cell.key)
                  if (d.getMonth() !== viewMonth || d.getFullYear() !== viewYear) {
                    onChangeMonth(d.getFullYear(), d.getMonth())
                  }
                  onSelectDate(cell.key)
                }}
              >
                {cell.day}
              </button>
            )
          })}
        </div>

        <div className="cal-footer">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span>
              <span className="legend-dot legend-dot-workout" />
              Тренировка
            </span>
            <span>
              <span className="legend-dot legend-dot-progress" />
              Рост веса
            </span>
          </div>
          <span className="tabular">{monthWorkouts.length} за мес.</span>
        </div>
      </div>

      <div className="stats-strip">
        <div className="stat-box">
          <div className="stat-label">Тренировок всего</div>
          <div className="stat-value tabular">{Object.keys(workouts).length}</div>
        </div>
        <div className="stat-box">
          <div className="stat-label">Последний вес</div>
          <div className="stat-value tabular">
            {latestWeight !== null ? `${latestWeight.toFixed(2)} кг` : '—'}
            {weightDelta !== null && weightDelta !== 0 && (
              <span className={`stat-delta ${weightDelta < 0 ? 'delta-down' : 'delta-up'}`}>
                {weightDelta > 0 ? `+${weightDelta}` : weightDelta}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
