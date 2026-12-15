// Aplica, uma única vez por versão, os dados iniciais privados do usuário logado
// (servidos por /api/bootstrap a partir de uma variável de ambiente da Vercel).
import type { AppData, DayLog, DietPlan, Profile, WorkoutPlan } from '../lib/types'
import { useApp } from '../store/useApp'
import { getStoredToken } from './google'
import { scheduleSync } from './sync'

interface Seed {
  profiles: Profile[]
  diets: Record<string, DietPlan>
  workouts: Record<string, WorkoutPlan>
  logs: Record<string, DayLog>
}

let done = false

export async function applyPrivateSeed(): Promise<boolean> {
  const st = useApp.getState()
  const email = st.session?.email?.toLowerCase()
  const token = getStoredToken()?.access_token
  if (done || st.session?.mode !== 'google' || !email || !token) return false
  try {
    const r = await fetch('/api/bootstrap', { headers: { Authorization: `Bearer ${token}` } })
    if (!r.ok) return false
    const { seedId, data } = (await r.json()) as { seedId?: string; data: Seed | null }
    done = true
    if (!data || !seedId) return false

    const cur = useApp.getState().data
    if (cur.profiles.some((p) => p.email?.toLowerCase() === email && p.seedId === seedId)) return false

    const now = Date.now()
    const next: AppData = { ...cur, diets: { ...cur.diets }, workouts: { ...cur.workouts }, logs: { ...cur.logs }, meta: { ...cur.meta } }
    let profiles = [...cur.profiles]
    let activeId: string | null = null

    for (const sp of data.profiles) {
      // Reaproveita o id do perfil que já existe para este e-mail (mantém o que já foi registrado).
      const existing = profiles.find((p) => p.email?.toLowerCase() === sp.email?.toLowerCase())
      const id = existing?.id ?? sp.id
      const profile: Profile = { ...sp, id, seedId, createdAt: existing?.createdAt ?? sp.createdAt }
      profiles = existing ? profiles.map((p) => (p.id === id ? profile : p)) : [...profiles, profile]
      if (data.diets[sp.id]) {
        next.diets[id] = data.diets[sp.id]
        next.meta[`diet:${id}`] = now
      }
      if (data.workouts[sp.id]) {
        next.workouts[id] = data.workouts[sp.id]
        next.meta[`workout:${id}`] = now
      }
      for (const [k, log] of Object.entries(data.logs)) {
        const [pid, date] = k.split('|')
        if (pid !== sp.id) continue
        const key = `${id}|${date}`
        const old = next.logs[key]
        next.logs[key] = old ? { ...old, weightKg: old.weightKg ?? log.weightKg } : log
        next.meta[`log:${key}`] = now
      }
      // Peso atual = registro mais recente.
      const latest = Object.entries(next.logs)
        .filter(([k, l]) => k.startsWith(id + '|') && l.weightKg)
        .sort(([a], [b]) => a.localeCompare(b))
        .pop()
      if (latest) profile.weightKg = latest[1].weightKg!
      if (sp.email?.toLowerCase() === email) activeId = id
    }
    next.profiles = profiles
    next.meta.profiles = now
    useApp.getState().replaceData(next)
    if (activeId) useApp.getState().setActiveProfile(activeId)
    scheduleSync(200)
    return true
  } catch {
    return false
  }
}
