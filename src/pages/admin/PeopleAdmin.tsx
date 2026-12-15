import clsx from 'clsx'
import { Check, Trash2, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { Avatar } from '../../components/ProfileHeader'
import { RigFigure } from '../../components/rig/RigFigure'
import { Button, Card, Field, SectionTitle } from '../../components/ui'
import type { Sex } from '../../lib/types'
import { useApp, useProfile } from '../../store/useApp'
import { AdminHeader } from './common'

export default function PeopleAdmin() {
  const profiles = useApp((s) => s.data.profiles)
  const active = useProfile()
  const setActive = useApp((s) => s.setActiveProfile)
  const add = useApp((s) => s.addProfile)
  const remove = useApp((s) => s.removeProfile)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [sex, setSex] = useState<Sex>('female')
  const [confirm, setConfirm] = useState<string | null>(null)

  return (
    <div className="pt-safe px-4">
      <AdminHeader title="Pessoas" subtitle="Cada pessoa tem sua dieta, fichas e diário" />
      <div className="space-y-2">
        {profiles.map((p) => (
          <Card key={p.id} className={clsx('flex items-center gap-3 p-3', active?.id === p.id && 'ring-1 ring-azure-400/50')}>
            <Avatar name={p.name} />
            <button className="flex-1 text-left" onClick={() => setActive(p.id)}>
              <div className="font-semibold">{p.name}</div>
              <div className="text-xs text-white/45">{p.email ?? 'sem e-mail vinculado'}</div>
            </button>
            {active?.id === p.id ? (
              <Check className="text-azure-300" size={18} />
            ) : confirm === p.id ? (
              <Button size="sm" variant="danger" onClick={() => remove(p.id)}>
                Confirmar
              </Button>
            ) : (
              <button onClick={() => setConfirm(p.id)} className="p-2 text-white/35 hover:text-red-300">
                <Trash2 size={16} />
              </button>
            )}
          </Card>
        ))}
      </div>

      <SectionTitle>Cadastrar pessoa</SectionTitle>
      <Card className="space-y-4">
        <div className="flex items-center gap-4">
          <RigFigure animation="idle" sex={sex} showScene={false} className="h-28 w-28" />
          <div className="flex flex-1 flex-col gap-2">
            {(['female', 'male'] as const).map((s) => (
              <button key={s} onClick={() => setSex(s)} className={clsx('rounded-2xl py-2.5 font-semibold', sex === s ? 'bg-azure-500' : 'bg-white/5 text-white/60')}>
                {s === 'male' ? 'Masculino' : 'Feminino'}
              </button>
            ))}
          </div>
        </div>
        <Field label="Nome">
          <input className="field" value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="E-mail Google (para ela entrar com a conta dela)">
          <input className="field" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="opcional" />
        </Field>
        <p className="text-xs text-white/40">
          Para a outra pessoa usar o app no celular dela com os mesmos dados: adicione o e-mail dela em ALLOWED_EMAILS na Vercel e compartilhe a planilha do CorpoMax com ela (Gestão › Dados).
        </p>
        <Button
          size="lg"
          className="w-full"
          disabled={!name.trim()}
          onClick={() => {
            add(name.trim(), sex, email.trim() || undefined)
            setName('')
            setEmail('')
          }}
        >
          <UserPlus size={18} /> Cadastrar
        </Button>
      </Card>
    </div>
  )
}
