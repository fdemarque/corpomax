import clsx from 'clsx'
import { Bell, ChevronRight, Droplets, Dumbbell, Flame, HeartPulse, Plus, Scale, Undo2, Utensils } from 'lucide-react'
import { motion } from 'motion/react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { CardioSheet } from '../components/CardioSheet'
import { MealSheet } from '../components/MealSheet'
import { ProfileHeader } from '../components/ProfileHeader'
import { RigFigure } from '../components/rig/RigFigure'
import { Bar, Button, Card, Ring, SectionTitle, Sheet } from '../components/ui'
import { WeightSheet } from '../components/WeightSheet'
import { enableReminders, remindersEnabled } from '../services/reminders'
import { mealStatuses, suggestedSheet, waterPace, type MealStatus } from '../lib/plan'
import type { Muscle, PlannedMeal } from '../lib/types'
import { dayMacros, fmt, itemsMacros, minutesOf, waterTotal } from '../lib/util'
import { useApp, useExerciseMap, useFoodMap, useProfile, useToday } from '../store/useApp'

export default function Home() {
  const profile = useProfile()
  const day = useToday()
  const foods = useFoodMap()
  const exMap = useExerciseMap()
  const data = useApp((s) => s.data)
  const addWater = useApp((s) => s.addWater)
  const undoWater = useApp((s) => s.undoWater)
  const nav = useNavigate()
  const [meal, setMeal] = useState<PlannedMeal | 'custom' | null>(null)
  const [weightOpen, setWeightOpen] = useState(false)
  const [cardioOpen, setCardioOpen] = useState(false)
  const [waterOpen, setWaterOpen] = useState(false)
  const [customMl, setCustomMl] = useState(250)
  const [remOn, setRemOn] = useState(remindersEnabled())

  const diet = profile ? data.diets[profile.id] : undefined
  const plan = profile ? data.workouts[profile.id] : undefined
  const macros = useMemo(() => dayMacros(day, foods), [day, foods])
  const statuses = useMemo(() => mealStatuses(diet?.meals ?? [], day), [diet, day])
  const sheet = profile ? suggestedSheet(data, profile.id, plan) : undefined

  const trained = useMemo(() => {
    const primary = new Set<Muscle>()
    const secondary = new Set<Muscle>()
    const sh = plan?.sheets.find((x) => x.id === day.workout?.sheetId)
    for (const we of sh?.exercises ?? []) {
      if (!day.workout?.done.includes(we.id)) continue
      const e = exMap.get(we.exerciseId)
      e?.primary.forEach((m) => m !== 'cardio' && primary.add(m))
      e?.secondary.forEach((m) => m !== 'cardio' && secondary.add(m))
    }
    for (const c of day.cardio) exMap.get(c.exerciseId)?.secondary.forEach((m) => m !== 'cardio' && secondary.add(m))
    return { primary: [...primary], secondary: [...secondary].filter((m) => !primary.has(m)) }
  }, [plan, day, exMap])

  if (!profile) return null

  const water = waterTotal(day)
  const wGoal = profile.waterGoalMl
  const pace = waterPace(wGoal)
  const meals = [...(diet?.meals ?? [])].sort((a, b) => minutesOf(a.time) - minutesOf(b.time))
  const nextMeal = meals.find((m) => statuses[m.id] === 'next' || statuses[m.id] === 'late')
  const extraMeals = day.meals.filter((m) => m.kind === 'custom' && !m.mealId)
  const doneCount = sheet && day.workout?.sheetId === sheet.id ? day.workout.done.length : 0
  const cardioMin = day.cardio.reduce((s, c) => s + c.minutes, 0)
  const cardioGoal = plan?.cardio.reduce((s, c) => s + c.minutes, 0) ?? 0
  const toGoal = profile.weightGoalKg ? profile.weightKg - profile.weightGoalKg : 0

  return (
    <div className="pt-safe px-4">
      <ProfileHeader />

      {/* HERO: avatar + peso */}
      <section className="relative -mx-4 flex flex-col items-center overflow-hidden pb-2">
        <div className="absolute top-14 h-72 w-72 rounded-full bg-azure-500/25 blur-[70px]" />
        <div className="animate-spin-slow absolute top-6 h-80 w-80 rounded-full border border-dashed border-azure-300/15" />
        <div className="absolute top-16 h-64 w-64 rounded-full border border-azure-300/10" />
        <motion.div initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5 }}>
          <RigFigure animation="idle" sex={profile.sex} showScene={false} primary={trained.primary} secondary={trained.secondary} className="relative h-[19rem] w-[19rem] drop-shadow-[0_0_28px_rgba(59,130,246,0.45)]" />
        </motion.div>
        <motion.button
          whileTap={{ scale: 0.96 }}
          onClick={() => setWeightOpen(true)}
          className="glass relative -mt-5 flex items-center gap-4 rounded-[1.6rem] px-6 py-3"
        >
          <Scale size={22} className="text-azure-300" />
          <div className="text-left">
            <div className="flex items-baseline gap-1">
              <span className="text-gradient-blue text-[2.6rem] font-extrabold leading-none tracking-tight">{fmt(profile.weightKg, 1)}</span>
              <span className="text-lg font-bold text-white/50">kg</span>
            </div>
            <div className="mt-0.5 text-xs font-medium text-white/50">
              {profile.weightGoalKg ? (Math.abs(toGoal) < 0.05 ? 'meta atingida 🎯' : `meta ${fmt(profile.weightGoalKg, 1)} kg · ${toGoal > 0 ? 'faltam' : 'acima'} ${fmt(Math.abs(toGoal), 1)} kg`) : 'toque para registrar'}
            </div>
          </div>
        </motion.button>
      </section>

      {/* atalhos */}
      <div className="mt-5 grid grid-cols-3 gap-2.5">
        {[
          { icon: Droplets, label: 'Água', value: `${Math.round((water / wGoal) * 100)}%`, color: 'text-aqua-300' },
          { icon: Flame, label: 'Calorias', value: fmt(macros.kcal), color: 'text-ember-400' },
          { icon: Dumbbell, label: 'Treino', value: sheet ? `${doneCount}/${sheet.exercises.length}` : '—', color: 'text-azure-300' },
        ].map((s) => (
          <div key={s.label} className="glass rounded-2xl px-3 py-3">
            <s.icon size={16} className={s.color} />
            <div className="mt-1.5 text-lg font-bold leading-none">{s.value}</div>
            <div className="mt-1 text-[0.7rem] text-white/45">{s.label}</div>
          </div>
        ))}
      </div>

      {/* ÁGUA */}
      <SectionTitle>Hidratação</SectionTitle>
      <Card>
        <div className="flex items-center gap-5">
          <Ring value={water / wGoal} size={132} stroke={12} from="#7ee8fa" to="#3b82f6">
            <Droplets size={18} className="text-aqua-300" />
            <div className="text-2xl font-extrabold leading-tight">{fmt(water / 1000, 2)}</div>
            <div className="text-[0.7rem] text-white/50">de {fmt(wGoal / 1000, 1)} L</div>
          </Ring>
          <div className="flex-1">
            <div className="text-sm text-white/55">{water >= wGoal ? 'Meta do dia batida!' : 'Faltam para a meta'}</div>
            <div className="text-2xl font-bold">{water >= wGoal ? '💧 Parabéns' : `${fmt(wGoal - water)} ml`}</div>
            <div className={clsx('mt-1 text-xs', water >= pace ? 'text-lime-400' : 'text-ember-300')}>
              {water >= pace ? 'No ritmo certo' : `Ideal até agora: ${fmt(pace)} ml`}
            </div>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-4 gap-2">
          {[200, 300, 500].map((ml) => (
            <Button key={ml} variant="soft" size="sm" className="py-2.5" onClick={() => addWater(ml)}>
              +{ml}
            </Button>
          ))}
          <Button variant="soft" size="sm" className="py-2.5" onClick={() => setWaterOpen(true)}>
            <Plus size={16} />
          </Button>
        </div>
        {day.water.length > 0 && (
          <button onClick={undoWater} className="mt-3 flex items-center gap-1.5 text-xs text-white/45 hover:text-white">
            <Undo2 size={13} /> desfazer último ({day.water[day.water.length - 1].ml} ml)
          </button>
        )}
      </Card>

      {/* NUTRIÇÃO */}
      <SectionTitle>Nutrição de hoje</SectionTitle>
      <Card>
        <div className="flex items-end justify-between">
          <div>
            <div className="label">Calorias</div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-gradient-ember text-4xl font-extrabold">{fmt(macros.kcal)}</span>
              <span className="text-sm text-white/45">/ {fmt(profile.goals.kcal)} kcal</span>
            </div>
          </div>
          <div className="text-right text-xs text-white/45">
            restam
            <div className="text-base font-bold text-white">{fmt(Math.max(0, profile.goals.kcal - macros.kcal))}</div>
          </div>
        </div>
        <Bar value={macros.kcal / profile.goals.kcal} color="from-ember-300 to-ember-600" className="mt-3 h-2.5" />
        <div className="mt-5 grid grid-cols-2 gap-x-5 gap-y-4">
          {[
            { k: 'protein', l: 'Proteínas', c: 'from-azure-300 to-azure-600' },
            { k: 'carbs', l: 'Carboidratos', c: 'from-amber-200 to-amber-500' },
            { k: 'fat', l: 'Gorduras', c: 'from-rose-300 to-rose-500' },
            { k: 'fiber', l: 'Fibras', c: 'from-lime-300 to-emerald-500' },
          ].map(({ k, l, c }) => {
            const v = macros[k as keyof typeof macros]
            const g = profile.goals[k as keyof typeof macros]
            return (
              <div key={k}>
                <div className="flex justify-between text-xs">
                  <span className="text-white/60">{l}</span>
                  <span className="font-semibold">
                    {fmt(v)}
                    <span className="text-white/40">/{fmt(g)}g</span>
                  </span>
                </div>
                <Bar value={v / g} color={c} className="mt-1.5" />
              </div>
            )
          })}
        </div>
      </Card>

      {/* REFEIÇÕES */}
      <SectionTitle
        action={
          <button
            onClick={async () => setRemOn(await enableReminders())}
            className={clsx('flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold', remOn ? 'bg-azure-500/15 text-azure-300' : 'bg-white/5 text-white/50')}
          >
            <Bell size={13} /> {remOn ? 'Lembretes on' : 'Ativar lembretes'}
          </button>
        }
      >
        Refeições
      </SectionTitle>
      {nextMeal && (
        <motion.button
          whileTap={{ scale: 0.98 }}
          onClick={() => setMeal(nextMeal)}
          className={clsx(
            'mb-3 flex w-full items-center gap-3 rounded-[1.5rem] p-4 text-left',
            statuses[nextMeal.id] === 'late' ? 'bg-gradient-to-r from-ember-600/30 to-ember-500/10 ring-1 ring-ember-500/40' : 'bg-gradient-to-r from-azure-600/30 to-azure-500/5 ring-1 ring-azure-400/30',
          )}
        >
          <div className={clsx('grid h-11 w-11 place-items-center rounded-2xl', statuses[nextMeal.id] === 'late' ? 'bg-ember-500/25 text-ember-300' : 'bg-azure-500/25 text-azure-300')}>
            <Bell size={20} />
          </div>
          <div className="flex-1">
            <div className="text-xs font-semibold uppercase tracking-wide text-white/55">{statuses[nextMeal.id] === 'late' ? 'Pendente desde ' + nextMeal.time : 'Próxima refeição · ' + nextMeal.time}</div>
            <div className="font-bold">{nextMeal.name}</div>
          </div>
          <span className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold">Marcar</span>
        </motion.button>
      )}
      <Card className="p-2">
        {meals.length === 0 && <div className="p-4 text-sm text-white/50">Nenhuma refeição no plano. Cadastre em Gestão › Dieta.</div>}
        {meals.map((m) => (
          <MealRow key={m.id} meal={m} status={statuses[m.id]} kcal={itemsMacros(m.items, foods).kcal} loggedKcal={day.meals.filter((l) => l.mealId === m.id).reduce((s, l) => s + itemsMacros(l.items, foods).kcal, 0)} onClick={() => setMeal(m)} />
        ))}
        {extraMeals.map((l) => (
          <div key={l.id} className="flex items-center gap-3 rounded-2xl px-3 py-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-ember-500/15 text-ember-300">
              <Utensils size={17} />
            </div>
            <div className="flex-1">
              <div className="text-sm font-semibold">{l.name}</div>
              <div className="text-xs text-white/45">extra · {new Date(l.at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</div>
            </div>
            <div className="text-sm font-semibold text-white/70">{fmt(itemsMacros(l.items, foods).kcal)} kcal</div>
          </div>
        ))}
        <button onClick={() => setMeal('custom')} className="mt-1 flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-white/12 py-3 text-sm font-semibold text-white/65 hover:text-white">
          <Plus size={16} /> Refeição personalizada
        </button>
      </Card>

      {/* TREINO */}
      <SectionTitle>Musculação</SectionTitle>
      <Card onClick={() => nav(sheet ? `/treino/${sheet.id}` : '/treino')} className="relative overflow-hidden">
        <div className="absolute -right-6 -top-4 h-44 w-44 rounded-full bg-ember-500/15 blur-3xl" />
        <div className="flex items-center gap-3">
          <div className="flex-1">
            <div className="label">Treino sugerido</div>
            {sheet ? (
              <>
                <div className="mt-1 flex items-center gap-2">
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-ember-400 to-ember-600 text-lg font-extrabold">{sheet.code}</span>
                  <span className="text-xl font-bold">{sheet.name}</span>
                </div>
                <div className="mt-1.5 text-sm text-white/55">{sheet.focus}</div>
                <div className="mt-4 flex items-center gap-3">
                  <Bar value={doneCount / Math.max(1, sheet.exercises.length)} color="from-ember-300 to-ember-600" className="flex-1" />
                  <span className="text-xs font-semibold text-white/60">
                    {doneCount}/{sheet.exercises.length}
                  </span>
                </div>
              </>
            ) : (
              <div className="mt-1 text-white/60">Cadastre suas fichas em Gestão › Treinos.</div>
            )}
          </div>
          {sheet?.exercises[doneCount % sheet.exercises.length] && (
            <div className="relative -my-3 -mr-2 w-32">
              {(() => {
                const ex = exMap.get(sheet.exercises[doneCount % sheet.exercises.length].exerciseId)
                return ex ? <RigFigure animation={ex.animation} sex={profile.sex} primary={ex.primary} secondary={ex.secondary} className="h-32 w-32" /> : null
              })()}
            </div>
          )}
        </div>
        <div className="mt-3 flex items-center justify-end text-sm font-semibold text-azure-300">
          Escolher ficha <ChevronRight size={16} />
        </div>
      </Card>

      {/* CARDIO */}
      <SectionTitle>Cardio</SectionTitle>
      <Card onClick={() => setCardioOpen(true)}>
        <div className="flex items-center gap-4">
          <Ring value={cardioGoal ? cardioMin / cardioGoal : cardioMin > 0 ? 1 : 0} size={84} stroke={9} from="#ff9f43" to="#f04a1a">
            <HeartPulse size={20} className="text-ember-400" />
          </Ring>
          <div className="flex-1">
            <div className="text-2xl font-bold">
              {cardioMin} <span className="text-base font-semibold text-white/45">min</span>
            </div>
            <div className="text-sm text-white/55">{cardioGoal ? `planejado: ${cardioGoal} min` : 'nenhum cardio planejado'}</div>
            {day.cardio.length > 0 && (
              <div className="mt-1 text-xs text-white/45">{day.cardio.map((c) => `${exMap.get(c.exerciseId)?.name ?? c.exerciseId} ${c.minutes}′`).join(' · ')}</div>
            )}
          </div>
          <span className="grid h-10 w-10 place-items-center rounded-full bg-white/[0.07]">
            <Plus size={18} />
          </span>
        </div>
      </Card>

      <div className="h-6" />

      <MealSheet meal={meal} onClose={() => setMeal(null)} />
      <WeightSheet open={weightOpen} onClose={() => setWeightOpen(false)} />
      <CardioSheet open={cardioOpen} onClose={() => setCardioOpen(false)} />
      <Sheet open={waterOpen} onClose={() => setWaterOpen(false)} title="Adicionar água">
        <div className="py-4 text-center">
          <div className="text-5xl font-extrabold">
            {customMl}
            <span className="text-xl text-white/40"> ml</span>
          </div>
          <input type="range" min={50} max={1500} step={50} value={customMl} onChange={(e) => setCustomMl(+e.target.value)} className="mt-6 w-full accent-sky-400" />
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {[100, 150, 250, 350, 600, 750, 1000].map((v) => (
              <button key={v} onClick={() => setCustomMl(v)} className="rounded-full bg-white/5 px-3 py-1.5 text-sm">
                {v}
              </button>
            ))}
          </div>
          <Button
            size="lg"
            className="mt-6 w-full"
            onClick={() => {
              addWater(customMl)
              setWaterOpen(false)
            }}
          >
            <Droplets size={18} /> Adicionar {customMl} ml
          </Button>
        </div>
      </Sheet>
    </div>
  )
}

