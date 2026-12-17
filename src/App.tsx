import { useEffect, useState } from 'react'
import { CalendarDays, Dumbbell, Layers, LogOut, Pencil, TrendingUp } from 'lucide-react'
import type { Database, UserAccount, WorkoutLog } from './types'
import {
  getSavedSessionUserId,
  loadDatabase,
  parseDateKey,
  saveDatabase,
  setSavedSessionUserId,
  toDateKey,
} from './storage'
import { AuthScreen } from './components/AuthScreen'
import { CalendarPanel } from './components/CalendarPanel'
import { WorkoutEditor } from './components/WorkoutEditor'
import { ProgressView } from './components/ProgressView'
import { TemplatesView } from './components/TemplatesView'

type Tab = 'journal' | 'progress' | 'templates'

export function App() {
  const [db, setDb] = useState<Database>({ users: [] })
  const [loaded, setLoaded] = useState(false)
  const [activeUserId, setActiveUserId] = useState<string | null>(null)
  const [tab, setTab] = useState<Tab>('journal')

  const today = new Date()
  const [selectedDate, setSelectedDate] = useState<string>(toDateKey(today))
  const [viewYear, setViewYear] = useState<number>(today.getFullYear())
  const [viewMonth, setViewMonth] = useState<number>(today.getMonth())

  const [editingTitle, setEditingTitle] = useState(false)

  useEffect(() => {
    let mounted = true
    loadDatabase().then((data) => {
      if (!mounted) return
      setDb(data)
      const savedId = getSavedSessionUserId()
      if (savedId && data.users.some((u) => u.id === savedId)) {
        setActiveUserId(savedId)
      }
      setLoaded(true)
    })
    return () => {
      mounted = false
    }
  }, [])

  const activeUser = db.users.find((u) => u.id === activeUserId) ?? null

  // Sync theme attribute on <html>
  useEffect(() => {
    if (activeUser) {
      document.documentElement.setAttribute('data-gender', activeUser.gender)
    } else {
      document.documentElement.removeAttribute('data-gender')
    }
  }, [activeUser?.gender])

  const commitDb = (nextDb: Database) => {
    setDb(nextDb)
    void saveDatabase(nextDb)
  }

  const handleRegister = (newUser: UserAccount) => {
    const nextDb: Database = { users: [...db.users, newUser] }
    commitDb(nextDb)
    setActiveUserId(newUser.id)
    setSavedSessionUserId(newUser.id)
    setTab('journal')

    // Jump to latest sample workout if present, else today
    const keys = Object.keys(newUser.workouts).sort()
    if (keys.length > 0) {
      const latest = keys[keys.length - 1]
      const d = parseDateKey(latest)
      setSelectedDate(latest)
      setViewYear(d.getFullYear())
      setViewMonth(d.getMonth())
    }
  }

  const handleLogin = (userId: string) => {
    setActiveUserId(userId)
    setSavedSessionUserId(userId)
    setTab('journal')
  }

  const handleLogout = () => {
    setActiveUserId(null)
    setSavedSessionUserId(null)
    setTab('journal')
  }

  const handleUpdateUser = (updated: UserAccount) => {
    const nextDb: Database = {
      users: db.users.map((u) => (u.id === updated.id ? updated : u)),
    }
    commitDb(nextDb)
  }

  const handleSaveWorkout = (log: WorkoutLog) => {
    if (!activeUser) return
    handleUpdateUser({
      ...activeUser,
      workouts: {
        ...activeUser.workouts,
        [log.date]: log,
      },
    })
  }

  const handleDeleteWorkout = (dateKey: string) => {
    if (!activeUser) return
    const nextWorkouts = { ...activeUser.workouts }
    delete nextWorkouts[dateKey]
    handleUpdateUser({
      ...activeUser,
      workouts: nextWorkouts,
    })
  }

  const handleOpenDate = (dateKey: string) => {
    const d = parseDateKey(dateKey)
    setSelectedDate(dateKey)
    setViewYear(d.getFullYear())
    setViewMonth(d.getMonth())
    setTab('journal')
  }

  if (!loaded) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          color: 'var(--ink-muted)',
          fontSize: 14,
        }}
      >
        Загрузка дневника…
      </div>
    )
  }

  if (!activeUser) {
    return (
      <AuthScreen
        users={db.users}
        onRegister={handleRegister}
        onLogin={handleLogin}
      />
    )
  }

  return (
    <div data-gender={activeUser.gender} style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <header className="app-topbar">
        <div className="app-topbar-inner">
          <div className="topbar-left">
            <div className="logo-badge">
              <Dumbbell size={18} />
            </div>

            <div className="program-title-wrap">
              {editingTitle ? (
                <input
                  className="program-title-input"
                  value={activeUser.programTitle}
                  onChange={(e) =>
                    handleUpdateUser({ ...activeUser, programTitle: e.target.value })
                  }
                  onBlur={() => setEditingTitle(false)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === 'Escape') setEditingTitle(false)
                  }}
                  autoFocus
                />
              ) : (
                <button
                  type="button"
                  className="program-title-btn"
                  onClick={() => setEditingTitle(true)}
                  title="Нажмите, чтобы переименовать дневник"
                >
                  <span>{activeUser.programTitle || 'Мои тренировки'}</span>
                  <Pencil size={13} color="var(--ink-muted)" />
                </button>
              )}
            </div>
          </div>

          <nav className="nav-pills" aria-label="Разделы">
            <button
              type="button"
              className={`nav-pill ${tab === 'journal' ? 'active' : ''}`}
              onClick={() => setTab('journal')}
            >
              <CalendarDays size={15} />
              Дневник
            </button>
            <button
              type="button"
              className={`nav-pill ${tab === 'progress' ? 'active' : ''}`}
              onClick={() => setTab('progress')}
            >
              <TrendingUp size={15} />
              Прогресс
            </button>
            <button
              type="button"
              className={`nav-pill ${tab === 'templates' ? 'active' : ''}`}
              onClick={() => setTab('templates')}
            >
              <Layers size={15} />
              Программы
            </button>
          </nav>

          <div className="user-chip">
            <span className="user-avatar">{activeUser.name.slice(0, 1).toUpperCase()}</span>
            <div className="user-meta">
              <span className="user-name">{activeUser.name}</span>
              <span className="user-gender-tag">
                {activeUser.gender === 'male' ? 'Мужской профиль' : 'Женский профиль'}
              </span>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={handleLogout}
              title="Сменить аккаунт или выйти"
              aria-label="Сменить аккаунт"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </header>

      <main className="app-container">
        {tab === 'journal' && (
          <div className="journal-grid">
            <CalendarPanel
              selectedDate={selectedDate}
              viewYear={viewYear}
              viewMonth={viewMonth}
              workouts={activeUser.workouts}
              onSelectDate={setSelectedDate}
              onChangeMonth={(y, m) => {
                setViewYear(y)
                setViewMonth(m)
              }}
            />
            <WorkoutEditor
              dateKey={selectedDate}
              gender={activeUser.gender}
              workout={activeUser.workouts[selectedDate]}
              allWorkouts={activeUser.workouts}
              templates={activeUser.templates}
              onSaveWorkout={handleSaveWorkout}
              onDeleteWorkout={handleDeleteWorkout}
            />
          </div>
        )}

        {tab === 'progress' && (
          <ProgressView user={activeUser} onOpenDate={handleOpenDate} />
        )}

        {tab === 'templates' && (
          <TemplatesView user={activeUser} onUpdateUser={handleUpdateUser} />
        )}
      </main>
    </div>
  )
}

export default App
