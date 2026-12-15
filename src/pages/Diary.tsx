import clsx from 'clsx'
import { Droplets, Dumbbell, Flame, HeartPulse, Scale } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Card, SectionTitle } from '../components/ui'
import { Sparkline, useWeightHistory } from '../components/WeightSheet'
import { dayMacros, emptyDay, fmt, itemsMacros, logKey, todayKey, waterTotal } from '../lib/util'
import { useApp, useFoodMap, useProfile } from '../store/useApp'

export default function Diary() {
  const profile = useProfile()
  const logs = useApp((s) => s.data.logs)
  const plan = useApp((s) => (profile ? s.data.workouts[profile.id] : undefined))
  const foods = useFoodMap()
  const weights = useWeightHistory(profile?.id)
  const [open, setOpen] = useState<string | null>(todayKey())

  const days = useMemo(() => {
    if (!profile) return []
    return Array.from({ length: 14 }, (_, i) => {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const key = todayKey(d)
      const log = logs[logKey(profile.id, key)] ?? emptyDay()
      return { key, d, log, m: dayMacros(log, foods), water: waterTotal(log) }
    })
  }, [profile, logs, foods])

  if (!profile) return null
  const week = days.slice(0, 7)
  const avg = (f: (x: (typeof days)[number]) => number) => week.reduce((s, x) => s + f(x), 0) / 7
  const workouts = week.filter((d) => d.log.workout?.done.length).length
  const waterHits = week.filter((d) => d.water >= profile.waterGoalMl).length

  return (
    <div className="pt-safe px-4">
      <header className="py-3">
        <h1 className="text-3xl font-extrabold tracking-tight">Diário</h1>
        <p className="text-white/50">Últimos 14 dias de {profile.name.split(' ')[0]}</p>
      </header>

      <div className="grid grid-cols-2 gap-2.5">
        {[
          { icon: Dumbbell, c: 'text-ember-400', v: `${workouts}/7`, l: 'treinos na semana' },
          { icon: Droplets, c: 'text-aqua-300', v: `${waterHits}/7`, l: 'dias na meta de água' },
          { icon: Flame, c: 'text-ember-300', v: fmt(avg((x) => x.m.kcal)), l: 'kcal média/dia' },
          { icon: HeartPulse, c: 'text-rose-300', v: `${fmt(avg((x) => x.log.cardio.reduce((s, c) => s + c.minutes, 0)))} min`, l: 'cardio médio/dia' },
        ].map((s) => (
          <div key={s.l} className="glass rounded-2xl p-3.5">
            <s.icon size={16} className={s.c} />
            <div className="mt-1.5 text-xl font-bold">{s.v}</div>
            <div className="text-[0.72rem] text-white/45">{s.l}</div>
          </div>
        ))}
      </div>

      {weights.length > 1 && (
        <>
          <SectionTitle>Peso</SectionTitle>
          <Card>
            <div className="flex items-center gap-2 text-sm text-white/60">
              <Scale size={16} className="text-azure-300" /> {fmt(weights[0].kg, 1)} → <b className="text-white">{fmt(weights[weights.length - 1].kg, 1)} kg</b>
            </div>
            <Sparkline values={weights.slice(-60).map((w) => w.kg)} className="mt-3 h-24 w-full" />
          </Card>
        </>
      )}

      <SectionTitle>Dias</SectionTitle>
      <div className="space-y-2">
        {days.map(({ key, d, log, m, water }) => {
          const sheet = plan?.sheets.find((s) => s.id === log.workout?.sheetId)
          const isOpen = open === key
          return (
            <div key={key} className="glass overflow-hidden rounded-[1.4rem]">
              <button onClick={() => setOpen(isOpen ? null : key)} className="flex w-full items-center gap-3 p-3.5 text-left">
                <div className="w-12 text-center">
                  <div className="text-[0.65rem] font-semibold uppercase text-white/40">{d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')}</div>
                  <div className="text-xl font-bold leading-none">{d.getDate()}</div>
                </div>
                <div className="grid flex-1 grid-cols-4 gap-1 text-center text-xs">
                  <div>
                    <div className={clsx('font-bold', water >= profile.waterGoalMl ? 'text-aqua-300' : 'text-white/80')}>{fmt(water / 1000, 1)}L</div>
                    <div className="text-white/35">água</div>
                  </div>
                  <div>
                    <div className="font-bold text-white/80">{fmt(m.kcal)}</div>
                    <div className="text-white/35">kcal</div>
                  </div>
                  <div>
                    <div className={clsx('font-bold', sheet ? 'text-ember-300' : 'text-white/30')}>{sheet ? sheet.code : '—'}</div>
                    <div className="text-white/35">treino</div>
                  </div>
                  <div>
                    <div className="font-bold text-white/80">{log.cardio.reduce((s, c) => s + c.minutes, 0)}′</div>
                    <div className="text-white/35">cardio</div>
                  </div>
                </div>
              </button>
              {isOpen && (
                <div className="space-y-1.5 border-t border-white/5 px-4 py-3 text-sm">
                  {log.meals.length === 0 && <div className="text-white/40">Nenhuma refeição registrada.</div>}
                  {log.meals.map((ml) => (
                    <div key={ml.id} className="flex justify-between">
                      <span className="text-white/70">
                        {new Date(ml.at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} · {ml.name}
                      </span>
                      <span className="text-white/50">{fmt(itemsMacros(ml.items, foods).kcal)} kcal</span>
                    </div>
                  ))}
                  <div className="pt-1 text-xs text-white/45">
                    P {fmt(m.protein)}g · C {fmt(m.carbs)}g · G {fmt(m.fat)}g · Fibras {fmt(m.fiber)}g{log.weightKg ? ` · Peso ${fmt(log.weightKg, 1)} kg` : ''}
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
