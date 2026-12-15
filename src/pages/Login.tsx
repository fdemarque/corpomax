import { applyPrivateSeed } from '../services/bootstrap'
import { Fingerprint, Loader2, ShieldCheck, Smartphone } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { RigFigure } from '../components/rig/RigFigure'
import { Button } from '../components/ui'
import { biometricAvailable, biometricEnrolled, enrollBiometric, verifyBiometric } from '../services/biometric'
import { checkAllowed, clearToken, fetchUser, googleConfigured, requestToken } from '../services/google'
import { syncNow } from '../services/sync'
import { useApp } from '../store/useApp'

function GoogleG() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  )
}

export default function Login() {
  const { session, setSession, setUnlocked, ensureProfileFor, data } = useApp()
  const [busy, setBusy] = useState<'google' | 'bio' | 'local' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [bioAvail, setBioAvail] = useState(false)
  const [offerBio, setOfferBio] = useState<{ email: string; name: string } | null>(null)
  const enrolled = biometricEnrolled()
  const sex = data.profiles[0]?.sex ?? 'male'

  useEffect(() => {
    biometricAvailable().then(setBioAvail)
  }, [])

  const finish = () => setUnlocked(true)

  const google = async () => {
    setBusy('google')
    setError(null)
    try {
      const t = await requestToken({ prompt: session?.email ? '' : 'select_account', hint: session?.email })
      const user = await fetchUser(t.access_token)
      const allowed = await checkAllowed(t.access_token)
      if (!allowed.ok) {
        clearToken()
        throw new Error(allowed.reason ?? 'Esta conta não tem acesso.')
      }
      setSession({ mode: 'google', email: user.email, name: user.name, picture: user.picture })
      await syncNow() // traz os dados da planilha antes de criar qualquer perfil
      ensureProfileFor(user.email, user.given_name ?? user.name)
      await applyPrivateSeed()
      if (bioAvail && !biometricEnrolled()) setOfferBio({ email: user.email, name: user.name ?? user.email })
      else finish()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(null)
    }
  }

  const bio = async () => {
    setBusy('bio')
    setError(null)
    try {
      const ok = await verifyBiometric()
      if (!ok) throw new Error('Não foi possível validar a digital')
      if (!session && enrolled?.email) setSession({ mode: 'google', email: enrolled.email })
      finish()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(null)
    }
  }

  const local = () => {
    setSession({ mode: 'local', name: 'Local' })
    ensureProfileFor(undefined, 'Você')
    if (bioAvail && !biometricEnrolled()) setOfferBio({ email: 'local@corpomax', name: 'CorpoMax' })
    else finish()
  }

  return (
    <div className="pt-safe pb-safe relative mx-auto flex min-h-dvh max-w-md flex-col items-center px-6">
      <div className="relative mt-6 flex w-full justify-center">
        <div className="absolute top-1/2 h-64 w-64 -translate-y-1/2 rounded-full bg-azure-500/25 blur-3xl" />
        <div className="animate-spin-slow absolute top-1/2 h-72 w-72 -translate-y-1/2 rounded-full border border-dashed border-azure-300/20" />
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6 }}>
          <RigFigure animation="idle" sex={sex} className="relative h-80 w-80" showScene={false} />
        </motion.div>
      </div>

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="text-center">
        <h1 className="text-5xl font-extrabold tracking-tight">
          <span className="text-gradient-blue">Corpo</span>
          <span className="text-gradient-ember">Max</span>
        </h1>
        <p className="mt-2 text-white/55">Dieta, água, musculação e cardio — seu checkup diário.</p>
      </motion.div>

      <div className="mt-auto w-full space-y-3 pb-6 pt-10">
        {offerBio ? (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass space-y-3 rounded-3xl p-5 text-center">
            <Fingerprint className="mx-auto text-azure-300" size={40} />
            <div className="text-lg font-bold">Entrar com a digital?</div>
            <p className="text-sm text-white/55">Nas próximas vezes você desbloqueia o CorpoMax com a digital ou Face ID deste aparelho.</p>
            <Button
              size="lg"
              className="w-full"
              onClick={async () => {
                try {
                  await enrollBiometric(offerBio.email, offerBio.name)
                } catch (e) {
                  setError((e as Error).message)
                }
                finish()
              }}
            >
              <Fingerprint size={18} /> Ativar digital
            </Button>
            <Button variant="ghost" className="w-full" onClick={finish}>
              Agora não
            </Button>
          </motion.div>
        ) : (
          <>
            {enrolled && bioAvail && (
              <Button size="lg" className="w-full" onClick={bio} disabled={!!busy}>
                {busy === 'bio' ? <Loader2 className="animate-spin" size={20} /> : <Fingerprint size={20} />} Entrar com digital
              </Button>
            )}
            {googleConfigured ? (
              <button
                onClick={google}
                disabled={!!busy}
                className="flex w-full items-center justify-center gap-3 rounded-2xl bg-white px-5 py-3.5 font-semibold text-ink-900 shadow-lg transition active:scale-[0.98] disabled:opacity-50"
              >
                {busy === 'google' ? <Loader2 className="animate-spin" size={20} /> : <GoogleG />} Entrar com Google
              </button>
            ) : (
              <>
                <div className="glass rounded-2xl p-4 text-sm text-white/60">
                  <ShieldCheck size={18} className="mb-1 text-ember-400" />
                  Login Google ainda não configurado neste ambiente (defina <code className="text-white/80">VITE_GOOGLE_CLIENT_ID</code>). Você pode testar com os dados salvos só neste aparelho.
                </div>
                <Button size="lg" variant="soft" className="w-full" onClick={local}>
                  <Smartphone size={18} /> Usar neste aparelho
                </Button>
              </>
            )}
          </>
        )}
        {error && <p className="text-center text-sm text-red-300">{error}</p>}
      </div>
    </div>
  )
}
