import clsx from 'clsx'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft, Check, ChevronDown, Info, Timer, Trophy, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { RigFigure } from '../components/rig/RigFigure'
import { Button, Ring } from '../components/ui'
import { MUSCLE_LABEL } from '../data/exercises'
import type { WorkoutExercise } from '../lib/types'
import { useApp, useExerciseMap, useProfile, useToday } from '../store/useApp'

function lastLoad(logs: ReturnType<typeof useApp.getState>['data']['logs'], pid: string, weId: string) {
  const keys = Object.keys(logs)
    .filter((k) => k.startsWith(pid + '|'))
    .sort()
    .reverse()
  for (const k of keys) {
    const l = logs[k].workout?.loads[weId]
    if (l) return l
  }
  return undefined
}

export default function WorkoutSheetPage() {
  const { sheetId } = useParams()
  const nav = useNavigate()
  const profile = useProfile()
  const plan = useApp((s) => (profile ? s.data.workouts[profile.id] : undefined))
  const logs = useApp((s) => s.data.logs)
  const day = useToday()
  const exMap = useExerciseMap()
  const toggle = useApp((s) => s.toggleExercise)
  const setLoad = useApp((s) => s.setLoad)
  const finish = useApp((s) => s.finishWorkout)
  const [open, setOpen] = useState<string | null>(null)
  const [rest, setRest] = useState<{ total: number; left: number } | null>(null)

  useEffect(() => {
    if (!rest) return
    if (rest.left <= 0) {
      navigator.vibrate?.([200, 100, 200])
      const t = setTimeout(() => setRest(null), 1500)
      return () => clearTimeout(t)
    }
    const t = setTimeout(() => setRest({ ...rest, left: rest.left - 1 }), 1000)
    return () => clearTimeout(t)
  }, [rest])

  const sheet = plan?.sheets.find((s) => s.id === sheetId)
  if (!profile || !sheet) return <div className="p-6">Ficha não encontrada.</div>

  const w = day.workout?.sheetId === sheet.id ? day.workout : undefined
  const done = new Set(w?.done ?? [])
  const progress = done.size / Math.max(1, sheet.exercises.length)
  const otherToday = day.workout && day.workout.sheetId !== sheet.id

  const onCheck = (we: WorkoutExercise) => {
    const wasDone = done.has(we.id)
    toggle(sheet.id, we.id)
    if (!wasDone) {
      navigator.vibrate?.(30)
      const next = sheet.exercises.find((x) => x.id !== we.id && !done.has(x.id))
      setOpen(next?.id ?? null)
    }
  }

  return (
    <div className="pt-safe px-4">
      <header className="flex items-center gap-3 py-2">
        <button onClick={() => nav('/treino')} className="grid h-10 w-10 place-items-center rounded-full bg-white/[0.06]">
          <ArrowLeft size={19} />
        </button>
        <div className="flex-1" />
      </header>

      <section className="flex items-center gap-4 pb-4">
        <Ring value={progress} size={92} stroke={9} from="#ffc078" to="#f04a1a">
          <span className="text-3xl font-extrabold">{sheet.code}</span>
        </Ring>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-extrabold leading-tight">{sheet.name}</h1>
          <p className="text-white/55">{sheet.focus}</p>
          <p className="mt-1 text-sm text-white/40">
            {done.size} de {sheet.exercises.length} concluídos
            {w?.finishedAt && <span className="text-lime-400"> · treino finalizado ✓</span>}
          </p>
        </div>
      </section>

      {otherToday && (
        <div className="mb-3 flex items-start gap-2 rounded-2xl bg-amber-400/10 p-3 text-sm text-amber-200 ring-1 ring-amber-300/20">
          <Info size={16} className="mt-0.5 shrink-0" /> Você já começou outra ficha hoje. Marcar exercícios aqui troca o treino do dia para esta ficha.
        </div>
      )}

      <div className="space-y-2.5">
        {sheet.exercises.map((we, i) => {
          const e = exMap.get(we.exerciseId)
          const isOpen = open === we.id
          const isDone = done.has(we.id)
          const prev = lastLoad(logs, profile.id, we.id)
          return (
            <motion.div key={we.id} layout className={clsx('glass overflow-hidden rounded-[1.5rem]', isDone && 'opacity-70')}>
              <div className="flex items-center gap-3 p-3 pl-4">
                <button onClick={() => setOpen(isOpen ? null : we.id)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                  <span className="w-5 text-sm font-bold text-white/35">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <div className={clsx('truncate font-semibold', isDone && 'line-through decoration-white/30')}>{e?.name ?? we.exerciseId}</div>
                    <div className="text-xs text-white/50">
                      {we.sets} × {we.reps}
                      {(w?.loads[we.id] || we.load) && <> · {w?.loads[we.id] || we.load}</>}
                      {we.restSec ? <> · {we.restSec}s</> : null}
                    </div>
                  </div>
                  <ChevronDown size={18} className={clsx('shrink-0 text-white/35 transition', isOpen && 'rotate-180')} />
                </button>
                <motion.button
                  whileTap={{ scale: 0.85 }}
                  onClick={() => onCheck(we)}
                  className={clsx('grid h-10 w-10 shrink-0 place-items-center rounded-full transition', isDone ? 'bg-gradient-to-br from-lime-300 to-emerald-500 text-ink-900' : 'bg-white/[0.07] text-white/40')}
                >
                  <Check size={19} strokeWidth={3} />
                </motion.button>
              </div>
              <AnimatePresence initial={false}>
                {isOpen && e && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.28 }}>
                    <div className="px-4 pb-4">
                      <div className="relative overflow-hidden rounded-[1.25rem] bg-gradient-to-b from-ink-700/80 to-ink-850">
                        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-azure-500/10 to-transparent" />
                        <RigFigure animation={e.animation} sex={profile.sex} primary={e.primary} secondary={e.secondary} className="relative mx-auto aspect-square w-full max-w-[20rem]" />
                        <div className="absolute left-3 top-3 rounded-full bg-black/30 px-2.5 py-1 text-[0.65rem] font-semibold uppercase tracking-wide text-white/60 backdrop-blur">{e.equipment}</div>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {e.primary.map((m) => (
                          <span key={m} className="rounded-full bg-ember-500/20 px-2.5 py-1 text-xs font-semibold text-ember-300 ring-1 ring-ember-500/30">
                            {MUSCLE_LABEL[m]}
                          </span>
                        ))}
                        {e.secondary.map((m) => (
                          <span key={m} className="rounded-full bg-amber-400/10 px-2.5 py-1 text-xs font-medium text-amber-200/80">
                            {MUSCLE_LABEL[m]}
                          </span>
                        ))}
                      </div>
                      <div className="mt-3">
                        <div className="label">Execução</div>
                        <p className="mt-1 text-sm leading-relaxed text-white/75">{e.execution}</p>
                        {e.tips && <p className="mt-2 rounded-xl bg-azure-500/10 p-2.5 text-sm text-azure-200/90">💡 {e.tips}</p>}
                        {we.notes && <p className="mt-2 rounded-xl bg-white/[0.05] p-2.5 text-sm text-white/70">📝 {we.notes}</p>}
                      </div>
                      <div className="mt-4 flex items-end gap-2">
                        <label className="flex-1">
                          <span className="label">Carga de hoje</span>
                          <input
                            className="field mt-1"
                            placeholder={prev ?? we.load ?? 'ex.: 20 kg'}
                            value={w?.loads[we.id] ?? ''}
                            onChange={(ev) => setLoad(sheet.id, we.id, ev.target.value)}
                          />
                        </label>
                        {we.restSec ? (
                          <Button variant="soft" className="py-3" onClick={() => setRest({ total: we.restSec!, left: we.restSec! })}>
                            <Timer size={16} /> {we.restSec}s
                          </Button>
                        ) : null}
                      </div>
                      {prev && <div className="mt-1 text-xs text-white/40">Última carga registrada: {prev}</div>}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )
        })}
      </div>

      <div className="mt-6">
        <Button
          size="lg"
          variant={progress >= 1 ? 'ember' : 'soft'}
          className="w-full"
          disabled={done.size === 0 || !!w?.finishedAt}
          onClick={() => {
            finish()
            navigator.vibrate?.([60, 40, 120])
          }}
        >
          <Trophy size={18} /> {w?.finishedAt ? 'Treino concluído' : 'Concluir treino'}
        </Button>
      </div>

      <AnimatePresence>
        {rest && (
          <motion.div initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }} className="fixed inset-x-0 bottom-28 z-40 mx-auto flex w-fit items-center gap-3 rounded-full bg-ink-700/95 px-5 py-3 shadow-2xl ring-1 ring-white/10 backdrop-blur">
            <Timer size={18} className={rest.left <= 0 ? 'text-lime-400' : 'text-ember-400'} />
            <span className="text-xl font-bold tabular-nums">{rest.left > 0 ? `${Math.floor(rest.left / 60)}:${String(rest.left % 60).padStart(2, '0')}` : 'Bora!'}</span>
            <button onClick={() => setRest(null)} className="text-white/50">
              <X size={18} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
