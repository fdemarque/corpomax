import type { AppData, DayLog, PlannedMeal, WorkoutPlan, WorkoutSheet } from './types'
import { minutesOf, nowMinutes, todayKey } from './util'

export function lastWorkouts(data: AppData, pid: string) {
  return Object.entries(data.logs)
    .filter(([k, v]) => k.startsWith(pid + '|') && v.workout)
    .map(([k, v]) => ({ date: k.split('|')[1], log: v.workout! }))
    .sort((a, b) => (a.date < b.date ? 1 : -1))
}

export function suggestedSheet(data: AppData, pid: string, plan?: WorkoutPlan): WorkoutSheet | undefined {
  if (!plan?.sheets.length) return undefined
  const today = data.logs[`${pid}|${todayKey()}`]
  if (today?.workout) return plan.sheets.find((s) => s.id === today.workout!.sheetId) ?? plan.sheets[0]
  const last = lastWorkouts(data, pid)[0]
  if (!last) return plan.sheets[0]
  const i = plan.sheets.findIndex((s) => s.id === last.log.sheetId)
  return plan.sheets[(i + 1) % plan.sheets.length]
}

export function lastDoneDate(data: AppData, pid: string, sheetId: string) {
  return lastWorkouts(data, pid).find((w) => w.log.sheetId === sheetId)?.date
}

export type MealStatus = 'done' | 'late' | 'next' | 'upcoming'

export function mealStatuses(meals: PlannedMeal[], day: DayLog): Record<string, MealStatus> {
  const now = nowMinutes()
  const out: Record<string, MealStatus> = {}
  let nextAssigned = false
  const sorted = [...meals].sort((a, b) => minutesOf(a.time) - minutesOf(b.time))
  for (const m of sorted) {
    if (day.meals.some((l) => l.mealId === m.id)) out[m.id] = 'done'
    else if (minutesOf(m.time) + 45 < now) out[m.id] = 'late'
    else if (!nextAssigned) {
      out[m.id] = 'next'
      nextAssigned = true
    } else out[m.id] = 'upcoming'
  }
  return out
}

/** Quanto de água seria o "ideal" até agora, distribuindo a meta entre 7h e 22h. */
export function waterPace(goal: number) {
  const start = 7 * 60
  const end = 22 * 60
  const f = Math.max(0, Math.min(1, (nowMinutes() - start) / (end - start)))
  return Math.round((goal * f) / 50) * 50
}

export const relDate = (iso?: string) => {
  if (!iso) return 'nunca'
  const d = new Date(iso + 'T12:00:00')
  const diff = Math.round((new Date(todayKey() + 'T12:00:00').getTime() - d.getTime()) / 86400000)
  if (diff === 0) return 'hoje'
  if (diff === 1) return 'ontem'
  if (diff < 7) return `há ${diff} dias`
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })
}
