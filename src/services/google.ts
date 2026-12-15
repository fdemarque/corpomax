// Autenticação Google via Google Identity Services (token client OAuth 2.0).
// O token de acesso é usado direto no navegador para falar com Google Sheets/Drive.

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined
export const googleConfigured = !!CLIENT_ID

const SCOPES = [
  'openid',
  'email',
  'profile',
  'https://www.googleapis.com/auth/spreadsheets',
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/drive.appdata',
].join(' ')

const TOKEN_KEY = 'corpomax-token'

interface StoredToken {
  access_token: string
  exp: number
  email?: string
}

/* eslint-disable @typescript-eslint/no-explicit-any */
declare global {
  interface Window {
    google?: any
  }
}

let gisPromise: Promise<void> | null = null
export function loadGis(): Promise<void> {
  if (window.google?.accounts?.oauth2) return Promise.resolve()
  if (gisPromise) return gisPromise
  gisPromise = new Promise((resolve, reject) => {
    const s = document.createElement('script')
    s.src = 'https://accounts.google.com/gsi/client'
    s.async = true
    s.onload = () => resolve()
    s.onerror = () => reject(new Error('Não foi possível carregar o login do Google'))
    document.head.appendChild(s)
  })
  return gisPromise
}

export function getStoredToken(): StoredToken | null {
  try {
    const t = JSON.parse(localStorage.getItem(TOKEN_KEY) ?? 'null') as StoredToken | null
    if (t && t.exp > Date.now() + 60_000) return t
  } catch {
    /* ignore */
  }
  return null
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY)
}

export async function requestToken(opts: { prompt?: '' | 'consent' | 'select_account'; hint?: string } = {}): Promise<StoredToken> {
  if (!CLIENT_ID) throw new Error('VITE_GOOGLE_CLIENT_ID não configurado')
  await loadGis()
  return new Promise((resolve, reject) => {
    const client = window.google.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope: SCOPES,
      hint: opts.hint,
      prompt: opts.prompt ?? '',
      callback: (resp: any) => {
        if (resp.error) return reject(new Error(resp.error_description || resp.error))
        const t: StoredToken = { access_token: resp.access_token, exp: Date.now() + Number(resp.expires_in ?? 3600) * 1000 }
        localStorage.setItem(TOKEN_KEY, JSON.stringify(t))
        resolve(t)
      },
      error_callback: (err: any) => reject(new Error(err?.message || err?.type || 'Login cancelado')),
    })
    client.requestAccessToken()
  })
}

export async function fetchUser(token: string) {
  const r = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', { headers: { Authorization: `Bearer ${token}` } })
  if (!r.ok) throw new Error('Falha ao obter dados da conta Google')
  return (await r.json()) as { email: string; name?: string; picture?: string; given_name?: string }
}

/** Confere no servidor (função Vercel) se o e-mail está na lista de acesso. */
export async function checkAllowed(token: string): Promise<{ ok: boolean; reason?: string }> {
  try {
    const r = await fetch('/api/session', { headers: { Authorization: `Bearer ${token}` } })
    if (r.status === 404) return { ok: true } // ambiente local sem funções
    const j = await r.json().catch(() => ({}))
    return { ok: r.ok && j.ok !== false, reason: j.error }
  } catch {
    return { ok: true } // offline: o acesso aos dados ainda depende do Google
  }
}

export function revoke() {
  const t = getStoredToken()
  if (t && window.google?.accounts?.oauth2) window.google.accounts.oauth2.revoke(t.access_token, () => {})
  clearToken()
}

export class AuthError extends Error {}

export async function gfetch(url: string, init: RequestInit = {}) {
  const t = getStoredToken()
  if (!t) throw new AuthError('Sessão Google expirada')
  const r = await fetch(url, { ...init, headers: { ...(init.headers ?? {}), Authorization: `Bearer ${t.access_token}` } })
  if (r.status === 401) {
    clearToken()
    throw new AuthError('Sessão Google expirada')
  }
  if (!r.ok) {
    const txt = await r.text()
    throw new Error(`Google API ${r.status}: ${txt.slice(0, 200)}`)
  }
  return r
}
