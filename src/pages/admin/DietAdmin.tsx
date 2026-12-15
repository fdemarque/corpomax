import { ChevronDown, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { FoodSearch, MacroLine, PortionRow } from '../../components/FoodBuilder'
import { Button, Card, Field } from '../../components/ui'
import type { DietPlan, MealOption, PlannedMeal } from '../../lib/types'
import { fmt, itemsMacros, minutesOf, uid } from '../../lib/util'
import { useApp, useFoodMap, useProfile } from '../../store/useApp'
import { AdminHeader } from './common'

export default function DietAdmin() {
  const profile = useProfile()
  const diet = useApp((s) => (profile ? s.data.diets[profile.id] : undefined)) ?? { meals: [] }
  const setDiet = useApp((s) => s.setDiet)
  const foods = useFoodMap()
  const [open, setOpen] = useState<string | null>(null)
  if (!profile) return null

  const save = (d: DietPlan) => setDiet(profile.id, { ...d, meals: [...d.meals].sort((a, b) => minutesOf(a.time) - minutesOf(b.time)) })
  const upd = (id: string, patch: Partial<PlannedMeal>) => setDiet(profile.id, { ...diet, meals: diet.meals.map((m) => (m.id === id ? { ...m, ...patch } : m)) })
  const total = diet.meals.reduce((s, m) => s + itemsMacros(m.items, foods).kcal, 0)

  return (
    <div className="pt-safe px-4">
      <AdminHeader title="Dieta" subtitle={`${diet.meals.length} refeições · ${fmt(total)} kcal planejadas`} />
      <Card className="mb-3 p-4">
        <Field label="Observações gerais da nutricionista">
          <textarea className="field min-h-20" value={diet.notes ?? ''} onChange={(e) => setDiet(profile.id, { ...diet, notes: e.target.value })} />
        </Field>
      </Card>
      <div className="space-y-2.5">
        {diet.meals.map((m) => {
          const isOpen = open === m.id
          return (
            <div key={m.id} className="glass overflow-hidden rounded-[1.5rem]">
              <button onClick={() => setOpen(isOpen ? null : m.id)} className="flex w-full items-center gap-3 p-4 text-left">
                <span className="rounded-lg bg-white/[0.07] px-2 py-1 text-xs font-bold">{m.time}</span>
                <span className="flex-1 font-semibold">{m.name}</span>
                <span className="text-xs text-white/45">{fmt(itemsMacros(m.items, foods).kcal)} kcal</span>
                <ChevronDown size={17} className={isOpen ? 'rotate-180 text-white/40' : 'text-white/40'} />
              </button>
              {isOpen && (
                <div className="space-y-3 border-t border-white/5 p-4">
                  <div className="grid grid-cols-3 gap-2">
                    <Field label="Nome" className="col-span-2">
                      <input className="field" value={m.name} onChange={(e) => upd(m.id, { name: e.target.value })} />
                    </Field>
                    <Field label="Horário">
                      <input type="time" className="field" value={m.time} onChange={(e) => upd(m.id, { time: e.target.value })} onBlur={() => save(diet)} />
                    </Field>
                  </div>
                  <Field label="Observações / substituições">
                    <textarea className="field min-h-16" value={m.notes ?? ''} onChange={(e) => upd(m.id, { notes: e.target.value })} />
                  </Field>
                  <div className="space-y-2">
                    {m.items.map((it, i) => (
                      <PortionRow
                        key={i}
                        item={it}
                        onChange={(qty) => upd(m.id, { items: m.items.map((x, j) => (j === i ? { ...x, qty } : x)) })}
                        onRemove={() => upd(m.id, { items: m.items.filter((_, j) => j !== i) })}
                      />
                    ))}
                  </div>
                  <FoodSearch onPick={(f) => upd(m.id, { items: [...m.items, { foodId: f.id, qty: f.unit === 'un' ? 1 : 100 }] })} />
                  {m.items.length > 0 && <MacroLine items={m.items} />}
                  {(m.alternatives ?? []).map((alt) => {
                    const updAlt = (patch: Partial<MealOption>) => upd(m.id, { alternatives: (m.alternatives ?? []).map((a) => (a.id === alt.id ? { ...a, ...patch } : a)) })
                    return (
                      <div key={alt.id} className="space-y-2 rounded-2xl border border-white/10 p-3">
                        <div className="flex gap-2">
                          <input className="field py-2 text-sm font-semibold" value={alt.name} onChange={(e) => updAlt({ name: e.target.value })} />
                          <button onClick={() => upd(m.id, { alternatives: (m.alternatives ?? []).filter((a) => a.id !== alt.id) })} className="px-2 text-white/40 hover:text-red-300">
                            <Trash2 size={16} />
                          </button>
                        </div>
                        <textarea className="field min-h-12 text-sm" placeholder="Observações" value={alt.notes ?? ''} onChange={(e) => updAlt({ notes: e.target.value || undefined })} />
                        {alt.items.map((it, i) => (
                          <PortionRow
                            key={i}
                            item={it}
                            onChange={(qty) => updAlt({ items: alt.items.map((x, j) => (j === i ? { ...x, qty } : x)) })}
                            onRemove={() => updAlt({ items: alt.items.filter((_, j) => j !== i) })}
                          />
                        ))}
                        <FoodSearch onPick={(f) => updAlt({ items: [...alt.items, { foodId: f.id, qty: f.unit === 'un' ? 1 : 100 }] })} />
                        {alt.items.length > 0 && <MacroLine items={alt.items} />}
                      </div>
                    )
                  })}
                  <Button
                    variant="soft"
                    size="sm"
                    onClick={() => upd(m.id, { alternatives: [...(m.alternatives ?? []), { id: uid(), name: `Substituição ${(m.alternatives?.length ?? 0) + 1}`, items: [] }] })}
                  >
                    <Plus size={14} /> Substituição
                  </Button>
                  <Button variant="danger" size="sm" onClick={() => setDiet(profile.id, { ...diet, meals: diet.meals.filter((x) => x.id !== m.id) })}>
                    <Trash2 size={14} /> Remover refeição
                  </Button>
                </div>
              )}
            </div>
          )
        })}
      </div>
      <Button
        variant="soft"
        size="lg"
        className="mt-4 w-full"
        onClick={() => {
          const id = uid()
          save({ ...diet, meals: [...diet.meals, { id, name: 'Nova refeição', time: '15:00', items: [] }] })
          setOpen(id)
        }}
      >
        <Plus size={18} /> Adicionar refeição
      </Button>
    </div>
  )
}
