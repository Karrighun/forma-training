export type Gender = 'male' | 'female'

export interface SetEntry {
  id: string
  weight: number | ''
  reps: number | ''
  done?: boolean
}

export interface ExerciseEntry {
  id: string
  name: string
  sets: SetEntry[]
  note?: string
}

export interface WorkoutLog {
  date: string // YYYY-MM-DD
  title: string
  templateId?: string
  bodyWeight: number | ''
  exercises: ExerciseEntry[]
  note?: string
  updatedAt: string
}

export interface WorkoutTemplate {
  id: string
  name: string
  exercises: Array<{
    name: string
    defaultWeight?: number
    defaultSets: number
    defaultReps: number
  }>
}

export interface UserAccount {
  id: string
  name: string
  gender: Gender
  password: string // simple local password / PIN (can be empty if user skips)
  heightCm?: number | ''
  targetWeightKg?: number | ''
  programTitle: string
  createdAt: string
  templates: WorkoutTemplate[]
  workouts: Record<string, WorkoutLog> // keyed by YYYY-MM-DD
}

export interface Database {
  users: UserAccount[]
}
