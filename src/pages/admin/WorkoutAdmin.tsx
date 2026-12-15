import clsx from 'clsx'
import { ArrowDown, ArrowUp, ChevronDown, Plus, Search, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { RigFigure } from '../../components/rig/RigFigure'
import { Button, Card, Chip, Field, SectionTitle, Sheet } from '../../components/ui'
import { CATEGORY_LABEL } from '../../data/exercises'
import type { ExerciseDef, WorkoutExercise, WorkoutPlan, WorkoutSheet } from '../../lib/types'
import { normalize, uid } from '../../lib/util'
import { useApp, useExerciseMap, useProfile } from '../../store/useApp'
import { AdminHeader, num } from './common'

export function ExercisePicker({ open, onClose, onPick, category }: { open: boolean; onClose: () => void; onPick: (e: ExerciseDef) => void; category?: string }) {
  const all = useApp((s) => s.data.exercises)
  const profile = useProfile()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState<string>(category ?? 'todos')
  const list = useMemo(() => all.filter((e) => (cat === 'todos' || e.category === cat) && normalize(e.name).includes(normalize(q))), [all, q, cat])
  return (
    <Sheet open={open} onClose={onClose} title="Escolher exercício">
      <div className="relative">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" />
        <input className="field pl-10" placeholder="Buscar" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="-mx-5 mt-3 flex gap-2 overflow-x-auto px-5 pb-1">
        {['todos', ...Object.keys(CATEGORY_LABEL)].map((c) => (
          <Chip key={c} active={cat === c} onClick={() => setCat(c)}>
            {c === 'todos' ? 'Todos' : CATEGORY_LABEL[c]}
          </Chip>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {list.map((e) => (
          <button
            key={e.id}
            onClick={() => {
              onPick(e)
              onClose()
            }}
            className="rounded-2xl bg-white/[0.04] p-2 text-left hover:bg-white/[0.08]"
          >
            <RigFigure animation={e.animation} sex={profile?.sex} primary={e.primary} secondary={e.secondary} playing={false} className="mx-auto h-24 w-24" />
            <div className="mt-1 text-sm font-semibold leading-tight">{e.name}</div>
            <div className="text-[0.7rem] text-white/40">{CATEGORY_LABEL[e.category]}</div>
          </button>
        ))}
      </div>
    </Sheet>
  )
}

function ExRow({ we, onChange, onRemove, onMove }: { we: WorkoutExercise; onChange: (w: WorkoutExercise) => void; onRemove: () => void; onMove: (d: -1 | 1) => void }) {
  const exMap = useExerciseMap()
  const [open, setOpen] = useState(false)
  const [pick, setPick] = useState(false)
  const e = exMap.get(we.exerciseId)
  return (
    <div className="rounded-2xl bg-white/[0.035]">
      <div className="flex items-center gap-2 p-2.5 pl-3">
        <button onClick={() => setOpen(!open)} className="min-w-0 flex-1 text-left">
          <div className="truncate text-sm font-semibold">{e?.name ?? we.exerciseId}</div>
          <div className="text-xs text-white/45">
            {we.sets}×{we.reps}
            {we.load ? ` · ${we.load}` : ''}
            {we.restSec ? ` · ${we.restSec}s` : ''}
          </div>
        </button>
        <button onClick={() => onMove(-1)} className="p-1.5 text-white/40">
          <ArrowUp size={15} />
        </button>
        <button onClick={() => onMove(1)} className="p-1.5 text-white/40">
          <ArrowDown size={15} />
        </button>
        <button onClick={() => setOpen(!open)} className="p-1.5 text-white/40">
          <ChevronDown size={16} className={clsx(open && 'rotate-180')} />
        </button>
      </div>
      {open && (
        <div className="space-y-3 border-t border-white/5 p-3">
          <Button variant="soft" size="sm" onClick={() => setPick(true)}>
            Trocar exercício
          </Button>
          <div className="grid grid-cols-4 gap-2">
            <Field label="Séries">
              <input inputMode="numeric" className="field px-2 text-center" value={we.sets} onChange={(ev) => onChange({ ...we, sets: num(ev.target.value) })} />
            </Field>
            <Field label="Reps">
              <input className="field px-2 text-center" value={we.reps} onChange={(ev) => onChange({ ...we, reps: ev.target.value })} />
            </Field>
            <Field label="Carga">
              <input className="field px-2 text-center" value={we.load ?? ''} onChange={(ev) => onChange({ ...we, load: ev.target.value })} />
            </Field>
            <Field label="Desc. (s)">
              <input inputMode="numeric" className="field px-2 text-center" value={we.restSec ?? ''} onChange={(ev) => onChange({ ...we, restSec: num(ev.target.value) || undefined })} />
            </Field>
          </div>
          <Field label="Observações (técnica, cadência, drop-set…)">
            <input className="field" value={we.notes ?? ''} onChange={(ev) => onChange({ ...we, notes: ev.target.value || undefined })} />
          </Field>
          <Button variant="danger" size="sm" onClick={onRemove}>
            <Trash2 size={14} /> Remover
          </Button>
          <ExercisePicker open={pick} onClose={() => setPick(false)} onPick={(x) => onChange({ ...we, exerciseId: x.id })} />
        </div>
      )}
    </div>
  )
}

export default function WorkoutAdmin() {
  const profile = useProfile()
  const plan = useApp((s) => (profile ? s.data.workouts[profile.id] : undefined)) ?? { sheets: [], cardio: [] }
  const setPlan = useApp((s) => s.setWorkoutPlan)
  const exMap = useExerciseMap()
  const [sel, setSel] = useState(plan.sheets[0]?.id)
  const [pick, setPick] = useState<'ex' | 'cardio' | null>(null)
  if (!profile) return null
  const save = (p: WorkoutPlan) => setPlan(profile.id, p)
  const sheet = plan.sheets.find((s) => s.id === sel) ?? plan.sheets[0]
  const updSheet = (s: WorkoutSheet) => save({ ...plan, sheets: plan.sheets.map((x) => (x.id === s.id ? s : x)) })

  return (
    <div className="pt-safe px-4">
      <AdminHeader title="Treinos" subtitle="Fichas da academia" />
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {plan.sheets.map((s) => (
          <Chip key={s.id} active={sheet?.id === s.id} onClick={() => setSel(s.id)}>
            Ficha {s.code}
          </Chip>
        ))}
        <Chip
          onClick={() => {
            const code = String.fromCharCode(65 + plan.sheets.length)
            const s: WorkoutSheet = { id: uid(), code, name: `Ficha ${code}`, focus: '', exercises: [] }
            save({ ...plan, sheets: [...plan.sheets, s] })
            setSel(s.id)
          }}
        >
          <Plus size={14} className="inline" /> Nova
        </Chip>
      </div>

      {sheet && (
        <Card className="mt-3 space-y-3">
          <div className="grid grid-cols-4 gap-2">
            <Field label="Letra">
              <input className="field px-2 text-center font-bold" value={sheet.code} onChange={(e) => updSheet({ ...sheet, code: e.target.value.toUpperCase().slice(0, 2) })} />
            </Field>
            <Field label="Nome" className="col-span-3">
              <input className="field" value={sheet.name} onChange={(e) => updSheet({ ...sheet, name: e.target.value })} />
            </Field>
          </div>
          <Field label="Foco (grupos musculares)">
            <input className="field" value={sheet.focus} onChange={(e) => updSheet({ ...sheet, focus: e.target.value })} placeholder="Ex.: Peito · Ombros · Tríceps" />
          </Field>
          <div className="space-y-2">
            {sheet.exercises.map((we, i) => (
              <ExRow
                key={we.id}
                we={we}
                onChange={(n) => updSheet({ ...sheet, exercises: sheet.exercises.map((x) => (x.id === we.id ? n : x)) })}
                onRemove={() => updSheet({ ...sheet, exercises: sheet.exercises.filter((x) => x.id !== we.id) })}
                onMove={(d) => {
                  const arr = [...sheet.exercises]
                  const j = i + d
                  if (j < 0 || j >= arr.length) return
                  ;[arr[i], arr[j]] = [arr[j], arr[i]]
                  updSheet({ ...sheet, exercises: arr })
                }}
              />
            ))}
          </div>
          <div className="flex gap-2">
            <Button variant="soft" className="flex-1" onClick={() => setPick('ex')}>
              <Plus size={16} /> Exercício
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                if (!confirm(`Excluir a ficha ${sheet.code}?`)) return
                save({ ...plan, sheets: plan.sheets.filter((s) => s.id !== sheet.id) })
                setSel(plan.sheets[0]?.id)
              }}
            >
              <Trash2 size={16} />
            </Button>
          </div>
        </Card>
      )}

      <SectionTitle>Cardio</SectionTitle>
      <Card className="space-y-2">
        {plan.cardio.map((c) => (
          <div key={c.id} className="flex items-center gap-2 rounded-2xl bg-white/[0.035] p-2.5 pl-3">
            <div className="flex-1 text-sm font-semibold">{exMap.get(c.exerciseId)?.name ?? c.exerciseId}</div>
            <input inputMode="numeric" className="field w-16 px-2 py-1.5 text-center" value={c.minutes} onChange={(e) => save({ ...plan, cardio: plan.cardio.map((x) => (x.id === c.id ? { ...x, minutes: num(e.target.value) } : x)) })} />
            <span className="text-xs text-white/40">min</span>
            <input className="field w-28 px-2 py-1.5 text-xs" placeholder="obs." value={c.notes ?? ''} onChange={(e) => save({ ...plan, cardio: plan.cardio.map((x) => (x.id === c.id ? { ...x, notes: e.target.value } : x)) })} />
            <button onClick={() => save({ ...plan, cardio: plan.cardio.filter((x) => x.id !== c.id) })} className="p-1 text-white/35">
              <Trash2 size={15} />
            </button>
          </div>
        ))}
        <Button variant="soft" className="w-full" onClick={() => setPick('cardio')}>
          <Plus size={16} /> Cardio
        </Button>
      </Card>

      <ExercisePicker
        key={pick ?? 'none'}
        open={!!pick}
        category={pick === 'cardio' ? 'cardio' : undefined}
        onClose={() => setPick(null)}
        onPick={(e) => {
          if (pick === 'cardio') save({ ...plan, cardio: [...plan.cardio, { id: uid(), exerciseId: e.id, minutes: 20 }] })
          else if (sheet) updSheet({ ...sheet, exercises: [...sheet.exercises, { id: uid(), exerciseId: e.id, sets: 3, reps: '12', restSec: 60 }] })
        }}
      />
    </div>
  )
}
