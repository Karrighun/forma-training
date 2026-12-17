import { useState } from 'react'
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Dumbbell,
  Minus,
  Pencil,
  Plus,
  Scale,
  Trash2,
  TrendingUp,
} from 'lucide-react'
import type { ExerciseEntry, Gender, SetEntry, WorkoutLog, WorkoutTemplate } from '../types'
import {
  createBlankWorkout,
  createId,
  createWorkoutFromTemplate,
  EXERCISE_SUGGESTIONS,
} from '../defaults'
import {
  calcWorkoutVolume,
  findPreviousBodyWeight,
  findPreviousExercise,
  formatExerciseNotation,
  formatRussianDateFull,
  formatRussianDateShort,
  getExerciseMaxWeight,
  getExerciseWeightDelta,
} from '../storage'

interface WorkoutEditorProps {
  dateKey: string
  gender: Gender
  workout: WorkoutLog | undefined
  allWorkouts: Record<string, WorkoutLog>
  templates: WorkoutTemplate[]
  onSaveWorkout: (log: WorkoutLog) => void
  onDeleteWorkout: (dateKey: string) => void
}

export function WorkoutEditor({
  dateKey,
  gender,
  workout,
  allWorkouts,
  templates,
  onSaveWorkout,
  onDeleteWorkout,
}: WorkoutEditorProps) {
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [copied, setCopied] = useState(false)
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({})

  const prevWeightInfo = findPreviousBodyWeight(allWorkouts, dateKey)

  // Collect all known exercise names for autocomplete
  const knownExercises = Array.from(
    new Set([
      ...EXERCISE_SUGGESTIONS[gender],
      ...templates.flatMap((t) => t.exercises.map((e) => e.name)),
      ...Object.values(allWorkouts).flatMap((w) => w.exercises.map((e) => e.name)),
    ]),
  ).filter(Boolean)

  const toggleExpand = (exId: string) => {
    setExpandedIds((prev) => ({ ...prev, [exId]: !prev[exId] }))
  }

  const handleStartFromTemplate = (tpl: WorkoutTemplate) => {
    const draft = createWorkoutFromTemplate(dateKey, tpl, prevWeightInfo?.weight ?? '')
    // Pre-fill each exercise's weights from the last time user did that exact exercise
    draft.exercises = draft.exercises.map((ex) => {
      const prev = findPreviousExercise(allWorkouts, dateKey, ex.name)
      if (!prev) return ex
      return {
        ...ex,
        sets: prev.entry.sets.map((s) => ({
          id: createId(),
          weight: s.weight,
          reps: s.reps,
          done: false,
        })),
      }
    })
    onSaveWorkout(draft)
  }

  const handleStartBlank = () => {
    onSaveWorkout(createBlankWorkout(dateKey, prevWeightInfo?.weight ?? ''))
  }

  const updateWorkout = (updater: (current: WorkoutLog) => WorkoutLog) => {
    if (!workout) return
    onSaveWorkout({
      ...updater(workout),
      updatedAt: new Date().toISOString(),
    })
  }

  const handleApplyTemplateToExisting = (templateId: string) => {
    const tpl = templates.find((t) => t.id === templateId)
    if (!tpl || !workout) return
    const next = createWorkoutFromTemplate(dateKey, tpl, workout.bodyWeight)
    onSaveWorkout(next)
  }

  const handleAddExercise = () => {
    updateWorkout((cur) => ({
      ...cur,
      exercises: [
        ...cur.exercises,
        {
          id: createId(),
          name: `Упражнение ${cur.exercises.length + 1}`,
          sets: Array.from({ length: 3 }, () => ({
            id: createId(),
            weight: '',
            reps: 12,
            done: false,
          })),
        },
      ],
    }))
  }

  const handleUpdateExercise = (exId: string, updater: (ex: ExerciseEntry) => ExerciseEntry) => {
    updateWorkout((cur) => ({
      ...cur,
      exercises: cur.exercises.map((ex) => (ex.id === exId ? updater(ex) : ex)),
    }))
  }

  const handleDeleteExercise = (exId: string) => {
    updateWorkout((cur) => ({
      ...cur,
      exercises: cur.exercises.filter((ex) => ex.id !== exId),
    }))
  }

  const handleBulkUpdateExercise = (
    ex: ExerciseEntry,
    field: 'weight' | 'reps' | 'count',
    rawVal: string,
  ) => {
    if (field === 'count') {
      const count = Math.max(1, Math.min(10, Number(rawVal) || 1))
      const last = ex.sets[ex.sets.length - 1] ?? { weight: '', reps: 12 }
      const nextSets: SetEntry[] = Array.from({ length: count }, (_, idx) => {
        if (ex.sets[idx]) return ex.sets[idx]
        return { id: createId(), weight: last.weight, reps: last.reps, done: false }
      })
      handleUpdateExercise(ex.id, (cur) => ({ ...cur, sets: nextSets }))
      return
    }

    const numVal = rawVal === '' ? '' : Math.max(0, Number(rawVal))
    handleUpdateExercise(ex.id, (cur) => ({
      ...cur,
      sets: cur.sets.map((s) => ({
        ...s,
        [field]: numVal,
      })),
    }))
  }

  const handleStepWeight = (ex: ExerciseEntry, step: number) => {
    const current = getExerciseMaxWeight(ex) ?? 0
    const next = Math.max(0, Number((current + step).toFixed(1)))
    handleBulkUpdateExercise(ex, 'weight', String(next))
  }

  const handleCopySummary = () => {
    if (!workout) return
    const lines: string[] = []
    const weightStr =
      typeof workout.bodyWeight === 'number' ? ` ${workout.bodyWeight.toFixed(2)} кг` : ''
    lines.push(`${formatRussianDateShort(workout.date)}${weightStr}`)
    workout.exercises.forEach((ex) => {
      lines.push(`${ex.name} — ${formatExerciseNotation(ex)}`)
    })
    navigator.clipboard?.writeText(lines.join('\n')).catch(() => {})
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
  }

  // Empty state for date without a workout
  if (!workout) {
    return (
      <div className="panel">
        <div className="day-header">
          <div>
            <div className="day-date-sub">{formatRussianDateFull(dateKey)}</div>
            <h2 style={{ fontSize: 22, fontWeight: 800 }}>Тренировка не записана</h2>
          </div>
        </div>

        <div className="empty-day">
          <h3>Выберите тренировочный день</h3>
          <p>
            Нажмите на нужную группу упражнений — рабочие веса подставятся с прошлой такой же
            тренировки, а любое название можно будет поменять прямо в процессе.
          </p>

          <div className="template-pick-grid">
            {templates.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                className="template-pick-card"
                onClick={() => handleStartFromTemplate(tpl)}
              >
                <div className="template-pick-title">{tpl.name}</div>
                <ul className="template-pick-list">
                  {tpl.exercises.map((ex, i) => (
                    <li key={i}>
                      {i + 1}. {ex.name}
                    </li>
                  ))}
                </ul>
              </button>
            ))}
          </div>

          <button type="button" className="btn btn-secondary" onClick={handleStartBlank}>
            <Plus size={16} />
            Создать пустую тренировку (4 упражнения)
          </button>
        </div>
      </div>
    )
  }

  const totalVolume = calcWorkoutVolume(workout)
  const weightDelta =
    typeof workout.bodyWeight === 'number' && prevWeightInfo
      ? Number((workout.bodyWeight - prevWeightInfo.weight).toFixed(2))
      : null

  const progressedCount = workout.exercises.filter((ex) => {
    const info = getExerciseWeightDelta(allWorkouts, dateKey, ex)
    return info !== null && info.delta > 0
  }).length

  return (
    <div className="panel">
      <datalist id="exercise-suggestions-list">
        {knownExercises.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>

      {/* Header */}
      <div className="day-header">
        <div style={{ flex: 1, minWidth: 220 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <div className="day-date-sub" style={{ marginBottom: 0 }}>
              {formatRussianDateFull(dateKey)}
            </div>
            {progressedCount > 0 && (
              <span className="progress-badge-up tabular">
                <TrendingUp size={13} />
                Рост весов: {progressedCount} упр.
              </span>
            )}
          </div>
          <div className="day-title-row" style={{ marginTop: 4 }}>
            <input
              className="day-title-input"
              value={workout.title}
              onChange={(e) => updateWorkout((cur) => ({ ...cur, title: e.target.value }))}
              placeholder="Название тренировки"
              aria-label="Название тренировки"
            />
            <Pencil size={14} color="var(--ink-muted)" style={{ flexShrink: 0 }} />
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          <select
            className="select"
            style={{ width: 'auto', padding: '7px 10px', fontSize: 13 }}
            value=""
            onChange={(e) => {
              if (e.target.value) handleApplyTemplateToExisting(e.target.value)
            }}
            aria-label="Заменить шаблон тренировки"
          >
            <option value="">Загрузить шаблон…</option>
            {templates.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleCopySummary}
            title="Скопировать тренировку текстом"
          >
            {copied ? <Check size={14} color="var(--positive)" /> : <Copy size={14} />}
            {copied ? 'Скопировано' : 'Текст'}
          </button>

          {confirmDelete ? (
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className="btn btn-sm"
                style={{ background: 'var(--danger)', color: '#fff' }}
                onClick={() => {
                  setConfirmDelete(false)
                  onDeleteWorkout(dateKey)
                }}
              >
                Удалить
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setConfirmDelete(false)}
              >
                Отмена
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="btn btn-danger-ghost btn-sm"
              onClick={() => setConfirmDelete(true)}
              title="Удалить запись за этот день"
            >
              <Trash2 size={15} />
            </button>
          )}
        </div>
      </div>

      {/* Weigh-in Bar */}
      <div className="weighin-bar">
        <div className="weighin-left">
          <div className="weighin-icon">
            <Scale size={18} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 14 }}>Вес перед тренировкой</div>
            <div
              style={{
                fontSize: 12.5,
                color: 'var(--ink-muted)',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                flexWrap: 'wrap',
              }}
            >
              {prevWeightInfo ? (
                <>
                  <span>
                    Прошлый:{' '}
                    <span className="tabular">{prevWeightInfo.weight.toFixed(2)} кг</span> (
                    {formatRussianDateShort(prevWeightInfo.date)})
                  </span>
                  {weightDelta !== null && weightDelta !== 0 && (
                    <span
                      className={`tabular ${weightDelta < 0 ? 'progress-badge-up' : 'progress-badge-neutral'}`}
                    >
                      {weightDelta > 0 ? `+${weightDelta} кг` : `${weightDelta} кг`}
                    </span>
                  )}
                </>
              ) : (
                'Взвесьтесь до начала тренировки'
              )}
            </div>
          </div>
        </div>

        <div className="weighin-input-group">
          <input
            type="number"
            step="0.05"
            min="20"
            max="300"
            className="weighin-input tabular"
            placeholder="00.00"
            value={workout.bodyWeight}
            onChange={(e) => {
              const val = e.target.value === '' ? '' : Number(e.target.value)
              updateWorkout((cur) => ({ ...cur, bodyWeight: val }))
            }}
            aria-label="Вес тела перед тренировкой в кг"
          />
          <span style={{ fontWeight: 800, fontSize: 15, color: 'var(--ink-secondary)' }}>кг</span>
        </div>
      </div>

      {/* Exercise Rows — Variant 1: Clean single row + expandable per-set details */}
      <div className="exercise-list">
        {workout.exercises.map((ex, index) => {
          const deltaInfo = getExerciseWeightDelta(allWorkouts, dateKey, ex)
          const grew = deltaInfo !== null && deltaInfo.delta > 0
          const dropped = deltaInfo !== null && deltaInfo.delta < 0
          const isExpanded = Boolean(expandedIds[ex.id])

          const displayWeight = getExerciseMaxWeight(ex) ?? ''
          const firstReps = ex.sets[0]?.reps ?? ''
          const hasMixedSets =
            ex.sets.length > 1 &&
            (ex.sets.some((s) => s.weight !== ex.sets[0].weight) ||
              ex.sets.some((s) => s.reps !== ex.sets[0].reps))

          return (
            <div key={ex.id} className={`ex-row-card ${grew ? 'ex-row-progressed' : ''}`}>
              <div className="ex-row-main">
                {/* Left: index + name + previous/progress subline */}
                <div className="ex-row-left">
                  <span className={`exercise-index ${grew ? 'index-progressed' : ''}`}>
                    {index + 1}
                  </span>
                  <div className="ex-row-title-col">
                    <input
                      className="exercise-name-input"
                      list="exercise-suggestions-list"
                      value={ex.name}
                      onChange={(e) =>
                        handleUpdateExercise(ex.id, (cur) => ({ ...cur, name: e.target.value }))
                      }
                      placeholder="Название упражнения"
                      aria-label={`Название упражнения ${index + 1}`}
                    />
                    <div className="ex-row-sub">
                      {deltaInfo ? (
                        <>
                          <span className="tabular">Было: {deltaInfo.prevWeight} кг</span>
                          {grew && (
                            <span className="progress-badge-up tabular">
                              ▲ +{deltaInfo.delta} кг
                            </span>
                          )}
                          {dropped && (
                            <span className="progress-badge-down tabular">
                              {deltaInfo.delta} кг
                            </span>
                          )}
                          {!grew && !dropped && (
                            <span className="ex-same-tag">как раньше</span>
                          )}
                        </>
                      ) : (
                        <span>Первая запись</span>
                      )}
                      {hasMixedSets && !isExpanded && (
                        <span className="ex-mixed-tag tabular">
                          {formatExerciseNotation(ex)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right: prominent KG stepper + Sets x Reps + Expand + Delete */}
                <div className="ex-row-controls">
                  <div className={`kg-stepper ${grew ? 'kg-stepper-progressed' : ''}`}>
                    <button
                      type="button"
                      className="kg-step-btn"
                      onClick={() => handleStepWeight(ex, -1)}
                      aria-label="Уменьшить вес на 1 кг"
                      title="−1 кг"
                    >
                      <Minus size={14} />
                    </button>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      className="kg-stepper-input tabular"
                      placeholder="0"
                      value={displayWeight}
                      onChange={(e) => handleBulkUpdateExercise(ex, 'weight', e.target.value)}
                      aria-label="Рабочий вес в кг"
                    />
                    <span className="kg-unit">кг</span>
                    <button
                      type="button"
                      className="kg-step-btn"
                      onClick={() => handleStepWeight(ex, 1)}
                      aria-label="Увеличить вес на 1 кг"
                      title="+1 кг"
                    >
                      <Plus size={14} />
                    </button>
                  </div>

                  <div className="sets-reps-pair">
                    <input
                      type="number"
                      min="1"
                      max="10"
                      className="sr-input tabular"
                      value={ex.sets.length}
                      onChange={(e) => handleBulkUpdateExercise(ex, 'count', e.target.value)}
                      aria-label="Количество подходов"
                      title="Подходы"
                    />
                    <span className="sr-x">×</span>
                    <input
                      type="number"
                      min="1"
                      max="100"
                      className="sr-input tabular"
                      placeholder="12"
                      value={firstReps}
                      onChange={(e) => handleBulkUpdateExercise(ex, 'reps', e.target.value)}
                      aria-label="Повторений в подходе"
                      title="Повторения"
                    />
                  </div>

                  <button
                    type="button"
                    className={`btn btn-sm expand-sets-btn ${isExpanded ? 'active' : ''}`}
                    onClick={() => toggleExpand(ex.id)}
                    title="Настроить каждый подход отдельно"
                  >
                    <span>Подходы</span>
                    {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  </button>

                  <button
                    type="button"
                    className="btn btn-danger-ghost btn-sm"
                    onClick={() => handleDeleteExercise(ex.id)}
                    title="Удалить упражнение"
                    aria-label="Удалить упражнение"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              {/* Collapsible per-set breakdown */}
              {isExpanded && (
                <div className="ex-row-expanded">
                  <span className="ex-expanded-label">По подходам:</span>
                  <div className="sets-grid-inline">
                    {ex.sets.map((s, sIdx) => (
                      <div key={s.id} className={`set-pill ${s.done ? 'done' : ''}`}>
                        <span className="set-num tabular">#{sIdx + 1}</span>
                        <input
                          type="number"
                          step="0.5"
                          className="set-input tabular"
                          placeholder="кг"
                          value={s.weight}
                          onChange={(e) => {
                            const val = e.target.value === '' ? '' : Number(e.target.value)
                            handleUpdateExercise(ex.id, (cur) => ({
                              ...cur,
                              sets: cur.sets.map((item) =>
                                item.id === s.id ? { ...item, weight: val } : item,
                              ),
                            }))
                          }}
                          aria-label={`Подход ${sIdx + 1} вес`}
                        />
                        <span className="set-sep">×</span>
                        <input
                          type="number"
                          min="1"
                          className="set-input tabular"
                          style={{ width: 42 }}
                          placeholder="раз"
                          value={s.reps}
                          onChange={(e) => {
                            const val = e.target.value === '' ? '' : Number(e.target.value)
                            handleUpdateExercise(ex.id, (cur) => ({
                              ...cur,
                              sets: cur.sets.map((item) =>
                                item.id === s.id ? { ...item, reps: val } : item,
                              ),
                            }))
                          }}
                          aria-label={`Подход ${sIdx + 1} повторения`}
                        />
                        <button
                          type="button"
                          className="set-check-btn"
                          onClick={() =>
                            handleUpdateExercise(ex.id, (cur) => ({
                              ...cur,
                              sets: cur.sets.map((item) =>
                                item.id === s.id ? { ...item, done: !item.done } : item,
                              ),
                            }))
                          }
                          title={s.done ? 'Снять отметку' : 'Отметить выполненным'}
                          aria-label="Отметить подход"
                        >
                          <Check size={13} />
                        </button>
                      </div>
                    ))}

                    <button
                      type="button"
                      className="btn btn-soft btn-sm"
                      onClick={() => {
                        const last = ex.sets[ex.sets.length - 1] ?? { weight: '', reps: 12 }
                        handleUpdateExercise(ex.id, (cur) => ({
                          ...cur,
                          sets: [
                            ...cur.sets,
                            { id: createId(), weight: last.weight, reps: last.reps, done: false },
                          ],
                        }))
                      }}
                      title="Добавить подход"
                    >
                      <Plus size={14} />
                    </button>

                    {ex.sets.length > 1 && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() =>
                          handleUpdateExercise(ex.id, (cur) => ({
                            ...cur,
                            sets: cur.sets.slice(0, -1),
                          }))
                        }
                        title="Убрать последний подход"
                      >
                        <Minus size={14} />
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )
        })}

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            paddingTop: 4,
          }}
        >
          <button type="button" className="btn btn-secondary" onClick={handleAddExercise}>
            <Plus size={16} />
            Добавить упражнение
          </button>

          {totalVolume > 0 && (
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
                fontSize: 13.5,
                color: 'var(--ink-secondary)',
              }}
              className="tabular"
            >
              <Dumbbell size={15} color="var(--accent)" />
              Суммарный тоннаж:{' '}
              <strong style={{ color: 'var(--ink)' }}>{Math.round(totalVolume)} кг</strong>
            </div>
          )}
        </div>

        <div style={{ marginTop: 4 }}>
          <label className="field-label" htmlFor="workout-note">
            Заметка к тренировке
          </label>
          <textarea
            id="workout-note"
            className="textarea"
            rows={2}
            placeholder="Самочувствие, темп, что изменить в следующий раз…"
            value={workout.note ?? ''}
            onChange={(e) => updateWorkout((cur) => ({ ...cur, note: e.target.value }))}
          />
        </div>
      </div>
    </div>
  )
}
