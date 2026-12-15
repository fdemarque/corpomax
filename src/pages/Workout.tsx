import clsx from 'clsx'
import { ChevronRight, HeartPulse, Sparkles } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { CardioSheet } from '../components/CardioSheet'
import { RigFigure } from '../components/rig/RigFigure'
import { Card, SectionTitle } from '../components/ui'
import { lastDoneDate, relDate, suggestedSheet } from '../lib/plan'
import type { Muscle } from '../lib/types'
import { useApp, useExerciseMap, useProfile } from '../store/useApp'

const GRADS = ['from-ember-400 to-ember-600', 'from-azure-400 to-azure-600', 'from-fuchsia-400 to-violet-600', 'from-lime-300 to-emerald-600', 'from-amber-300 to-orange-600']

export default function Workout() {
  const profile = useProfile()
  const data = useApp((s) => s.data)
  const exMap = useExerciseMap()
  const nav = useNavigate()
  const [cardio, setCardio] = useState<{ exerciseId: string; minutes: number } | null>(null)
  if (!profile) return null
  const plan = data.workouts[profile.id]
  const suggested = suggestedSheet(data, profile.id, plan)

  return (
    <div className="pt-safe px-4">
      <header className="py-3">
        <h1 className="text-3xl font-extrabold tracking-tight">Treino</h1>
        <p className="text-white/50">Escolha a ficha de hoje</p>
      </header>

      <div className="space-y-3">
        {plan?.sheets.map((s, i) => {
          const muscles = new Set<Muscle>()
          const sec = new Set<Muscle>()
          s.exercises.forEach((we) => {
            const e = exMap.get(we.exerciseId)
            e?.primary.forEach((m) => muscles.add(m))
            e?.secondary.forEach((m) => sec.add(m))
          })
          const isSug = suggested?.id === s.id
          return (
            <motion.div key={s.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
              <Card onClick={() => nav(`/treino/${s.id}`)} className={clsx('relative overflow-hidden p-4', isSug && 'ring-1 ring-ember-400/50')}>
                <div className="flex items-center gap-4">
                  <div className={clsx('grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-3xl font-extrabold shadow-lg', GRADS[i % GRADS.length])}>{s.code}</div>
                  <div className="min-w-0 flex-1">
                    {isSug && (
                      <div className="mb-1 inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-ember-500/20 px-2 py-0.5 text-[0.65rem] font-bold uppercase tracking-wide text-ember-300">
                        <Sparkles size={11} /> Sugerida hoje
                      </div>
                    )}
                    <div className="truncate text-lg font-bold">{s.name}</div>
                    <div className="line-clamp-2 text-sm leading-snug text-white/55">{s.focus}</div>
                    <div className="mt-1 text-xs text-white/40">
                      {s.exercises.length} exercícios · último: {relDate(lastDoneDate(data, profile.id, s.id))}
                    </div>
                  </div>
                  <div className="relative -my-4 -mr-2 w-20 shrink-0">
                    <RigFigure animation="idle" sex={profile.sex} primary={[...muscles].filter((m) => m !== 'cardio')} secondary={[...sec].filter((m) => !muscles.has(m) && m !== 'cardio')} playing={false} showScene={false} className="h-28 w-20" />
                  </div>
                  <ChevronRight className="shrink-0 text-white/30" size={20} />
                </div>
              </Card>
            </motion.div>
          )
        })}
        {!plan?.sheets.length && <Card>Nenhuma ficha cadastrada. Vá em Gestão › Treinos.</Card>}
      </div>

      <SectionTitle>Cardio planejado</SectionTitle>
      <div className="space-y-3">
        {plan?.cardio.map((c) => {
          const e = exMap.get(c.exerciseId)
          return (
            <Card key={c.id} onClick={() => setCardio({ exerciseId: c.exerciseId, minutes: c.minutes })} className="flex items-center gap-3 p-3">
              {e && <RigFigure animation={e.animation} sex={profile.sex} primary={e.primary} secondary={e.secondary} className="h-20 w-20 shrink-0" />}
              <div className="flex-1">
                <div className="font-bold">{e?.name ?? c.exerciseId}</div>
                <div className="text-sm text-white/55">
                  {c.minutes} min{c.notes ? ` · ${c.notes}` : ''}
                </div>
              </div>
              <span className="mr-2 flex items-center gap-1 rounded-full bg-ember-500/15 px-3 py-1.5 text-xs font-bold text-ember-300">
                <HeartPulse size={14} /> Registrar
              </span>
            </Card>
          )
        })}
        {!plan?.cardio.length && <Card className="text-sm text-white/50">Sem cardio no plano.</Card>}
      </div>
      <CardioSheet open={!!cardio} initial={cardio ?? undefined} onClose={() => setCardio(null)} />
    </div>
  )
}
