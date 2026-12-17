import type { Database, ExerciseEntry, WorkoutLog } from './types'

const LS_KEY = 'forma_training_db_v1'
const SESSION_KEY = 'forma_active_user_id_v1'

export async function loadDatabase(): Promise<Database> {
  // Try local file-backed API first
  try {
    const res = await fetch('/api/db', { cache: 'no-store' })
    if (res.ok) {
      const data = (await res.json()) as Database
      if (data && Array.isArray(data.users)) {
        localStorage.setItem(LS_KEY, JSON.stringify(data))
        return data
      }
    }
  } catch {
    // Fallback to localStorage if opened statically
  }

  try {
    const raw = localStorage.getItem(LS_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Database
      if (parsed && Array.isArray(parsed.users)) return parsed
    }
  } catch {
    // Ignore parse error
  }

  return { users: [] }
}

export async function saveDatabase(db: Database): Promise<void> {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(db))
  } catch {
    // Ignore quota errors
  }

  try {
    await fetch('/api/db', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(db),
    })
  } catch {
    // Static mode fallback — already persisted to localStorage
  }
}

export function getSavedSessionUserId(): string | null {
  try {
    return localStorage.getItem(SESSION_KEY)
  } catch {
    return null
  }
}

export function setSavedSessionUserId(userId: string | null): void {
  try {
    if (userId) {
      localStorage.setItem(SESSION_KEY, userId)
    } else {
      localStorage.removeItem(SESSION_KEY)
    }
  } catch {
    // Ignore
  }
}

export function toDateKey(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, (m || 1) - 1, d || 1)
}

export function formatRussianDateFull(key: string): string {
  const d = parseDateKey(key)
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    weekday: 'long',
  }).format(d)
}

export function formatRussianDateShort(key: string): string {
  const [y, m, d] = key.split('-')
  return `${d}.${m}.${y}`
}

export function formatMonthTitle(year: number, monthIndex: number): string {
  const str = new Intl.DateTimeFormat('ru-RU', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(year, monthIndex, 1))
  return str.charAt(0).toUpperCase() + str.slice(1)
}

export function formatExerciseNotation(ex: ExerciseEntry): string {
  const filled = ex.sets.filter((s) => s.weight !== '' || s.reps !== '')
  if (filled.length === 0) return 'Нет данных'

  const weights = filled.map((s) => (s.weight === '' ? '—' : String(s.weight)))
  const reps = filled.map((s) => (s.reps === '' ? '—' : String(s.reps)))

  const allSameWeight = weights.every((w) => w === weights[0]) && weights[0] !== '—'
  const allSameReps = reps.every((r) => r === reps[0]) && reps[0] !== '—'

  if (allSameWeight && allSameReps) {
    return `${weights[0]} кг · ${filled.length} × ${reps[0]}`
  }
  if (allSameWeight) {
    return `${weights[0]} кг · ${reps.join(' / ')}`
  }
  if (allSameReps) {
    return `${weights.join(' - ')} кг × ${reps[0]}`
  }
  return filled.map((s) => `${s.weight === '' ? '—' : s.weight}×${s.reps === '' ? '—' : s.reps}`).join(', ')
}

export function calcExerciseVolume(ex: ExerciseEntry): number {
  return ex.sets.reduce((acc, s) => {
    const w = typeof s.weight === 'number' ? s.weight : 0
    const r = typeof s.reps === 'number' ? s.reps : 0
    return acc + w * r
  }, 0)
}

export function calcWorkoutVolume(log: WorkoutLog): number {
  return log.exercises.reduce((acc, ex) => acc + calcExerciseVolume(ex), 0)
}

export function findPreviousExercise(
  workouts: Record<string, WorkoutLog>,
  currentDate: string,
  exerciseName: string,
): { date: string; entry: ExerciseEntry } | null {
  const normalized = exerciseName.trim().toLowerCase()
  if (!normalized) return null

  const prevDates = Object.keys(workouts)
    .filter((d) => d < currentDate)
    .sort((a, b) => (a < b ? 1 : -1))

  for (const d of prevDates) {
    const match = workouts[d].exercises.find((e) => e.name.trim().toLowerCase() === normalized)
    if (match && match.sets.some((s) => s.weight !== '')) {
      return { date: d, entry: match }
    }
  }
  return null
}

export function getExerciseMaxWeight(ex: ExerciseEntry): number | null {
  const nums = ex.sets
    .map((s) => (typeof s.weight === 'number' ? s.weight : null))
    .filter((v): v is number => v !== null)
  if (nums.length === 0) return null
  return Math.max(...nums)
}

export function getExerciseWeightDelta(
  workouts: Record<string, WorkoutLog>,
  currentDate: string,
  ex: ExerciseEntry,
): { prevWeight: number; prevDate: string; delta: number } | null {
  const currentMax = getExerciseMaxWeight(ex)
  if (currentMax === null) return null
  const prev = findPreviousExercise(workouts, currentDate, ex.name)
  if (!prev) return null
  const prevMax = getExerciseMaxWeight(prev.entry)
  if (prevMax === null) return null
  return {
    prevWeight: prevMax,
    prevDate: prev.date,
    delta: Number((currentMax - prevMax).toFixed(1)),
  }
}

export function hasWorkoutWeightIncrease(
  workouts: Record<string, WorkoutLog>,
  log: WorkoutLog,
): boolean {
  return log.exercises.some((ex) => {
    const info = getExerciseWeightDelta(workouts, log.date, ex)
    return info !== null && info.delta > 0
  })
}

export function findPreviousBodyWeight(
  workouts: Record<string, WorkoutLog>,
  currentDate: string,
): { date: string; weight: number } | null {
  const prevDates = Object.keys(workouts)
    .filter((d) => d < currentDate && typeof workouts[d].bodyWeight === 'number')
    .sort((a, b) => (a < b ? 1 : -1))

  if (prevDates.length === 0) return null
  const w = workouts[prevDates[0]].bodyWeight
  return typeof w === 'number' ? { date: prevDates[0], weight: w } : null
}
