import { Plus, RotateCcw, Trash2, User } from 'lucide-react'
import type { Gender, UserAccount, WorkoutTemplate } from '../types'
import { createId, getDefaultTemplates } from '../defaults'

interface TemplatesViewProps {
  user: UserAccount
  onUpdateUser: (updated: UserAccount) => void
}

export function TemplatesView({ user, onUpdateUser }: TemplatesViewProps) {
  const updateTemplates = (next: WorkoutTemplate[]) => {
    onUpdateUser({ ...user, templates: next })
  }

  const handleAddTemplate = () => {
    const num = user.templates.length + 1
    updateTemplates([
      ...user.templates,
      {
        id: createId(),
        name: `День ${num} · Новая программа`,
        exercises: Array.from({ length: 4 }, (_, i) => ({
          name: `Упражнение ${i + 1}`,
          defaultWeight: 20,
          defaultSets: 3,
          defaultReps: 12,
        })),
      },
    ])
  }

  const handleResetDefaults = () => {
    updateTemplates(getDefaultTemplates(user.gender))
  }

  const handleChangeGender = (gender: Gender) => {
    if (gender === user.gender) return
    onUpdateUser({ ...user, gender })
  }

  return (
    <div className="section-stack">
      {/* Program Templates */}
      <div className="panel panel-pad">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            marginBottom: 18,
          }}
        >
          <div>
            <h2 style={{ fontSize: 19, fontWeight: 800 }}>Шаблоны тренировочных дней</h2>
            <p style={{ margin: '4px 0 0', fontSize: 13.5, color: 'var(--ink-secondary)' }}>
              Настройте свои группы упражнений (по 4 упражнения на приход). Они будут доступны в
              один клик при создании записи в календаре.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleResetDefaults}>
              <RotateCcw size={14} />
              Базовые ({user.gender === 'male' ? 'М' : 'Ж'})
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={handleAddTemplate}>
              <Plus size={15} />
              Добавить день
            </button>
          </div>
        </div>

        <div className="templates-grid">
          {user.templates.map((tpl) => (
            <div
              key={tpl.id}
              style={{
                border: '1px solid var(--border)',
                borderRadius: 14,
                padding: 16,
                background: 'var(--surface-raised)',
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input
                  className="input"
                  style={{ fontWeight: 700 }}
                  value={tpl.name}
                  onChange={(e) =>
                    updateTemplates(
                      user.templates.map((t) =>
                        t.id === tpl.id ? { ...t, name: e.target.value } : t,
                      ),
                    )
                  }
                />
                {user.templates.length > 1 && (
                  <button
                    type="button"
                    className="btn btn-danger-ghost btn-sm"
                    onClick={() => updateTemplates(user.templates.filter((t) => t.id !== tpl.id))}
                    title="Удалить шаблон"
                  >
                    <Trash2 size={15} />
                  </button>
                )}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {tpl.exercises.map((ex, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 56px 56px auto',
                      gap: 6,
                      alignItems: 'center',
                    }}
                  >
                    <input
                      className="input"
                      style={{ padding: '7px 9px', fontSize: 13 }}
                      value={ex.name}
                      placeholder={`Упражнение ${idx + 1}`}
                      onChange={(e) =>
                        updateTemplates(
                          user.templates.map((t) =>
                            t.id === tpl.id
                              ? {
                                  ...t,
                                  exercises: t.exercises.map((item, i) =>
                                    i === idx ? { ...item, name: e.target.value } : item,
                                  ),
                                }
                              : t,
                          ),
                        )
                      }
                    />
                    <input
                      type="number"
                      min="1"
                      max="10"
                      className="input tabular"
                      style={{ padding: '7px 6px', fontSize: 13, textAlign: 'center' }}
                      value={ex.defaultSets}
                      title="Подходов"
                      onChange={(e) =>
                        updateTemplates(
                          user.templates.map((t) =>
                            t.id === tpl.id
                              ? {
                                  ...t,
                                  exercises: t.exercises.map((item, i) =>
                                    i === idx
                                      ? { ...item, defaultSets: Math.max(1, Number(e.target.value) || 1) }
                                      : item,
                                  ),
                                }
                              : t,
                          ),
                        )
                      }
                    />
                    <input
                      type="number"
                      min="1"
                      max="100"
                      className="input tabular"
                      style={{ padding: '7px 6px', fontSize: 13, textAlign: 'center' }}
                      value={ex.defaultReps}
                      title="Повторений"
                      onChange={(e) =>
                        updateTemplates(
                          user.templates.map((t) =>
                            t.id === tpl.id
                              ? {
                                  ...t,
                                  exercises: t.exercises.map((item, i) =>
                                    i === idx
                                      ? { ...item, defaultReps: Math.max(1, Number(e.target.value) || 1) }
                                      : item,
                                  ),
                                }
                              : t,
                          ),
                        )
                      }
                    />
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ padding: '6px' }}
                      onClick={() =>
                        updateTemplates(
                          user.templates.map((t) =>
                            t.id === tpl.id
                              ? { ...t, exercises: t.exercises.filter((_, i) => i !== idx) }
                              : t,
                          ),
                        )
                      }
                      title="Убрать упражнение"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
                <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
                  Поля справа: подходы и повторения по умолчанию
                </div>
              </div>

              <button
                type="button"
                className="btn btn-soft btn-sm"
                onClick={() =>
                  updateTemplates(
                    user.templates.map((t) =>
                      t.id === tpl.id
                        ? {
                            ...t,
                            exercises: [
                              ...t.exercises,
                              {
                                name: `Упражнение ${t.exercises.length + 1}`,
                                defaultWeight: 15,
                                defaultSets: 3,
                                defaultReps: 12,
                              },
                            ],
                          }
                        : t,
                    ),
                  )
                }
              >
                <Plus size={14} />
                Добавить упражнение
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Profile Settings */}
      <div className="panel panel-pad">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
          <div className="weighin-icon">
            <User size={18} />
          </div>
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 800 }}>Настройки профиля</h2>
            <div style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
              Изменения сохраняются автоматически
            </div>
          </div>
        </div>

        <div className="form-grid-2" style={{ maxWidth: 680 }}>
          <div>
            <label className="field-label" htmlFor="prof-name">
              Имя
            </label>
            <input
              id="prof-name"
              className="input"
              value={user.name}
              onChange={(e) => onUpdateUser({ ...user, name: e.target.value })}
            />
          </div>

          <div>
            <label className="field-label" htmlFor="prof-program">
              Название дневника
            </label>
            <input
              id="prof-program"
              className="input"
              value={user.programTitle}
              onChange={(e) => onUpdateUser({ ...user, programTitle: e.target.value })}
            />
          </div>

          <div>
            <span className="field-label">Пол (оформление и подсказки)</span>
            <div className="gender-grid">
              <button
                type="button"
                className={`btn btn-sm ${user.gender === 'male' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => handleChangeGender('male')}
              >
                Мужской
              </button>
              <button
                type="button"
                className={`btn btn-sm ${user.gender === 'female' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => handleChangeGender('female')}
              >
                Женский
              </button>
            </div>
          </div>

          <div className="form-grid-2">
            <div>
              <label className="field-label" htmlFor="prof-height">
                Рост, см
              </label>
              <input
                id="prof-height"
                type="number"
                className="input tabular"
                value={user.heightCm ?? ''}
                onChange={(e) =>
                  onUpdateUser({
                    ...user,
                    heightCm: e.target.value === '' ? '' : Number(e.target.value),
                  })
                }
              />
            </div>
            <div>
              <label className="field-label" htmlFor="prof-target">
                Целевой вес, кг
              </label>
              <input
                id="prof-target"
                type="number"
                step="0.1"
                className="input tabular"
                value={user.targetWeightKg ?? ''}
                onChange={(e) =>
                  onUpdateUser({
                    ...user,
                    targetWeightKg: e.target.value === '' ? '' : Number(e.target.value),
                  })
                }
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
