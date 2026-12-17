import type { Gender, WorkoutLog, WorkoutTemplate } from './types'

export function createId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)
}

export function getDefaultTemplates(gender: Gender): WorkoutTemplate[] {
  if (gender === 'female') {
    return [
      {
        id: 'tpl-f-1',
        name: 'День 1 · Ягодицы и ноги',
        exercises: [
          { name: 'Ягодичный мостик', defaultWeight: 40, defaultSets: 4, defaultReps: 12 },
          { name: 'Румынская тяга с гантелями', defaultWeight: 12, defaultSets: 3, defaultReps: 12 },
          { name: 'Сгибание голени в тренажёре', defaultWeight: 20, defaultSets: 3, defaultReps: 12 },
          { name: 'Отведение ноги в кроссовере', defaultWeight: 10, defaultSets: 3, defaultReps: 15 },
        ],
      },
      {
        id: 'tpl-f-2',
        name: 'День 2 · Спина и плечи',
        exercises: [
          { name: 'Вертикальная тяга', defaultWeight: 25, defaultSets: 4, defaultReps: 12 },
          { name: 'Горизонтальная тяга блока', defaultWeight: 22, defaultSets: 3, defaultReps: 12 },
          { name: 'Махи гантелями в стороны', defaultWeight: 4, defaultSets: 3, defaultReps: 15 },
          { name: 'Трицепс канат', defaultWeight: 12, defaultSets: 3, defaultReps: 15 },
        ],
      },
      {
        id: 'tpl-f-3',
        name: 'День 3 · Нижняя часть и кор',
        exercises: [
          { name: 'Жим ногами', defaultWeight: 45, defaultSets: 4, defaultReps: 12 },
          { name: 'Выпады с гантелями', defaultWeight: 8, defaultSets: 3, defaultReps: 12 },
          { name: 'Разгибания квадрицепс', defaultWeight: 20, defaultSets: 3, defaultReps: 12 },
          { name: 'Гиперэкстензия', defaultWeight: 5, defaultSets: 3, defaultReps: 15 },
        ],
      },
    ]
  }

  // Male defaults based directly on the user's real workout log
  return [
    {
      id: 'tpl-m-1',
      name: 'День 1 · Спина и трицепс',
      exercises: [
        { name: 'Вертикальная тяга', defaultWeight: 33, defaultSets: 4, defaultReps: 12 },
        { name: 'Сгибание голени', defaultWeight: 20, defaultSets: 3, defaultReps: 12 },
        { name: 'Бабочка', defaultWeight: 33, defaultSets: 3, defaultReps: 12 },
        { name: 'Трицепс канат', defaultWeight: 18, defaultSets: 3, defaultReps: 15 },
      ],
    },
    {
      id: 'tpl-m-2',
      name: 'День 2 · Ноги и грудь',
      exercises: [
        { name: 'Жим ногами', defaultWeight: 50, defaultSets: 4, defaultReps: 12 },
        { name: 'Горизонтальный жим', defaultWeight: 27, defaultSets: 3, defaultReps: 12 },
        { name: 'Жим гантелей в наклоне', defaultWeight: 8, defaultSets: 3, defaultReps: 10 },
        { name: 'Тяга на заднюю дельту в наклоне', defaultWeight: 4, defaultSets: 3, defaultReps: 12 },
      ],
    },
    {
      id: 'tpl-m-3',
      name: 'День 3 · Жим и руки',
      exercises: [
        { name: 'Жим лёжа', defaultWeight: 40, defaultSets: 4, defaultReps: 10 },
        { name: 'Разгибания квадрицепс', defaultWeight: 30, defaultSets: 3, defaultReps: 12 },
        { name: 'Жим на плечи', defaultWeight: 5, defaultSets: 3, defaultReps: 12 },
        { name: 'Бицепс молотки', defaultWeight: 5, defaultSets: 3, defaultReps: 12 },
      ],
    },
  ]
}

export const EXERCISE_SUGGESTIONS: Record<Gender, string[]> = {
  male: [
    'Вертикальная тяга',
    'Сгибание голени',
    'Бабочка',
    'Трицепс канат',
    'Жим ногами',
    'Горизонтальный жим',
    'Жим гантелей в наклоне',
    'Тяга на заднюю дельту в наклоне',
    'Жим лёжа',
    'Разгибания квадрицепс',
    'Жим на плечи',
    'Бицепс молотки',
    'Тяга штанги в наклоне',
    'Подтягивания',
    'Приседания со штангой',
    'Становая тяга',
    'Подъём гантелей на бицепс',
    'Французский жим',
    'Махи гантелями в стороны',
    'Скручивания на пресс',
  ],
  female: [
    'Ягодичный мостик',
    'Румынская тяга с гантелями',
    'Сгибание голени в тренажёре',
    'Отведение ноги в кроссовере',
    'Вертикальная тяга',
    'Горизонтальная тяга блока',
    'Махи гантелями в стороны',
    'Трицепс канат',
    'Жим ногами',
    'Выпады с гантелями',
    'Разгибания квадрицепс',
    'Гиперэкстензия',
    'Приседания в Смите',
    'Болгарские выпады',
    'Сведение ног в тренажёре',
    'Разведение ног в тренажёре',
    'Жим гантелей на плечи',
    'Планка',
  ],
}

export function createWorkoutFromTemplate(date: string, template: WorkoutTemplate, prevBodyWeight?: number | ''): WorkoutLog {
  return {
    date,
    title: template.name,
    templateId: template.id,
    bodyWeight: prevBodyWeight ?? '',
    exercises: template.exercises.map((ex) => ({
      id: createId(),
      name: ex.name,
      sets: Array.from({ length: ex.defaultSets }, () => ({
        id: createId(),
        weight: ex.defaultWeight ?? '',
        reps: ex.defaultReps,
        done: false,
      })),
    })),
    note: '',
    updatedAt: new Date().toISOString(),
  }
}

export function createBlankWorkout(date: string, prevBodyWeight?: number | ''): WorkoutLog {
  return {
    date,
    title: 'Тренировка',
    bodyWeight: prevBodyWeight ?? '',
    exercises: Array.from({ length: 4 }, (_, i) => ({
      id: createId(),
      name: `Упражнение ${i + 1}`,
      sets: Array.from({ length: 3 }, () => ({
        id: createId(),
        weight: '',
        reps: 12,
        done: false,
      })),
    })),
    note: '',
    updatedAt: new Date().toISOString(),
  }
}
