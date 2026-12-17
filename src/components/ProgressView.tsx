import { useMemo, useState } from 'react'
import { Calendar, Scale, TrendingUp } from 'lucide-react'
import type { UserAccount } from '../types'
import { calcExerciseVolume, formatExerciseNotation, formatRussianDateShort } from '../storage'

interface ProgressViewProps {
  user: UserAccount
  onOpenDate: (dateKey: string) => void
}

export function ProgressView({ user, onOpenDate }: ProgressViewProps) {
  const sortedLogs = useMemo(
    () => Object.values(user.workouts).sort((a, b) => (a.date < b.date ? -1 : 1)),
    [user.workouts],
  )

  const weightPoints = useMemo(
    () =>
      sortedLogs
        .filter((w) => typeof w.bodyWeight === 'number')
        .map((w) => ({ date: w.date, weight: w.bodyWeight as number })),
    [sortedLogs],
  )

  const exerciseNames = useMemo(() => {
    const set = new Set<string>()
    sortedLogs.forEach((w) =>
      w.exercises.forEach((ex) => {
        if (ex.name.trim()) set.add(ex.name.trim())
      }),
    )
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'ru'))
  }, [sortedLogs])

  const [selectedExercise, setSelectedExercise] = useState<string>(exerciseNames[0] ?? '')

  const activeExerciseName = exerciseNames.includes(selectedExercise)
    ? selectedExercise
    : (exerciseNames[0] ?? '')

  const exerciseHistory = useMemo(() => {
    if (!activeExerciseName) return []
    const target = activeExerciseName.toLowerCase()
    const rows: Array<{ date: string; maxWeight: number; notation: string; volume: number }> = []
    sortedLogs.forEach((w) => {
      const match = w.exercises.find((e) => e.name.trim().toLowerCase() === target)
      if (!match) return
      const weights = match.sets
        .map((s) => (typeof s.weight === 'number' ? s.weight : 0))
        .filter((n) => n > 0)
      rows.push({
        date: w.date,
        maxWeight: weights.length ? Math.max(...weights) : 0,
        notation: formatExerciseNotation(match),
        volume: Math.round(calcExerciseVolume(match)),
      })
    })
    return rows.reverse()
  }, [sortedLogs, activeExerciseName])

  // SVG chart geometry for body weight
  const chartWidth = 680
  const chartHeight = 220
  const padX = 44
  const padY = 24

  const chartData = useMemo(() => {
    if (weightPoints.length === 0) return null
    const weights = weightPoints.map((p) => p.weight)
    if (typeof user.targetWeightKg === 'number') weights.push(user.targetWeightKg)
    const minW = Math.min(...weights) - 0.8
    const maxW = Math.max(...weights) + 0.8
    const range = Math.max(maxW - minW, 1)

    const toX = (idx: number) => {
      if (weightPoints.length === 1) return chartWidth / 2
      return padX + (idx / (weightPoints.length - 1)) * (chartWidth - padX * 2)
    }
    const toY = (w: number) =>
      chartHeight - padY - ((w - minW) / range) * (chartHeight - padY * 2)

    const pts = weightPoints.map((p, i) => ({
      ...p,
      x: toX(i),
      y: toY(p.weight),
    }))

    const polyline = pts.map((p) => `${p.x},${p.y}`).join(' ')
    const targetY =
      typeof user.targetWeightKg === 'number' ? toY(user.targetWeightKg) : null

    return { pts, polyline, minW, maxW, targetY }
  }, [weightPoints, user.targetWeightKg])

  return (
    <div className="section-stack">
      {/* Body Weight Chart */}
      <div className="panel panel-pad">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            marginBottom: 16,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className="weighin-icon">
              <Scale size={18} />
            </div>
            <div>
              <h2 style={{ fontSize: 18, fontWeight: 800 }}>Динамика веса тела</h2>
              <div style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
                Замеры перед каждой тренировкой
                {typeof user.targetWeightKg === 'number' && ` · Цель: ${user.targetWeightKg} кг`}
              </div>
            </div>
          </div>

          {weightPoints.length >= 2 && (
            <div className="notation-pill tabular">
              Итоговое изменение:{' '}
              {(() => {
                const diff = Number(
                  (
                    weightPoints[weightPoints.length - 1].weight - weightPoints[0].weight
                  ).toFixed(2),
                )
                return `${diff > 0 ? `+${diff}` : diff} кг`
              })()}
            </div>
          )}
        </div>

        {chartData ? (
          <div className="chart-wrap">
            <svg
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              style={{ width: '100%', maxHeight: 240, display: 'block' }}
              role="img"
              aria-label="График веса тела"
            >
              {/* Horizontal grid lines */}
              {[0, 0.5, 1].map((t) => {
                const y = padY + t * (chartHeight - padY * 2)
                const val = chartData.maxW - t * (chartData.maxW - chartData.minW)
                return (
                  <g key={t}>
                    <line
                      x1={padX}
                      y1={y}
                      x2={chartWidth - padX}
                      y2={y}
                      stroke="var(--border)"
                      strokeDasharray="3 4"
                    />
                    <text
                      x={padX - 8}
                      y={y + 4}
                      textAnchor="end"
                      fontSize="11"
                      fill="var(--ink-muted)"
                    >
                      {val.toFixed(1)}
                    </text>
                  </g>
                )
              })}

              {/* Target weight line */}
              {chartData.targetY !== null && (
                <g>
                  <line
                    x1={padX}
                    y1={chartData.targetY}
                    x2={chartWidth - padX}
                    y2={chartData.targetY}
                    stroke="var(--positive)"
                    strokeWidth="1.5"
                    strokeDasharray="5 4"
                  />
                  <text
                    x={chartWidth - padX}
                    y={chartData.targetY - 6}
                    textAnchor="end"
                    fontSize="11"
                    fontWeight="600"
                    fill="var(--positive)"
                  >
                    Цель {user.targetWeightKg} кг
                  </text>
                </g>
              )}

              {/* Line */}
              {chartData.pts.length > 1 && (
                <polyline
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={chartData.polyline}
                />
              )}

              {/* Points */}
              {chartData.pts.map((pt) => (
                <g
                  key={pt.date}
                  style={{ cursor: 'pointer' }}
                  onClick={() => onOpenDate(pt.date)}
                >
                  <circle cx={pt.x} cy={pt.y} r="5" fill="var(--surface)" stroke="var(--accent)" strokeWidth="2.5" />
                  <text
                    x={pt.x}
                    y={pt.y - 10}
                    textAnchor="middle"
                    fontSize="11.5"
                    fontWeight="700"
                    fill="var(--ink)"
                  >
                    {pt.weight.toFixed(2)}
                  </text>
                  <text
                    x={pt.x}
                    y={chartHeight - 5}
                    textAnchor="middle"
                    fontSize="10.5"
                    fill="var(--ink-muted)"
                  >
                    {formatRussianDateShort(pt.date).slice(0, 5)}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        ) : (
          <p style={{ color: 'var(--ink-muted)', fontSize: 14, margin: 0 }}>
            Пока нет записей с весом тела. Внесите вес в дневнике перед тренировкой — здесь
            появится график.
          </p>
        )}
      </div>

      {/* Exercise Progression */}
      <div className="panel panel-pad">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            marginBottom: 16,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className="weighin-icon">
              <TrendingUp size={18} />
            </div>
            <div>
              <h2 style={{ fontSize: 18, fontWeight: 800 }}>Прогресс по упражнениям</h2>
              <div style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
                Выберите упражнение, чтобы увидеть динамику рабочих весов
              </div>
            </div>
          </div>

          {exerciseNames.length > 0 && (
            <select
              className="select"
              style={{ width: 'auto', minWidth: 240 }}
              value={activeExerciseName}
              onChange={(e) => setSelectedExercise(e.target.value)}
            >
              {exerciseNames.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          )}
        </div>

        {exerciseHistory.length > 0 ? (
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Дата</th>
                  <th>Выполнение</th>
                  <th>Макс. вес</th>
                  <th>Тоннаж</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {exerciseHistory.map((row) => (
                  <tr key={row.date}>
                    <td className="tabular" style={{ fontWeight: 600 }}>
                      {formatRussianDateShort(row.date)}
                    </td>
                    <td className="tabular">{row.notation}</td>
                    <td className="tabular" style={{ fontWeight: 700, color: 'var(--accent)' }}>
                      {row.maxWeight > 0 ? `${row.maxWeight} кг` : '—'}
                    </td>
                    <td className="tabular">{row.volume > 0 ? `${row.volume} кг` : '—'}</td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => onOpenDate(row.date)}
                      >
                        Открыть
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p style={{ color: 'var(--ink-muted)', fontSize: 14, margin: 0 }}>
            Запишите хотя бы одну тренировку, чтобы отслеживать прогресс по упражнениям.
          </p>
        )}
      </div>

      {/* All recent workouts */}
      <div className="panel panel-pad">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
          <div className="weighin-icon">
            <Calendar size={18} />
          </div>
          <h2 style={{ fontSize: 18, fontWeight: 800 }}>История тренировок</h2>
        </div>

        {sortedLogs.length > 0 ? (
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Дата</th>
                  <th>Тренировка</th>
                  <th>Вес тела</th>
                  <th>Упражнений</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {[...sortedLogs].reverse().map((w) => (
                  <tr key={w.date}>
                    <td className="tabular" style={{ fontWeight: 600 }}>
                      {formatRussianDateShort(w.date)}
                    </td>
                    <td>{w.title}</td>
                    <td className="tabular">
                      {typeof w.bodyWeight === 'number' ? `${w.bodyWeight.toFixed(2)} кг` : '—'}
                    </td>
                    <td className="tabular">{w.exercises.length}</td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        className="btn btn-soft btn-sm"
                        onClick={() => onOpenDate(w.date)}
                      >
                        Открыть
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p style={{ color: 'var(--ink-muted)', fontSize: 14, margin: 0 }}>
            История пока пуста.
          </p>
        )}
      </div>
    </div>
  )
}
