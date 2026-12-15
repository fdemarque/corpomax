export type Sex = 'male' | 'female'

export interface Macros {
  kcal: number
  protein: number
  carbs: number
  fat: number
  fiber: number
}

export interface Profile {
  id: string
  name: string
  email?: string
  sex: Sex
  birthYear?: number
  heightCm?: number
  weightKg: number
  weightGoalKg?: number
  waterGoalMl: number
  goals: Macros
  createdAt: string
  /** versão dos dados iniciais privados já aplicada a este perfil */
  seedId?: string
}

export type FoodUnit = 'g' | 'ml' | 'un'

export interface Food {
  id: string
  name: string
  unit: FoodUnit
  /** grams (or ml) of one unit when unit === 'un' */
  gramsPerUnit?: number
  /** macros per 100 g / 100 ml */
  per100: Macros
  custom?: boolean
}

export interface FoodPortion {
  foodId: string
  qty: number
}

export interface MealOption {
  id: string
  name: string
  items: FoodPortion[]
  notes?: string
}

export interface PlannedMeal {
  id: string
  name: string
  time: string // HH:MM
  items: FoodPortion[]
  notes?: string
  /** substituições prescritas (ex.: "Substituição 1") */
  alternatives?: MealOption[]
}

export interface DietPlan {
  meals: PlannedMeal[]
  notes?: string
}

export interface WorkoutExercise {
  id: string
  exerciseId: string
  sets: number
  reps: string
  load?: string
  restSec?: number
  notes?: string
}

export interface WorkoutSheet {
  id: string
  code: string
  name: string
  focus: string
  exercises: WorkoutExercise[]
}

export interface CardioPlanItem {
  id: string
  exerciseId: string
  minutes: number
  notes?: string
}

export interface WorkoutPlan {
  sheets: WorkoutSheet[]
  cardio: CardioPlanItem[]
  notes?: string
}

export interface MealLog {
  id: string
  mealId?: string
  name: string
  kind: 'plan' | 'custom'
  items: FoodPortion[]
  at: string // ISO
}

export interface WaterEntry {
  at: string
  ml: number
}

export interface CardioLog {
  id: string
  exerciseId: string
  minutes: number
  distanceKm?: number
  kcal?: number
  at: string
}

export interface WorkoutLog {
  sheetId: string
  done: string[] // WorkoutExercise ids
  loads: Record<string, string>
  startedAt: string
  finishedAt?: string
}

export interface DayLog {
  water: WaterEntry[]
  meals: MealLog[]
  workout?: WorkoutLog
  cardio: CardioLog[]
  weightKg?: number
}

export type Muscle =
  | 'peitoral'
  | 'dorsais'
  | 'trapezio'
  | 'deltoides'
  | 'biceps'
  | 'triceps'
  | 'antebraco'
  | 'abdomen'
  | 'obliquos'
  | 'lombar'
  | 'gluteos'
  | 'quadriceps'
  | 'posteriores'
  | 'adutores'
  | 'abdutores'
  | 'panturrilhas'
  | 'cardio'

export type ExerciseCategory = 'peito' | 'costas' | 'ombros' | 'bracos' | 'pernas' | 'core' | 'cardio'

export interface ExerciseDef {
  id: string
  name: string
  category: ExerciseCategory
  equipment: string
  primary: Muscle[]
  secondary: Muscle[]
  execution: string
  tips?: string
  /** id of the animation in the rig library */
  animation: string
  custom?: boolean
}

export interface AppData {
  version: 1
  profiles: Profile[]
  foods: Food[]
  diets: Record<string, DietPlan>
  workouts: Record<string, WorkoutPlan>
  /** key: `${profileId}|${yyyy-mm-dd}` */
  logs: Record<string, DayLog>
  exercises: ExerciseDef[]
  /** per-entity modification timestamps, used to merge with Google Sheets */
  meta: Record<string, number>
}
