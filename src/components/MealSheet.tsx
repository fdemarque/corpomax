import { Check, ClipboardList, PencilLine, Undo2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { FoodPortion, PlannedMeal } from '../lib/types'
import { useApp, useToday } from '../store/useApp'
import { FoodBuilder, MacroLine, PortionRow } from './FoodBuilder'
import { Button, Chip, Sheet } from './ui'

export function MealSheet({ meal, onClose }: { meal: PlannedMeal | 'custom' | null; onClose: () => void }) {
  const day = useToday()
  const logMeal = useApp((s) => s.logMeal)
  const removeMeal = useApp((s) => s.removeMeal)
  const planned = meal && meal !== 'custom' ? meal : null
  const [tab, setTab] = useState<'plan' | 'custom'>('plan')
  const [planItems, setPlanItems] = useState<FoodPortion[]>([])
  const [items, setItems] = useState<FoodPortion[]>([])
  const [name, setName] = useState('')
  const [opt, setOpt] = useState(0)
  const [notesOpen, setNotesOpen] = useState(false)
  const options = planned ? [{ id: planned.id, name: 'Principal', items: planned.items, notes: planned.notes }, ...(planned.alternatives ?? [])] : []
  const current = options[opt]

  useEffect(() => {
    if (!meal) return
    setTab(meal === 'custom' ? 'custom' : 'plan')
    setOpt(0)
    setPlanItems(planned ? planned.items.map((i) => ({ ...i })) : [])
    setItems([])
    setName(planned ? planned.name : 'Refeição extra')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meal])

  const logged = planned ? day.meals.filter((l) => l.mealId === planned.id) : []

  const save = () => {
    if (tab === 'plan' && planned)
      logMeal({ mealId: planned.id, name: opt ? `${planned.name} · ${current?.name}` : planned.name, kind: 'plan', items: planItems.filter((i) => i.qty > 0) })
    else logMeal({ mealId: planned?.id, name: name || 'Refeição', kind: 'custom', items: items.filter((i) => i.qty > 0) })
    onClose()
  }

  return (
    <Sheet
      open={!!meal}
      onClose={onClose}
      title={
        <div>
          {planned ? planned.name : 'Refeição personalizada'}
          {planned && <div className="text-xs font-medium text-white/45">Plano: {planned.time}</div>}
        </div>
      }
      footer={
        <Button size="lg" variant={tab === 'plan' ? 'primary' : 'ember'} className="mb-1 w-full" disabled={tab === 'custom' ? items.length === 0 : planItems.length === 0} onClick={save}>
          <Check size={18} /> {logged.length ? 'Registrar novamente' : 'Marcar como feita'}
        </Button>
      }
    >
      {logged.length > 0 && (
        <div className="mb-4 space-y-2">
          {logged.map((l) => (
            <div key={l.id} className="flex items-center gap-3 rounded-2xl bg-lime-400/10 p-3 ring-1 ring-lime-400/25">
              <Check size={18} className="text-lime-400" />
              <div className="flex-1 text-sm">
                <div className="font-semibold">Feita às {new Date(l.at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</div>
                <div className="text-xs text-white/50">{l.kind === 'plan' ? 'Conforme o plano' : 'Personalizada'} · {l.items.length} itens</div>
              </div>
              <button onClick={() => removeMeal(l.id)} className="flex items-center gap-1 text-xs text-white/50 hover:text-white">
                <Undo2 size={13} /> desfazer
              </button>
            </div>
          ))}
        </div>
      )}

      {planned && (
        <div className="mb-4 flex gap-2">
          <Chip active={tab === 'plan'} onClick={() => setTab('plan')}>
            <span className="flex items-center gap-1.5">
              <ClipboardList size={14} /> Do plano
            </span>
          </Chip>
          <Chip active={tab === 'custom'} onClick={() => setTab('custom')}>
            <span className="flex items-center gap-1.5">
              <PencilLine size={14} /> Personalizada
            </span>
          </Chip>
        </div>
      )}

      {tab === 'plan' && planned ? (
        <div className="space-y-2">
          {options.length > 1 && (
            <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
              {options.map((o, i) => (
                <button
                  key={o.id}
                  onClick={() => {
                    setOpt(i)
                    setPlanItems(o.items.map((x) => ({ ...x })))
                  }}
                  className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold ${opt === i ? 'bg-azure-500 text-white' : 'bg-white/[0.06] text-white/60'}`}
                >
                  {o.name}
                </button>
              ))}
            </div>
          )}
          {current?.notes && (
            <button onClick={() => setNotesOpen((v) => !v)} className="w-full rounded-2xl bg-white/[0.04] p-3 text-left text-sm text-white/60">
              <span className={notesOpen ? 'whitespace-pre-line' : 'line-clamp-2'}>{current.notes}</span>
              <span className="mt-1 block text-xs font-semibold text-azure-300">{notesOpen ? 'ver menos' : 'ver orientações'}</span>
            </button>
          )}
          {planItems.map((it, i) => (
            <PortionRow key={i} item={it} onChange={(qty) => setPlanItems(planItems.map((x, j) => (j === i ? { ...x, qty } : x)))} />
          ))}
          <MacroLine items={planItems} className="mt-3" />
          <p className="pt-1 text-xs text-white/40">Ajuste as quantidades se comeu um pouco diferente do plano.</p>
        </div>
      ) : (
        <div className="space-y-3">
          <input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome da refeição" />
          {planned && items.length === 0 && (
            <button onClick={() => setItems(planned.items.map((i) => ({ ...i })))} className="text-sm font-semibold text-azure-300">
              Começar a partir do plano
            </button>
          )}
          <FoodBuilder items={items} onChange={setItems} />
        </div>
      )}
    </Sheet>
  )
}
