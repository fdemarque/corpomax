import type { VercelRequest } from '@vercel/node'

/**
 * Valida o token Google enviado pelo app e confere o e-mail contra ALLOWED_EMAILS
 * (lista separada por vírgula, configurada só nas variáveis de ambiente da Vercel).
 */
export async function authEmail(req: VercelRequest): Promise<{ email?: string; error?: string; status: number }> {
  const h = req.headers.authorization ?? ''
  const token = h.startsWith('Bearer ') ? h.slice(7) : ''
  if (!token) return { status: 401, error: 'Sem token' }
  const r = await fetch(`https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(token)}`)
  if (!r.ok) return { status: 401, error: 'Token inválido' }
  const info = (await r.json()) as { email?: string; email_verified?: string; aud?: string }
  const clientId = process.env.VITE_GOOGLE_CLIENT_ID
  if (clientId && info.aud && info.aud !== clientId) return { status: 401, error: 'Token de outro app' }
  const email = info.email?.toLowerCase()
  if (!email) return { status: 401, error: 'Token sem e-mail' }
  const allowed = (process.env.ALLOWED_EMAILS ?? '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
  if (allowed.length && !allowed.includes(email)) return { status: 403, email, error: 'Esta conta não tem acesso ao CorpoMax' }
  return { status: 200, email }
}
