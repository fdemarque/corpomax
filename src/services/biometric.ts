// Desbloqueio por digital / Face ID usando WebAuthn (autenticador da plataforma).
// A credencial fica no aparelho; o app usa como "cadeado" local para reabrir
// a sessão sem precisar do popup do Google a cada acesso.

const KEY = 'corpomax-biometric'

interface Stored {
  id: string
  email?: string
}

const b64u = {
  enc: (buf: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''),
  dec: (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)),
}
const rand = (n = 32) => crypto.getRandomValues(new Uint8Array(n))

export async function biometricAvailable(): Promise<boolean> {
  try {
    return !!window.PublicKeyCredential && (await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable())
  } catch {
    return false
  }
}

export function biometricEnrolled(): Stored | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null')
  } catch {
    return null
  }
}

export async function enrollBiometric(email: string, name: string) {
  const cred = (await navigator.credentials.create({
    publicKey: {
      challenge: rand(),
      rp: { name: 'CorpoMax', id: location.hostname },
      user: { id: new TextEncoder().encode(email).slice(0, 64), name: email, displayName: name },
      pubKeyCredParams: [
        { type: 'public-key', alg: -7 },
        { type: 'public-key', alg: -257 },
      ],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'preferred' },
      timeout: 60_000,
    },
  })) as PublicKeyCredential | null
  if (!cred) throw new Error('Cadastro cancelado')
  localStorage.setItem(KEY, JSON.stringify({ id: b64u.enc(cred.rawId), email } satisfies Stored))
}

export async function verifyBiometric(): Promise<boolean> {
  const s = biometricEnrolled()
  if (!s) return false
  const res = await navigator.credentials.get({
    publicKey: {
      challenge: rand(),
      rpId: location.hostname,
      allowCredentials: [{ type: 'public-key', id: b64u.dec(s.id) }],
      userVerification: 'required',
      timeout: 60_000,
    },
  })
  return !!res
}

export function removeBiometric() {
  localStorage.removeItem(KEY)
}
