import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { BASE_EXERCISES } from '../data/exercises'
import { BASE_FOODS } from '../data/foods'
import { exampleDiet, exampleProfile, exampleWorkout } from '../data/seed'
import type { AppData, CardioLog, DayLog, DietPlan, ExerciseDef, Food, MealLog, Profile, WorkoutPlan } from '../lib/types'
import { emptyDay, logKey, todayKey, uid } from '../lib/util'

export interface Session {
  mode: 'google' | 'local'
  email?: string
  name?: string
  picture?: string
}

export type SyncStatus = 'idle' | 'syncing' | 'ok' | 'error' | 'offline' | 'disconnected'

interface State {
  data: AppData
  activeProfileId: string | null
  session: Session | null
  unlocked: boolean
  sync: { status: SyncStatus; lastSync?: number; error?: string; spreadsheetId?: string }

  // sessão
  setSession: (s: Session | null) => void
  setUnlocked: (v: boolean) => void
  setSync: (s: Partial<State['sync']>) => void

  // perfis
  setActiveProfile: (id: string) => void
  ensureProfileFor: (email?: string, name?: string) => void
  upsertProfile: (p: Profile) => void
  addProfile: (name: string, sex: Profile['sex'], email?: string) => string
  removeProfile: (id: string) => void

  // diário
  day: (date?: string, pid?: string) => DayLog
  addWater: (ml: number) => void
  undoWater: () => void
  logMeal: (m: Omit<MealLog, 'id' | 'at'> & { at?: string }) => void
  removeMeal: (id: string) => void
  toggleExercise: (sheetId: string, weId: string) => void
  setLoad: (sheetId: string, weId: string, load: string) => void
  finishWorkout: () => void
  resetWorkout: () => void
  addCardio: (c: Omit<CardioLog, 'id' | 'at'>) => void
  removeCardio: (id: string) => void
  logWeight: (kg: number) => void

  // planos e cadastros
  setDiet: (pid: string, d: DietPlan) => void
  setWorkoutPlan: (pid: string, w: WorkoutPlan) => void
  upsertFood: (f: Food) => void
  removeFood: (id: string) => void
  upsertExercise: (e: ExerciseDef) => void
  removeExercise: (id: string) => void

  replaceData: (d: AppData) => void
}

export const initialData = (): AppData => ({
  version: 1,
  profiles: [],
  foods: BASE_FOODS,
  diets: {},
  workouts: {},
  logs: {},
  exercises: BASE_EXERCISES,
  meta: {},
})

const touch = (d: AppData, ...keys: string[]): AppData => {
  const now = Date.now()
  const meta = { ...d.meta }
  for (const k of keys) meta[k] = now
  return { ...d, meta }
}

