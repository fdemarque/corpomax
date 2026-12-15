import { Plus, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { QuickFood } from '../../components/FoodBuilder'
import { Button, Card, Sheet } from '../../components/ui'
import type { Food } from '../../lib/types'
import { fmt, normalize } from '../../lib/util'
import { useApp } from '../../store/useApp'
import { AdminHeader } from './common'

export default function FoodsAdmin() {
  const foods = useApp((s) => s.data.foods)
  const upsert = useApp((s) => s.upsertFood)
  const remove = useApp((s) => s.removeFood)
  const [q, setQ] = useState('')
  const [edit, setEdit] = useState<Food | 'new' | null>(null)
  const list = useMemo(() => [...foods].filter((f) => normalize(f.name).includes(normalize(q))).sort((a, b) => a.name.localeCompare(b.name)), [foods, q])
  return (
    <div className="pt-safe px-4">
      <AdminHeader
        title="Alimentos"
        subtitle={`${foods.length} cadastrados`}
        action={
          <Button size="sm" onClick={() => setEdit('new')}>
            <Plus size={16} />
          </Button>
        }
      />
      <div className="relative mb-3">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" />
        <input className="field pl-10" placeholder="Buscar" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <Card className="p-1.5">
        {list.map((f) => (
          <button key={f.id} onClick={() => setEdit(f)} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-white/[0.04]">
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold">
                {f.name} {f.custom && <span className="ml-1 rounded bg-azure-500/20 px-1.5 text-[0.6rem] text-azure-300">próprio</span>}
              </div>
              <div className="text-[0.7rem] text-white/40">
                P {fmt(f.per100.protein, 1)} · C {fmt(f.per100.carbs, 1)} · G {fmt(f.per100.fat, 1)} · F {fmt(f.per100.fiber, 1)} {f.unit === 'un' && `· 1 un = ${f.gramsPerUnit}g`}
              </div>
            </div>
            <div className="text-right text-sm font-semibold">
              {fmt(f.per100.kcal)}
              <div className="text-[0.6rem] font-normal text-white/40">kcal/100{f.unit === 'ml' ? 'ml' : 'g'}</div>
            </div>
          </button>
        ))}
      </Card>
      <Sheet open={!!edit} onClose={() => setEdit(null)} title={edit === 'new' ? 'Novo alimento' : 'Editar alimento'}>
        {edit && (
          <div className="pb-4">
            <QuickFood
              key={edit === 'new' ? 'new' : edit.id}
              initial={edit === 'new' ? undefined : edit}
              onCancel={() => setEdit(null)}
              onSave={(f) => {
                upsert(f)
                setEdit(null)
              }}
            />
            {edit !== 'new' && (
              <Button
                variant="danger"
                className="mt-3 w-full"
                onClick={() => {
                  remove(edit.id)
                  setEdit(null)
                }}
              >
                Excluir alimento
              </Button>
            )}
          </div>
        )}
      </Sheet>
    </div>
  )
}