function MealRow({ meal, status, kcal, loggedKcal, onClick }: { meal: PlannedMeal; status: MealStatus; kcal: number; loggedKcal: number; onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left transition hover:bg-white/[0.03]">
      <div
        className={clsx(
          'grid h-10 w-10 shrink-0 place-items-center rounded-xl text-xs font-bold',
          status === 'done' && 'bg-gradient-to-br from-lime-400 to-emerald-500 text-ink-900',
          status === 'late' && 'bg-ember-500/15 text-ember-300 ring-1 ring-ember-500/30',
          status === 'next' && 'bg-azure-500/20 text-azure-300 ring-1 ring-azure-400/40',
          status === 'upcoming' && 'bg-white/[0.05] text-white/50',
        )}
      >
        {status === 'done' ? '✓' : meal.time}
      </div>
      <div className="min-w-0 flex-1">
        <div className={clsx('truncate font-semibold', status === 'done' && 'text-white/60')}>{meal.name}</div>
        <div className="text-xs text-white/45">
          {meal.time} · {meal.items.length} itens{status === 'late' && <span className="text-ember-300"> · pendente</span>}
        </div>
      </div>
      <div className="text-right">
        <div className="text-sm font-semibold">{fmt(status === 'done' ? loggedKcal : kcal)}</div>
        <div className="text-[0.65rem] text-white/40">kcal</div>
      </div>
    </button>
  )
}