export const useApp = create<State>()(
  persist(
    (set, get) => {
      const pid = () => get().activeProfileId ?? get().data.profiles[0]?.id ?? ''
      const mutateDay = (fn: (d: DayLog) => DayLog, date = todayKey()) => {
        const key = logKey(pid(), date)
        set((s) => {
          const cur = s.data.logs[key] ?? emptyDay()
          const data = { ...s.data, logs: { ...s.data.logs, [key]: fn(cur) } }
          return { data: touch(data, `log:${key}`) }
        })
      }
      const mutate = (fn: (d: AppData) => AppData, ...keys: string[]) => set((s) => ({ data: touch(fn(s.data), ...keys) }))

      return {
        data: initialData(),
        activeProfileId: null,
        session: null,
        unlocked: false,
        sync: { status: 'idle' },

        setSession: (session) => set({ session }),
        setUnlocked: (unlocked) => set({ unlocked }),
        setSync: (s) => set((st) => ({ sync: { ...st.sync, ...s } })),

        setActiveProfile: (id) => set({ activeProfileId: id }),
        ensureProfileFor: (email, name) => {
          const { data, activeProfileId } = get()
          const byEmail = email ? data.profiles.find((p) => p.email?.toLowerCase() === email.toLowerCase()) : undefined
          if (byEmail) return set({ activeProfileId: byEmail.id })
          if (activeProfileId && data.profiles.some((p) => p.id === activeProfileId)) return
          if (data.profiles.length) return set({ activeProfileId: data.profiles[0].id })
          get().addProfile(name?.split(' ')[0] ?? 'Você', 'male', email)
        },
        upsertProfile: (p) =>
          mutate((d) => ({ ...d, profiles: d.profiles.some((x) => x.id === p.id) ? d.profiles.map((x) => (x.id === p.id ? p : x)) : [...d.profiles, p] }), 'profiles'),
        addProfile: (name, sex, email) => {
          const p = exampleProfile(name, sex, email)
          mutate(
            (d) => ({ ...d, profiles: [...d.profiles, p], diets: { ...d.diets, [p.id]: exampleDiet() }, workouts: { ...d.workouts, [p.id]: exampleWorkout() } }),
            'profiles',
            `diet:${p.id}`,
            `workout:${p.id}`,
          )
          set({ activeProfileId: p.id })
          return p.id
        },
        removeProfile: (id) => {
          mutate((d) => ({ ...d, profiles: d.profiles.filter((p) => p.id !== id) }), 'profiles')
          if (get().activeProfileId === id) set({ activeProfileId: get().data.profiles[0]?.id ?? null })
        },

        day: (date = todayKey(), p = pid()) => get().data.logs[logKey(p, date)] ?? emptyDay(),
        addWater: (ml) => mutateDay((d) => ({ ...d, water: [...d.water, { at: new Date().toISOString(), ml }] })),
        undoWater: () => mutateDay((d) => ({ ...d, water: d.water.slice(0, -1) })),
        logMeal: (m) => mutateDay((d) => ({ ...d, meals: [...d.meals, { ...m, id: uid(), at: m.at ?? new Date().toISOString() }] })),
        removeMeal: (id) => mutateDay((d) => ({ ...d, meals: d.meals.filter((m) => m.id !== id) })),
        toggleExercise: (sheetId, weId) =>
          mutateDay((d) => {
            const w = d.workout?.sheetId === sheetId ? d.workout : { sheetId, done: [], loads: {}, startedAt: new Date().toISOString() }
            const done = w.done.includes(weId) ? w.done.filter((x) => x !== weId) : [...w.done, weId]
            return { ...d, workout: { ...w, done } }
          }),
        setLoad: (sheetId, weId, load) =>
          mutateDay((d) => {
            const w = d.workout?.sheetId === sheetId ? d.workout : { sheetId, done: [], loads: {}, startedAt: new Date().toISOString() }
            return { ...d, workout: { ...w, loads: { ...w.loads, [weId]: load } } }
          }),
        finishWorkout: () => mutateDay((d) => (d.workout ? { ...d, workout: { ...d.workout, finishedAt: new Date().toISOString() } } : d)),
        resetWorkout: () => mutateDay((d) => ({ ...d, workout: undefined })),
        addCardio: (c) => mutateDay((d) => ({ ...d, cardio: [...d.cardio, { ...c, id: uid(), at: new Date().toISOString() }] })),
        removeCardio: (id) => mutateDay((d) => ({ ...d, cardio: d.cardio.filter((c) => c.id !== id) })),
        logWeight: (kg) => {
          mutateDay((d) => ({ ...d, weightKg: kg }))
          const p = get().data.profiles.find((x) => x.id === pid())
          if (p) get().upsertProfile({ ...p, weightKg: kg })
        },

        setDiet: (p, diet) => mutate((d) => ({ ...d, diets: { ...d.diets, [p]: diet } }), `diet:${p}`),
        setWorkoutPlan: (p, w) => mutate((d) => ({ ...d, workouts: { ...d.workouts, [p]: w } }), `workout:${p}`),
        upsertFood: (f) => mutate((d) => ({ ...d, foods: d.foods.some((x) => x.id === f.id) ? d.foods.map((x) => (x.id === f.id ? f : x)) : [...d.foods, f] }), 'foods'),
        removeFood: (id) => mutate((d) => ({ ...d, foods: d.foods.filter((f) => f.id !== id) }), 'foods'),
        upsertExercise: (e) =>
          mutate((d) => ({ ...d, exercises: d.exercises.some((x) => x.id === e.id) ? d.exercises.map((x) => (x.id === e.id ? e : x)) : [...d.exercises, e] }), 'exercises'),
        removeExercise: (id) => mutate((d) => ({ ...d, exercises: d.exercises.filter((e) => e.id !== id) }), 'exercises'),

        replaceData: (data) => set({ data }),
      }
    },
    {
      name: 'corpomax',
      version: 1,
      partialize: (s) => ({ data: s.data, activeProfileId: s.activeProfileId, session: s.session, sync: { spreadsheetId: s.sync.spreadsheetId, lastSync: s.sync.lastSync, status: 'idle' as SyncStatus } }),
      merge: (persisted, current) => {
        const p = persisted as Partial<State>
        const data = { ...current.data, ...(p.data ?? {}) }
        // garante que novos alimentos/exercícios base apareçam após atualizações do app
        const foodIds = new Set(data.foods.map((f) => f.id))
        data.foods = [...data.foods, ...BASE_FOODS.filter((f) => !foodIds.has(f.id))]
        const exIds = new Set(data.exercises.map((e) => e.id))
        data.exercises = [...data.exercises, ...BASE_EXERCISES.filter((e) => !exIds.has(e.id))]
        return { ...current, ...p, data, sync: { ...current.sync, ...(p.sync ?? {}) } }
      },
    },
  ),
)

// ---------- seletores ----------
export const useProfile = () => useApp((s) => s.data.profiles.find((p) => p.id === s.activeProfileId) ?? s.data.profiles[0])
export const useFoodMap = () => {
  const foods = useApp((s) => s.data.foods)
  return useMemoMap(foods)
}
const cache = new WeakMap<Food[], Map<string, Food>>()
function useMemoMap(foods: Food[]) {
  let m = cache.get(foods)
  if (!m) {
    m = new Map(foods.map((f) => [f.id, f]))
    cache.set(foods, m)
  }
  return m
}
export const useToday = (date = todayKey()) => {
  const p = useProfile()
  return useApp((s) => (p ? s.data.logs[logKey(p.id, date)] : undefined)) ?? EMPTY
}
const EMPTY = emptyDay()
export const useExerciseMap = () => {
  const ex = useApp((s) => s.data.exercises)
  let m = exCache.get(ex)
  if (!m) {
    m = new Map(ex.map((e) => [e.id, e]))
    exCache.set(ex, m)
  }
  return m
}
const exCache = new WeakMap<ExerciseDef[], Map<string, ExerciseDef>>()
