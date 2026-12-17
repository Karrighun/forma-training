import { useState } from 'react'
import { Calendar, Check, Dumbbell, Scale, ShieldCheck, UserPlus, LogIn, ArrowRight } from 'lucide-react'
import type { Gender, UserAccount } from '../types'
import { createId, getDefaultTemplates } from '../defaults'

interface AuthScreenProps {
  users: UserAccount[]
  onRegister: (user: UserAccount) => void
  onLogin: (userId: string) => void
}

function pluralizeRecords(count: number): string {
  const mod10 = count % 10
  const mod100 = count % 100
  if (mod10 === 1 && mod100 !== 11) return `${count} запись`
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return `${count} записи`
  return `${count} записей`
}

export function AuthScreen({ users, onRegister, onLogin }: AuthScreenProps) {
  const [mode, setMode] = useState<'register' | 'login'>(users.length > 0 ? 'login' : 'register')

  // Register state
  const [name, setName] = useState('')
  const [gender, setGender] = useState<Gender>('male')
  const [password, setPassword] = useState('')
  const [heightCm, setHeightCm] = useState('')
  const [targetWeightKg, setTargetWeightKg] = useState('')
  const [programTitle, setProgramTitle] = useState('Тренировки зима 2026')

  // Login state
  const [loginName, setLoginName] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  const [selectedQuickUser, setSelectedQuickUser] = useState<UserAccount | null>(null)
  const [quickPassword, setQuickPassword] = useState('')
  const [error, setError] = useState('')

  const activeThemeGender: Gender =
    mode === 'register'
      ? gender
      : selectedQuickUser?.gender ?? users[0]?.gender ?? 'male'

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    const trimmedName = name.trim()
    if (!trimmedName) {
      setError('Введите ваше имя.')
      return
    }

    const exists = users.some((u) => u.name.trim().toLowerCase() === trimmedName.toLowerCase())
    if (exists) {
      setError('Профиль с таким именем уже существует. Перейдите во вкладку «Войти».')
      return
    }

    const newUser: UserAccount = {
      id: createId(),
      name: trimmedName,
      gender,
      password: password.trim(),
      heightCm: heightCm ? Number(heightCm) : '',
      targetWeightKg: targetWeightKg ? Number(targetWeightKg) : '',
      programTitle: programTitle.trim() || 'Мои тренировки',
      createdAt: new Date().toISOString(),
      templates: getDefaultTemplates(gender),
      workouts: {},
    }

    onRegister(newUser)
  }

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    const target = users.find(
      (u) => u.name.trim().toLowerCase() === loginName.trim().toLowerCase(),
    )
    if (!target) {
      setError('Профиль с таким именем не найден.')
      return
    }
    if (target.password && target.password !== loginPassword.trim()) {
      setError('Неверный пароль или ПИН-код.')
      return
    }
    onLogin(target.id)
  }

  const handleQuickUserClick = (user: UserAccount) => {
    setError('')
    if (!user.password) {
      onLogin(user.id)
      return
    }
    setSelectedQuickUser(user)
    setQuickPassword('')
  }

  const handleQuickPasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedQuickUser) return
    if (selectedQuickUser.password !== quickPassword.trim()) {
      setError('Неверный пароль.')
      return
    }
    onLogin(selectedQuickUser.id)
  }

  return (
    <div className="auth-page" data-gender={activeThemeGender}>
      <div className="auth-shell">
        <aside className="auth-aside">
          <div>
            <div className="auth-brand">
              <span className="auth-brand-mark">
                <Dumbbell size={18} />
              </span>
              Forma
            </div>
          </div>

          <div>
            <h1>Личный дневник силовых тренировок</h1>
            <p>
              Фиксируйте вес перед тренировкой, рабочие килограммы и подходы по дням календаря.
              У каждого профиля своё расписание, программа и история прогресса.
            </p>
          </div>

          <ul className="auth-features">
            <li>
              <Scale size={16} />
              Взвешивание перед каждой тренировкой и график динамики
            </li>
            <li>
              <Dumbbell size={16} />4 упражнения в день с быстрым редактированием названий и весов
            </li>
            <li>
              <Calendar size={16} />
              Календарь тренировок и отдельные программы для мужчин и женщин
            </li>
            <li>
              <ShieldCheck size={16} />
              Все данные сохраняются локально для каждого аккаунта
            </li>
          </ul>
        </aside>

        <main className="auth-main">
          <div className="auth-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
              onClick={() => {
                setMode('register')
                setError('')
                setSelectedQuickUser(null)
              }}
            >
              Новый профиль
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
              onClick={() => {
                setMode('login')
                setError('')
              }}
            >
              Войти ({users.length})
            </button>
          </div>

          {error && <div className="error-banner">{error}</div>}

          {mode === 'register' ? (
            <form className="form-stack" onSubmit={handleRegisterSubmit}>
              <div>
                <label className="field-label" htmlFor="reg-name">
                  Имя
                </label>
                <input
                  id="reg-name"
                  className="input"
                  placeholder="Например, Данил или Анна"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoFocus
                />
              </div>

              <div>
                <span className="field-label">Пол и базовая программа</span>
                <div className="gender-grid">
                  <button
                    type="button"
                    className={`gender-option ${gender === 'male' ? 'selected' : ''}`}
                    onClick={() => setGender('male')}
                  >
                    <div className="gender-option-title">
                      Мужской
                      {gender === 'male' && <Check size={16} color="var(--accent)" />}
                    </div>
                    <div className="gender-option-sub">
                      Жим, тяги, ноги · 3 дня по 4 упражнения
                    </div>
                  </button>

                  <button
                    type="button"
                    className={`gender-option ${gender === 'female' ? 'selected' : ''}`}
                    onClick={() => setGender('female')}
                  >
                    <div className="gender-option-title">
                      Женский
                      {gender === 'female' && <Check size={16} color="var(--accent)" />}
                    </div>
                    <div className="gender-option-sub">
                      Ягодицы, спина, ноги · 3 дня по 4 упражнения
                    </div>
                  </button>
                </div>
              </div>

              <div>
                <label className="field-label" htmlFor="reg-program">
                  Название дневника / сезона
                </label>
                <input
                  id="reg-program"
                  className="input"
                  placeholder="Тренировки зима 2026"
                  value={programTitle}
                  onChange={(e) => setProgramTitle(e.target.value)}
                />
              </div>

              <div className="form-grid-2">
                <div>
                  <label className="field-label" htmlFor="reg-height">
                    Рост, см (необязательно)
                  </label>
                  <input
                    id="reg-height"
                    type="number"
                    className="input tabular"
                    placeholder="178"
                    value={heightCm}
                    onChange={(e) => setHeightCm(e.target.value)}
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="reg-target">
                    Целевой вес, кг
                  </label>
                  <input
                    id="reg-target"
                    type="number"
                    step="0.1"
                    className="input tabular"
                    placeholder={gender === 'male' ? '75.0' : '56.0'}
                    value={targetWeightKg}
                    onChange={(e) => setTargetWeightKg(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="field-label" htmlFor="reg-pass">
                  Пароль или ПИН-код (необязательно)
                </label>
                <input
                  id="reg-pass"
                  type="password"
                  className="input"
                  placeholder="Оставьте пустым для быстрого входа в один клик"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              <button type="submit" className="btn btn-primary" style={{ marginTop: 4 }}>
                <UserPlus size={16} />
                Создать профиль и открыть дневник
              </button>
            </form>
          ) : (
            <div className="form-stack">
              {users.length > 0 ? (
                <>
                  <div className="saved-profiles">
                    <span className="field-label">Сохранённые профили</span>
                    {users.map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        className="saved-profile-card"
                        onClick={() => handleQuickUserClick(u)}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                          <span className="user-avatar">{u.name.slice(0, 1).toUpperCase()}</span>
                          <div style={{ textAlign: 'left' }}>
                            <div style={{ fontWeight: 700, fontSize: 14.5 }}>{u.name}</div>
                            <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                              {u.gender === 'male' ? 'Мужской' : 'Женский'} ·{' '}
                              {pluralizeRecords(Object.keys(u.workouts).length)}
                            </div>
                          </div>
                        </div>
                        <ArrowRight size={16} color="var(--ink-muted)" />
                      </button>
                    ))}
                  </div>

                  {selectedQuickUser && (
                    <form
                      onSubmit={handleQuickPasswordSubmit}
                      style={{
                        padding: 14,
                        borderRadius: 12,
                        background: 'var(--bg)',
                        border: '1px solid var(--border)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 10,
                      }}
                    >
                      <div style={{ fontSize: 13.5, fontWeight: 600 }}>
                        Пароль для «{selectedQuickUser.name}»
                      </div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <input
                          type="password"
                          className="input"
                          placeholder="Введите пароль"
                          value={quickPassword}
                          onChange={(e) => setQuickPassword(e.target.value)}
                          autoFocus
                        />
                        <button type="submit" className="btn btn-primary">
                          Войти
                        </button>
                      </div>
                    </form>
                  )}

                  <div
                    style={{
                      borderTop: '1px solid var(--border)',
                      paddingTop: 14,
                      marginTop: 4,
                    }}
                  >
                    <form className="form-stack" onSubmit={handleLoginSubmit}>
                      <span className="field-label">Или войти по имени</span>
                      <div className="form-grid-2">
                        <input
                          className="input"
                          placeholder="Имя профиля"
                          value={loginName}
                          onChange={(e) => setLoginName(e.target.value)}
                        />
                        <input
                          type="password"
                          className="input"
                          placeholder="Пароль (если задан)"
                          value={loginPassword}
                          onChange={(e) => setLoginPassword(e.target.value)}
                        />
                      </div>
                      <button type="submit" className="btn btn-secondary">
                        <LogIn size={16} />
                        Войти
                      </button>
                    </form>
                  </div>
                </>
              ) : (
                <div style={{ textAlign: 'center', padding: '24px 8px' }}>
                  <p style={{ color: 'var(--ink-secondary)', marginBottom: 14, fontSize: 14 }}>
                    Пока нет ни одного профиля. Создайте свой первый аккаунт — это займёт 10 секунд.
                  </p>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => setMode('register')}
                  >
                    <UserPlus size={16} />
                    Создать профиль
                  </button>
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
