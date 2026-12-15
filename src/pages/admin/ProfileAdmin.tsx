import clsx from 'clsx'
import { useEffect, useState } from 'react'
import { Button, Card, Field, SectionTitle } from '../../components/ui'
import type { Profile } from '../../lib/types'
import { useApp, useProfile } from '../../store/useApp'
import { AdminHeader, num } from './common'

export default function ProfileAdmin() {
  const profile = useProfile()
  const upsert = useApp((s) => s.upsertProfile)
  const [p, setP] = useState<Profile | undefined>(profile)
  const [saved, setSaved] = useState(false)
  useEffect(() => setP(profile), [profile])
  if (!p) return null
  const set = (patch: Partial<Profile>) => {
    setP({ ...p, ...patch })
    setSaved(false)
  }
  const goal = (k: keyof Profile['goals'], label: string) => (
    <Field label={label}>
      <input inputMode="decimal" className="field" value={p.goals[k]} onChange={(e) => set({ goals: { ...p.goals, [k]: num(e.target.value) } })} />
    </Field>
  )
  const bmi = p.heightCm ? p.weightKg / (p.heightCm / 100) ** 2 : 0
  return (
    <div className="pt-safe px-4">
      <AdminHeader title="Perfil e metas" subtitle={p.name} />
      <Card className="space-y-4">
        <Field label="Nome">
          <input className="field" value={p.name} onChange={(e) => set({ name: e.target.value })} />
        </Field>
        <div>
          <span className="label mb-1.5 block">Avatar</span>
          <div className="flex gap-2">
            {(['male', 'female'] as const).map((s) => (
              <button key={s} onClick={() => set({ sex: s })} className={clsx('flex-1 rounded-2xl py-2.5 font-semibold', p.sex === s ? 'bg-azure-500 text-white' : 'bg-white/5 text-white/60')}>
                {s === 'male' ? 'Masculino' : 'Feminino'}
              </button>
            ))}
          </div>
        </div>
        <Field label="E-mail Google (seleciona este perfil ao entrar)">
          <input className="field" type="email" value={p.email ?? ''} onChange={(e) => set({ email: e.target.value || undefined })} placeholder="opcional" />
        </Field>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Altura (cm)">
            <input inputMode="decimal" className="field" value={p.heightCm ?? ''} onChange={(e) => set({ heightCm: num(e.target.value) || undefined })} />
          </Field>
          <Field label="Peso (kg)">
            <input inputMode="decimal" className="field" value={p.weightKg} onChange={(e) => set({ weightKg: num(e.target.value) })} />
          </Field>
          <Field label="Meta (kg)">
            <input inputMode="decimal" className="field" value={p.weightGoalKg ?? ''} onChange={(e) => set({ weightGoalKg: num(e.target.value) || undefined })} />
          </Field>
        </div>
        <Field label="Ano de nascimento">
          <input inputMode="numeric" className="field" value={p.birthYear ?? ''} onChange={(e) => set({ birthYear: num(e.target.value) || undefined })} />
        </Field>
        {bmi > 0 && <div className="text-sm text-white/50">IMC: {bmi.toFixed(1)}</div>}
      </Card>

      <SectionTitle>Metas diárias</SectionTitle>
      <Card className="space-y-4">
        <Field label="Água (ml)">
          <input inputMode="numeric" className="field" value={p.waterGoalMl} onChange={(e) => set({ waterGoalMl: num(e.target.value) })} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          {goal('kcal', 'Calorias (kcal)')}
          {goal('protein', 'Proteínas (g)')}
          {goal('carbs', 'Carboidratos (g)')}
          {goal('fat', 'Gorduras (g)')}
          {goal('fiber', 'Fibras (g)')}
        </div>
        <p className="text-xs text-white/40">Dica: use os valores prescritos pela sua nutricionista. Sugestão de água: ~35 ml × peso ({Math.round(p.weightKg * 35)} ml).</p>
      </Card>
      <Button
        size="lg"
        className="mt-5 w-full"
        onClick={() => {
          upsert(p)
          setSaved(true)
        }}
      >
        {saved ? 'Salvo ✓' : 'Salvar alterações'}
      </Button>
    </div>
  )
}
