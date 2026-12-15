import { Bell, Download, ExternalLink, Fingerprint, Link2, LogOut, RefreshCw, Sparkles, Upload } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Avatar } from '../../components/ProfileHeader'
import { Button, Card, SectionTitle, Toggle } from '../../components/ui'
import type { AppData } from '../../lib/types'
import { aiStatus } from '../../services/ai'
import { biometricAvailable, biometricEnrolled, enrollBiometric, removeBiometric } from '../../services/biometric'
import { getStoredToken, googleConfigured, requestToken, revoke } from '../../services/google'
import { enableReminders, remindersEnabled } from '../../services/reminders'
import { connectSpreadsheet, sheetUrl } from '../../services/sheets'
import { scheduleSync, syncNow } from '../../services/sync'
import { initialData, useApp } from '../../store/useApp'
import { AdminHeader } from './common'

const STATUS: Record<string, string> = {
  idle: 'aguardando',
  syncing: 'sincronizando…',
  ok: 'sincronizado',
  error: 'erro',
  offline: 'sem internet',
  disconnected: 'sessão Google expirada',
}

/** Marca todas as entidades como alteradas agora (para subir para a planilha). */
function touchAll(d: AppData): AppData {
  const now = Date.now()
  const meta: Record<string, number> = { profiles: now, foods: now, exercises: now }
  Object.keys(d.diets).forEach((k) => (meta[`diet:${k}`] = now))
  Object.keys(d.workouts).forEach((k) => (meta[`workout:${k}`] = now))
  Object.keys(d.logs).forEach((k) => (meta[`log:${k}`] = now))
  return { ...d, meta }
}

