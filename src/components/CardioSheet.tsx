import { Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useApp, useExerciseMap, useProfile, useToday } from '../store/useApp'
import { RigFigure } from './rig/RigFigure'
import { Button, Chip, Field, Sheet } from './ui'

export function CardioSheet({ open, onClose, initial }: { open: boolean; onClose: () => void; initial?: { exerciseId: string; minutes: number } }) {
  const profile = useProfile()
  const exercises = useApp((s) => s.data.exercises).filter((e) => e.category === 'cardio')
  const exMap = useExerciseMap()
  const day = useToday()
  const addCardio = useApp((s) => s.addCardio)
  const removeCardio = useApp((s) => s.removeCardio)
  const [ex, setEx] = useState(exercises[0]?.id ?? '')
  const [min, setMin] = useState(20)
  const [km, setKm] = useState('')
  const [kcal, setKcal] = useState('')

  useEffect(() => {
    if (!open) return
    if (initial) {
      setEx(initial.exerciseId)
      setMin(initial.minutes)
    }
    setKm('')
    setKcal('')
  }, [open, initial])

  const def = exMap.get(ex)
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Registrar cardio"
      footer={
        <Button
          size="lg"
          variant="ember"
          className="mb-1 w-full"
          disabled={!ex || min <= 0}
          onClick={() => {
            addCardio({ exerciseId: ex, minutes: min, distanceKm: Number(km.replace(',', '.')) || undefined, kcal: Number(kcal) || undefined })
            onClose()
          }}
        >
          Salvar {min} min
        </Button>
      }
    >
      <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
        {exercises.map((e) => (
          <Chip key={e.id} active={ex === e.id} onClick={() => setEx(e.id)}>
            {e.name}
          </Chip>
        ))}
      </div>
      {def && (
        <div className="mt-2 flex justify-center">
          <RigFigure animation={def.animation} sex={profile?.sex} primary={def.primary} secondary={def.secondary} className="h-48 w-48" />
        </div>
      )}
      <div className="grid grid-cols-3 gap-3">
        <Field label="Minutos">
          <input inputMode="numeric" className="field text-center text-lg font-bold" value={min} onChange={(e) => setMin(Number(e.target.value) || 0)} />
        </Field>
        <Field label="Km (opc.)">
          <input inputMode="decimal" className="field text-center" value={km} onChange={(e) => setKm(e.target.value)} />
        </Field>
        <Field label="kcal (opc.)">
          <input inputMode="numeric" className="field text-center" value={kcal} onChange={(e) => setKcal(e.target.value)} />
        </Field>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {[10, 15, 20, 30, 45, 60].map((m) => (
          <button key={m} onClick={() => setMin(m)} className="rounded-full bg-white/5 px-3 py-1.5 text-sm">
            {m} min
          </button>
        ))}
      </div>
      {day.cardio.length > 0 && (
        <div className="mt-5 space-y-2">
          <div className="label">Hoje</div>
          {day.cardio.map((c) => (
            <div key={c.id} className="flex items-center gap-3 rounded-2xl bg-white/[0.04] p-3 text-sm">
              <div className="flex-1">
                <b>{exMap.get(c.exerciseId)?.name ?? c.exerciseId}</b> · {c.minutes} min
                {c.distanceKm ? ` · ${c.distanceKm} km` : ''}
                {c.kcal ? ` · ${c.kcal} kcal` : ''}
              </div>
              <button onClick={() => removeCardio(c.id)} className="text-white/40 hover:text-red-300">
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>
      )}
    </Sheet>
  )
}
