import type { VercelRequest, VercelResponse } from '@vercel/node'
import { createHash } from 'node:crypto'
import { gunzipSync } from 'node:zlib'
import { authEmail } from './_auth.js'

/**
 * Dados iniciais privados (perfil, dieta, treino, pesos) guardados SOMENTE na variável
 * de ambiente CORPOMAX_PRIVATE_SEED da Vercel (JSON gzip em base64), nunca no repositório.
 * Devolve apenas o que pertence ao e-mail autenticado.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  const a = await authEmail(req)
  if (a.status !== 200) return res.status(a.status).json({ error: a.error })
  res.setHeader('Cache-Control', 'no-store')
  const raw = process.env.CORPOMAX_PRIVATE_SEED
  if (!raw) return res.status(200).json({ data: null })
  try {
    const json = gunzipSync(Buffer.from(raw, 'base64')).toString('utf8')
    const all = JSON.parse(json) as {
      profiles?: { id: string; email?: string }[]
      diets?: Record<string, unknown>
      workouts?: Record<string, unknown>
      logs?: Record<string, unknown>
    }
    const mine = (all.profiles ?? []).filter((p) => p.email?.toLowerCase() === a.email)
    if (!mine.length) return res.status(200).json({ data: null })
    const ids = new Set(mine.map((p) => p.id))
    const pick = <T,>(rec: Record<string, T> | undefined, byPrefix = false) =>
      Object.fromEntries(Object.entries(rec ?? {}).filter(([k]) => (byPrefix ? ids.has(k.split('|')[0]) : ids.has(k))))
    const data = { profiles: mine, diets: pick(all.diets), workouts: pick(all.workouts), logs: pick(all.logs, true) }
    const seedId = createHash('sha1').update(JSON.stringify(data)).digest('hex').slice(0, 12)
    return res.status(200).json({ seedId, data })
  } catch {
    return res.status(500).json({ error: 'Seed privada inválida' })
  }
}