export default function DataAdmin() {
  const { session, sync, data, replaceData, setSession, setUnlocked, setSync } = useApp()
  const [bioAvail, setBioAvail] = useState(false)
  const [bio, setBio] = useState(!!biometricEnrolled())
  const [ai, setAi] = useState<boolean | null>(null)
  const [rem, setRem] = useState(remindersEnabled())
  const [link, setLink] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    biometricAvailable().then(setBioAvail)
    aiStatus().then(setAi)
  }, [])

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `corpomax-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
  }

  const importJson = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text()) as Partial<AppData>
      const base = initialData()
      const merged: AppData = {
        ...base,
        ...data,
        ...parsed,
        profiles: parsed.profiles
          ? [
              ...parsed.profiles,
              ...data.profiles.filter(
                (p) => !parsed.profiles!.some((n) => n.id === p.id || (!!n.email && n.email.toLowerCase() === p.email?.toLowerCase())),
              ),
            ]
          : data.profiles,
        foods: parsed.foods ? [...base.foods.filter((f) => !parsed.foods!.some((p) => p.id === f.id)), ...parsed.foods] : data.foods,
        exercises: parsed.exercises ? [...base.exercises.filter((e) => !parsed.exercises!.some((p) => p.id === e.id)), ...parsed.exercises] : data.exercises,
        diets: { ...data.diets, ...(parsed.diets ?? {}) },
        workouts: { ...data.workouts, ...(parsed.workouts ?? {}) },
        logs: { ...data.logs, ...(parsed.logs ?? {}) },
        version: 1,
        meta: {},
      }
      if (!confirm(`Importar ${merged.profiles.length} perfil(is)? Os dados atuais com o mesmo id serão substituídos.`)) return
      replaceData(touchAll(merged))
      const mine = merged.profiles.find((p) => session?.email && p.email?.toLowerCase() === session.email.toLowerCase())
      const active = useApp.getState().activeProfileId
      if (mine) useApp.getState().setActiveProfile(mine.id)
      else if ((!active || !merged.profiles.some((p) => p.id === active)) && merged.profiles[0]) useApp.getState().setActiveProfile(merged.profiles[0].id)
      scheduleSync(100)
      setMsg('Dados importados ✓')
    } catch (e) {
      setMsg('Arquivo inválido: ' + (e as Error).message)
    }
  }

  const logout = () => {
    if (!confirm('Sair desta conta neste aparelho? Os dados locais serão apagados (a planilha continua intacta).')) return
    revoke()
    removeBiometric()
    localStorage.removeItem('corpomax')
    setSession(null)
    setUnlocked(false)
    location.href = '/'
  }

  return (
    <div className="pt-safe px-4">
      <AdminHeader title="Conta e dados" />

      <Card className="flex items-center gap-3">
        <Avatar name={session?.name ?? session?.email ?? '?'} picture={session?.picture} />
        <div className="min-w-0 flex-1">
          <div className="truncate font-semibold">{session?.name ?? (session?.mode === 'local' ? 'Modo local' : 'Conta Google')}</div>
          <div className="truncate text-xs text-white/45">{session?.email ?? 'dados apenas neste aparelho'}</div>
        </div>
        <Button variant="danger" size="sm" onClick={logout}>
          <LogOut size={15} /> Sair
        </Button>
      </Card>

      {session?.mode === 'google' && (
        <>
          <SectionTitle>Google Sheets</SectionTitle>
          <Card className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-white/55">Status</span>
              <span className={sync.status === 'error' || sync.status === 'disconnected' ? 'text-ember-300' : 'text-lime-400'}>
                {STATUS[getStoredToken() ? sync.status : 'disconnected']}
                {sync.lastSync && ` · ${new Date(sync.lastSync).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`}
              </span>
            </div>
            {sync.error && <div className="rounded-xl bg-ember-500/10 p-2 text-xs text-ember-200">{sync.error}</div>}
            <div className="flex gap-2">
              <Button
                variant="soft"
                className="flex-1"
                onClick={async () => {
                  if (!getStoredToken()) await requestToken({ hint: session.email }).catch(() => null)
                  await syncNow()
                }}
              >
                <RefreshCw size={15} /> Sincronizar
              </Button>
              {sync.spreadsheetId && (
                <a href={sheetUrl(sync.spreadsheetId)} target="_blank" rel="noreferrer" className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-white/[0.07] px-4 py-2.5 text-sm font-semibold">
                  <ExternalLink size={15} /> Abrir planilha
                </a>
              )}
            </div>
            <div className="border-t border-white/5 pt-3">
              <div className="label mb-1.5">Usar planilha compartilhada</div>
              <p className="mb-2 text-xs text-white/45">Para duas pessoas usarem os mesmos dados: o dono compartilha a planilha (como editor) e a outra pessoa cola o link aqui.</p>
              <div className="flex gap-2">
                <input className="field py-2 text-sm" placeholder="Link da planilha" value={link} onChange={(e) => setLink(e.target.value)} />
                <Button
                  size="sm"
                  disabled={!link.trim()}
                  onClick={async () => {
                    try {
                      const id = await connectSpreadsheet(link)
                      setSync({ spreadsheetId: id })
                      await syncNow()
                      setMsg('Planilha conectada ✓')
                      setLink('')
                    } catch (e) {
                      setMsg((e as Error).message)
                    }
                  }}
                >
                  <Link2 size={15} />
                </Button>
              </div>
            </div>
          </Card>
        </>
      )}

      <SectionTitle>Segurança e lembretes</SectionTitle>
      <Card className="space-y-4">
        <div className="flex items-center gap-3">
          <Fingerprint className="text-azure-300" size={22} />
          <div className="flex-1">
            <div className="font-semibold">Entrar com digital</div>
            <div className="text-xs text-white/45">{bioAvail ? 'Digital / Face ID deste aparelho' : 'Não disponível neste aparelho/navegador'}</div>
          </div>
          <Toggle
            on={bio}
            onChange={async (v) => {
              if (!bioAvail) return
              if (v) {
                try {
                  await enrollBiometric(session?.email ?? 'local@corpomax', session?.name ?? 'CorpoMax')
                  setBio(true)
                } catch (e) {
                  setMsg((e as Error).message)
                }
              } else {
                removeBiometric()
                setBio(false)
              }
            }}
          />
        </div>
        <div className="flex items-center gap-3">
          <Bell className="text-ember-300" size={22} />
          <div className="flex-1">
            <div className="font-semibold">Lembretes de refeição</div>
            <div className="text-xs text-white/45">Notificação no horário de cada refeição do plano</div>
          </div>
          <Toggle on={rem} onChange={async () => setRem(await enableReminders())} />
        </div>
      </Card>

      <SectionTitle>Inteligência artificial</SectionTitle>
      <Card className="flex items-start gap-3">
        <Sparkles className="mt-0.5 text-azure-300" size={22} />
        <div className="text-sm">
          <div className="font-semibold">{ai ? 'IA ativa (Google Gemini)' : 'IA aguardando configuração'}</div>
          <p className="mt-1 text-white/50">
            Interpreta fotos do prato e áudios descrevendo a refeição. {ai ? '' : 'Crie uma chave em aistudio.google.com e cadastre como GEMINI_API_KEY nas variáveis da Vercel.'}
          </p>
        </div>
      </Card>

      <SectionTitle>Backup</SectionTitle>
      <Card className="space-y-2">
        <div className="flex gap-2">
          <Button variant="soft" className="flex-1" onClick={exportJson}>
            <Download size={15} /> Exportar JSON
          </Button>
          <Button variant="soft" className="flex-1" onClick={() => fileRef.current?.click()}>
            <Upload size={15} /> Importar JSON
          </Button>
        </div>
        <p className="text-xs text-white/40">Use para levar seus dados (perfil, dieta, fichas) para o app sem expô-los em lugar nenhum.</p>
        <input
          ref={fileRef}
          type="file"
          accept="application/json"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (f) void importJson(f)
          }}
        />
      </Card>
      {msg && <p className="mt-3 text-center text-sm text-white/70">{msg}</p>}
      {!googleConfigured && <p className="mt-4 text-center text-xs text-white/35">Login Google não configurado neste ambiente.</p>}
      <p className="mt-6 text-center text-xs text-white/30">Versão {__APP_VERSION__}</p>
    </div>
  )
}
