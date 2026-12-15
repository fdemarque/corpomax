import type { DayLog, Food, FoodPortion, Macros } from './types'

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)

export const todayKey = (d = new Date()) => {
  const z = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`
}
export const logKey = (profileId: string, date = todayKey()) => `${profileId}|${date}`

export const emptyDay = (): DayLog => ({ water: [], meals: [], cardio: [] })

export const ZERO: Macros = { kcal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 }
export const addMacros = (a: Macros, b: Macros): Macros => ({
  kcal: a.kcal + b.kcal,
  protein: a.protein + b.protein,
  carbs: a.carbs + b.carbs,
  fat: a.fat + b.fat,
  fiber: a.fiber + b.fiber,
})

export const gramsOf = (food: Food, qty: number) => (food.unit === 'un' ? qty * (food.gramsPerUnit ?? 100) : qty)

export function portionMacros(food: Food | undefined, qty: number): Macros {
  if (!food) return ZERO
  const f = gramsOf(food, qty) / 100
  const p = food.per100
  return { kcal: p.kcal * f, protein: p.protein * f, carbs: p.carbs * f, fat: p.fat * f, fiber: p.fiber * f }
}

export function itemsMacros(items: FoodPortion[], foods: Map<string, Food>): Macros {
  return items.reduce((acc, it) => addMacros(acc, portionMacros(foods.get(it.foodId), it.qty)), ZERO)
}

export function dayMacros(day: DayLog | undefined, foods: Map<string, Food>): Macros {
  if (!day) return ZERO
  return day.meals.reduce((acc, m) => addMacros(acc, itemsMacros(m.items, foods)), ZERO)
}

export const waterTotal = (day?: DayLog) => (day ? day.water.reduce((s, w) => s + w.ml, 0) : 0)

export const unitLabel = (food?: Food) => (!food ? '' : food.unit === 'un' ? 'un' : food.unit)

export const fmt = (n: number, d = 0) => n.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d })

export const minutesOf = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + (m || 0)
}
export const nowMinutes = () => {
  const d = new Date()
  return d.getHours() * 60 + d.getMinutes()
}

export const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim()

export function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'
}

export const longDate = (d = new Date()) =>
  d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
