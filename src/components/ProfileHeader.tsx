import clsx from 'clsx'
import { Check, ChevronDown, Cloud, CloudOff, Loader2, RefreshCw, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { getStoredToken, requestToken } from '../services/google'
import { syncNow } from '../services/sync'
import { useApp, useProfile } from '../store/useApp'
import { greeting, longDate } from '../lib/util'
import { Sheet } from './ui'

export function Avatar({ name, picture, size = 44 }: { name: string; picture?: string; size?: number }) {
  if (picture) return <img src={picture} alt="" referrerPolicy="no-referrer" className="rounded-full object-cover ring-2 ring-white/10" style={{ width: size, height: size }} />
  return (
    <div className="grid place-items-center rounded-full bg-gradient-to-br from-azure-400 to-azure-600 font-bold ring-2 ring-white/10" style={{ width: size, height: size, fontSize: size * 0.4 }}>
      {name.slice(0, 1).toUpperCase()}
    </div>
  )
}

export function SyncBadge() {
  const session = useApp((s) => s.session)
  const sync = useApp((s) => s.sync)
  const [busy, setBusy] = useState(false)
  if (session?.mode !== 'google') return null
  const status = !getStoredToken() ? 'disconnected' : sync.status
  const click = async () => {
    setBusy(true)
    try {
      if (!getStoredToken()) await requestToken({ hint: session.email })
      await syncNow()
    } catch {
      /* noop */
    }
    setBusy(false)
  }
  return (
    <button onClick={click} className={clsx('grid h-10 w-10 place-items-center rounded-full bg-white/[0.06]', status === 'error' || status === 'disconnected' ? 'text-ember-300' : 'text-white/60')} title={sync.error ?? status}>
      {busy || status === 'syncing' ? <Loader2 size={18} className="animate-spin" /> : status === 'disconnected' || status === 'offline' ? <CloudOff size={18} /> : status === 'error' ? <RefreshCw size={18} /> : <Cloud size={18} />}
    </button>
  )
}

export function ProfileHeader() {
  const profile = useProfile()
  const session = useApp((s) => s.session)
  const profiles = useApp((s) => s.data.profiles)
  const setActive = useApp((s) => s.setActiveProfile)
  const [open, setOpen] = useState(false)
  const nav = useNavigate()
  if (!profile) return null
  const isMe = session?.email && profile.email?.toLowerCase() === session.email.toLowerCase()
  return (
    <header className="flex items-center gap-3 py-2">
      <button onClick={() => setOpen(true)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
        <Avatar name={profile.name} picture={isMe ? session?.picture : undefined} />
        <div className="min-w-0">
          <div className="flex items-center gap-1 truncate text-lg font-bold">
            {greeting()}, {profile.name.split(' ')[0]} {profiles.length > 1 && <ChevronDown size={16} className="text-white/40" />}
          </div>
          <div className="truncate text-xs text-white/45">{longDate().replace(/^./, (c) => c.toUpperCase())}</div>
        </div>
      </button>
      <SyncBadge />
      <Sheet open={open} onClose={() => setOpen(false)} title="Perfis">
        <div className="space-y-2 pb-2">
          {profiles.map((p) => (
            <button
              key={p.id}
              onClick={() => {
                setActive(p.id)
                setOpen(false)
              }}
              className={clsx('flex w-full items-center gap-3 rounded-2xl p-3 text-left', p.id === profile.id ? 'bg-azure-500/15 ring-1 ring-azure-400/40' : 'bg-white/[0.04]')}
            >
              <Avatar name={p.name} size={40} />
              <div className="flex-1">
                <div className="font-semibold">{p.name}</div>
                <div className="text-xs text-white/45">
                  {p.sex === 'male' ? 'Masculino' : 'Feminino'} · {p.weightKg} kg
                </div>
              </div>
              {p.id === profile.id && <Check size={18} className="text-azure-300" />}
            </button>
          ))}
          <button
            onClick={() => {
              setOpen(false)
              nav('/gestao/pessoas')
            }}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-white/15 p-3 text-sm font-semibold text-white/60"
          >
            <UserPlus size={16} /> Cadastrar pessoa
          </button>
        </div>
      </Sheet>
    </header>
  )
}
