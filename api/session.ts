import type { VercelRequest, VercelResponse } from '@vercel/node'
import { authEmail } from './_auth.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const a = await authEmail(req)
  if (a.status !== 200) return res.status(a.status).json({ ok: false, error: a.error })
  return res.status(200).json({ ok: true, email: a.email })
}
