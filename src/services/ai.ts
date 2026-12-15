// Ponte para a IA (Google Gemini) via função serverless /api/ai.
// A chave fica só no servidor (variável GEMINI_API_KEY na Vercel).
import type { Food, FoodPortion, Macros } from '../lib/types'
import { normalize, uid } from '../lib/util'
import { getStoredToken } from './google'

export interface AiItem {
  name: string
  grams: number
  kcal: number
  protein: number
  carbs: number
  fat: number
  fiber: number
}

export async function aiStatus(): Promise<boolean> {
  try {
    const r = await fetch('/api/ai')
    if (!r.ok) return false
    const j = await r.json()
    return !!j.enabled
  } catch {
    return false
  }
}

const toBase64 = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const fr = new FileReader()
    fr.onload = () => resolve(String(fr.result).split(',')[1])
    fr.onerror = reject
    fr.readAsDataURL(blob)
  })

export async function shrinkImage(file: Blob, max = 1024): Promise<Blob> {
  const bmp = await createImageBitmap(file)
  const s = Math.min(1, max / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * s)
  c.height = Math.round(bmp.height * s)
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
  return new Promise((res) => c.toBlob((b) => res(b!), 'image/jpeg', 0.82))
}

export async function analyzeFood(kind: 'photo' | 'audio' | 'text', payload: Blob | string, knownFoods: string[]): Promise<{ items: AiItem[]; transcript?: string }> {
  const body: Record<string, unknown> = { kind, foods: knownFoods.slice(0, 300) }
  if (typeof payload === 'string') body.text = payload
  else {
    body.mimeType = payload.type || (kind === 'photo' ? 'image/jpeg' : 'audio/webm')
    body.data = await toBase64(payload)
  }
  const token = getStoredToken()?.access_token
  const r = await fetch('/api/ai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(j.error || `Falha na IA (${r.status})`)
  return j
}

/** Casa itens da IA com a base de alimentos; cria alimentos novos quando não encontra. */
export function matchItems(items: AiItem[], foods: Food[]): { portions: FoodPortion[]; newFoods: Food[] } {
  const portions: FoodPortion[] = []
  const newFoods: Food[] = []
  for (const it of items) {
    const n = normalize(it.name)
    const found =
      foods.find((f) => normalize(f.name) === n) ??
      foods.find((f) => normalize(f.name).includes(n) || n.includes(normalize(f.name).split(' ')[0]))
    if (found) {
      portions.push({ foodId: found.id, qty: found.unit === 'un' ? Math.max(1, Math.round(it.grams / (found.gramsPerUnit ?? 100))) : Math.round(it.grams) })
      continue
    }
    const g = Math.max(1, it.grams)
    const per100: Macros = {
      kcal: (it.kcal / g) * 100,
      protein: (it.protein / g) * 100,
      carbs: (it.carbs / g) * 100,
      fat: (it.fat / g) * 100,
      fiber: (it.fiber / g) * 100,
    }
    const food: Food = { id: 'ai-' + uid(), name: it.name, unit: 'g', per100, custom: true }
    newFoods.push(food)
    portions.push({ foodId: food.id, qty: Math.round(g) })
  }
  return { portions, newFoods }
}
