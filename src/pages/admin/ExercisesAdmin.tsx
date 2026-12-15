import clsx from 'clsx'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { RigFigure } from '../../components/rig/RigFigure'
import { ANIMATION_IDS } from '../../components/rig/animations'
import { Button, Chip, Field, Sheet } from '../../components/ui'
import { BASE_EXERCISES, CATEGORY_LABEL, MUSCLE_LABEL } from '../../data/exercises'
import type { ExerciseCategory, ExerciseDef, Muscle } from '../../lib/types'
import { uid } from '../../lib/util'
import { useApp, useProfile } from '../../store/useApp'
import { AdminHeader } from './common'

function Editor({ initial, onDone }: { initial: ExerciseDef; onDone: () => void }) {
  const profile = useProfile()
  const upsert = useApp((s) => s.upsertExercise)
  const remove = useApp((s) => s.removeExercise)
  const [e, setE] = useState(initial)
  const base = BASE_EXERCISES.find((b) => b.id === e.id)
  const toggle = (k: 'primary' | 'secondary', m: Muscle) => {
    const has = e[k].includes(m)
    const other = k === 'primary' ? 'secondary' : 'primary'
    setE({ ...e, [k]: has ? e[k].filter((x) => x !== m) : [...e[k], m], [other]: e[other].filter((x) => x !== m) })
  }
  return (
    <div className="space-y-4 pb-4">
      <div className="rounded-3xl bg-ink-700/60">
        <RigFigure animation={e.animation} sex={profile?.sex} primary={e.primary} secondary={e.secondary} className="mx-auto h-60 w-60" />
      </div>
      <Field label="Nome">
        <input className="field" value={e.name} onChange={(ev) => setE({ ...e, name: ev.target.value })} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Categoria">
          <select className="field" value={e.category} onChange={(ev) => setE({ ...e, category: ev.target.value as ExerciseCategory })}>
            {Object.entries(CATEGORY_LABEL).map(([k, v]) => (
              <option key={k} value={k} className="bg-ink-850">
                {v}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Animação">
          <select className="field" value={e.animation} onChange={(ev) => setE({ ...e, animation: ev.target.value })}>
            {ANIMATION_IDS.map((a) => (
              <option key={a} value={a} className="bg-ink-850">
                {a}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field label="Equipamento">
        <input className="field" value={e.equipment} onChange={(ev) => setE({ ...e, equipment: ev.target.value })} />
      </Field>
      {(['primary', 'secondary'] as const).map((k) => (
        <div key={k}>
          <span className="label mb-1.5 block">{k === 'primary' ? 'Músculos principais' : 'Músculos auxiliares'}</span>
          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(MUSCLE_LABEL) as Muscle[]).map((m) => (
              <button
                key={m}
                onClick={() => toggle(k, m)}
                className={clsx(
                  'rounded-full px-2.5 py-1 text-xs font-semibold',
                  e[k].includes(m) ? (k === 'primary' ? 'bg-ember-500 text-white' : 'bg-amber-400 text-ink-900') : 'bg-white/5 text-white/50',
                )}
              >
                {MUSCLE_LABEL[m]}
              </button>
            ))}
          </div>
        </div>
      ))}
      <Field label="Execução">
        <textarea className="field min-h-28" value={e.execution} onChange={(ev) => setE({ ...e, execution: ev.target.value })} />
      </Field>
      <Field label="Dica">
        <textarea className="field min-h-16" value={e.tips ?? ''} onChange={(ev) => setE({ ...e, tips: ev.target.value || undefined })} />
      </Field>
      <Button
        size="lg"
        className="w-full"
        disabled={!e.name.trim()}
        onClick={() => {
          upsert(e)
          onDone()
        }}
      >
        Salvar
      </Button>
      {base ? (
        <Button
          variant="soft"
          className="w-full"
          onClick={() => {
            upsert(base)
            onDone()
          }}
        >
          Restaurar padrão
        </Button>
      ) : (
        !initial.id.startsWith('new') && (
          <Button
            variant="danger"
            className="w-full"
            onClick={() => {
              remove(e.id)
              onDone()
            }}
          >
            Excluir
          </Button>
        )
      )}
    </div>
  )
}

export default function ExercisesAdmin() {
  const exercises = useApp((s) => s.data.exercises)
  const profile = useProfile()
  const [cat, setCat] = useState('todos')
  const [edit, setEdit] = useState<ExerciseDef | null>(null)
  const list = exercises.filter((e) => cat === 'todos' || e.category === cat)
  return (
    <div className="pt-safe px-4">
      <AdminHeader
        title="Exercícios"
        subtitle={`${exercises.length} na biblioteca`}
        action={
          <Button
            size="sm"
            onClick={() => setEdit({ id: 'custom-' + uid(), name: '', category: 'peito', equipment: '', primary: [], secondary: [], execution: '', animation: 'supino-reto', custom: true })}
          >
            <Plus size={16} />
          </Button>
        }
      />
      <div className="-mx-4 mb-3 flex gap-2 overflow-x-auto px-4 pb-1">
        {['todos', ...Object.keys(CATEGORY_LABEL)].map((c) => (
          <Chip key={c} active={cat === c} onClick={() => setCat(c)}>
            {c === 'todos' ? 'Todos' : CATEGORY_LABEL[c]}
          </Chip>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        {list.map((e) => (
          <button key={e.id} onClick={() => setEdit(e)} className="glass rounded-[1.4rem] p-2.5 text-left">
            <RigFigure animation={e.animation} sex={profile?.sex} primary={e.primary} secondary={e.secondary} className="mx-auto aspect-square w-full" />
            <div className="mt-1 px-1 text-sm font-semibold leading-tight">{e.name}</div>
            <div className="px-1 text-[0.7rem] text-white/40">{e.primary.map((m) => MUSCLE_LABEL[m]).join(', ')}</div>
          </button>
        ))}
      </div>
      <Sheet open={!!edit} onClose={() => setEdit(null)} title={edit?.name || 'Novo exercício'}>
        {edit && <Editor key={edit.id} initial={edit} onDone={() => setEdit(null)} />}
      </Sheet>
    </div>
  )
}
