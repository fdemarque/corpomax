import clsx from 'clsx'
import { Camera, Loader2, Mic, Minus, Plus, Search, Sparkles, Square, Trash2, Wand2 } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { Food, FoodPortion } from '../lib/types'
import { fmt, itemsMacros, normalize, portionMacros, uid, unitLabel } from '../lib/util'
import { aiStatus, analyzeFood, matchItems, shrinkImage } from '../services/ai'
import { useApp, useFoodMap } from '../store/useApp'
import { Button } from './ui'

export function MacroLine({ items, className }: { items: FoodPortion[]; className?: string }) {
  const foods = useFoodMap()
  const m = itemsMacros(items, foods)
  return (
    <div className={clsx('grid grid-cols-5 gap-1 rounded-2xl bg-white/[0.04] p-3 text-center', className)}>
      {[
        ['kcal', m.kcal, 'text-ember-300'],
        ['prot', m.protein, 'text-azure-300'],
        ['carb', m.carbs, 'text-amber-300'],
        ['gord', m.fat, 'text-rose-300'],
        ['fibra', m.fiber, 'text-lime-300'],
      ].map(([l, v, c]) => (
        <div key={l as string}>
          <div className={clsx('text-base font-bold', c as string)}>{fmt(v as number)}</div>
          <div className="text-[0.65rem] uppercase text-white/40">{l as string}</div>
        </div>
      ))}
    </div>
  )
}

const step = (f?: Food) => (f?.unit === 'un' ? 1 : 10)

export function PortionRow({ item, onChange, onRemove }: { item: FoodPortion; onChange: (qty: number) => void; onRemove?: () => void }) {
  const foods = useFoodMap()
  const f = foods.get(item.foodId)
  const m = portionMacros(f, item.qty)
  return (
    <div className="flex items-center gap-2 rounded-2xl bg-white/[0.035] p-2.5 pl-3.5">
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-semibold">{f?.name ?? 'Alimento removido'}</div>
        <div className="text-[0.7rem] text-white/45">
          {fmt(m.kcal)} kcal · P {fmt(m.protein)} · C {fmt(m.carbs)} · G {fmt(m.fat)} · F {fmt(m.fiber, 1)}
        </div>
      </div>
      <div className="flex items-center rounded-xl bg-white/[0.06]">
        <button className="p-1.5 text-white/60" onClick={() => onChange(Math.max(0, +(item.qty - step(f)).toFixed(2)))}>
          <Minus size={14} />
        </button>
        <input
          inputMode="decimal"
          value={item.qty}
          onChange={(e) => onChange(Number(e.target.value.replace(',', '.')) || 0)}
          className="w-11 bg-transparent text-center text-sm font-semibold outline-none"
        />
        <button className="p-1.5 text-white/60" onClick={() => onChange(+(item.qty + step(f)).toFixed(2))}>
          <Plus size={14} />
        </button>
      </div>
      <span className="w-6 text-xs text-white/40">{unitLabel(f)}</span>
      {onRemove && (
        <button onClick={onRemove} className="p-1 text-white/35 hover:text-red-300">
          <Trash2 size={15} />
        </button>
      )}
    </div>
  )
}

export function FoodSearch({ onPick }: { onPick: (f: Food) => void }) {
  const foods = useApp((s) => s.data.foods)
  const upsertFood = useApp((s) => s.upsertFood)
  const [q, setQ] = useState('')
  const [creating, setCreating] = useState(false)
  const res = useMemo(() => {
    const n = normalize(q)
    if (!n) return []
    return foods.filter((f) => normalize(f.name).includes(n)).slice(0, 8)
  }, [q, foods])
  return (
    <div>
      <div className="relative">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" />
        <input className="field pl-10" placeholder="Buscar alimento (ex.: frango, arroz…)" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {res.length > 0 && (
        <div className="mt-2 overflow-hidden rounded-2xl border border-white/5">
          {res.map((f) => (
            <button
              key={f.id}
              onClick={() => {
                onPick(f)
                setQ('')
              }}
              className="flex w-full items-center justify-between border-b border-white/5 px-3.5 py-2.5 text-left text-sm last:border-0 hover:bg-white/5"
            >
              <span>{f.name}</span>
              <span className="text-xs text-white/40">
                {fmt(f.per100.kcal)} kcal/100{f.unit === 'ml' ? 'ml' : 'g'}
              </span>
            </button>
          ))}
        </div>
      )}
      {q && res.length === 0 && !creating && (
        <button onClick={() => setCreating(true)} className="mt-2 w-full rounded-2xl bg-white/[0.04] p-3 text-sm text-azure-300">
          + Cadastrar “{q}” como novo alimento
        </button>
      )}
      {creating && (
        <QuickFood
          name={q}
          onCancel={() => setCreating(false)}
          onSave={(f) => {
            upsertFood(f)
            onPick(f)
            setCreating(false)
            setQ('')
          }}
        />
      )}
    </div>
  )
}

export function QuickFood({ name, onSave, onCancel, initial }: { name?: string; initial?: Food; onSave: (f: Food) => void; onCancel: () => void }) {
  const [f, setF] = useState<Food>(
    initial ?? { id: 'custom-' + uid(), name: name ?? '', unit: 'g', per100: { kcal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 }, custom: true },
  )
  const num = (k: keyof Food['per100']) => (
    <label className="block">
      <span className="label">{{ kcal: 'kcal', protein: 'Prot.', carbs: 'Carb.', fat: 'Gord.', fiber: 'Fibra' }[k]}</span>
      <input inputMode="decimal" className="field mt-1 px-2 text-center" value={f.per100[k]} onChange={(e) => setF({ ...f, per100: { ...f.per100, [k]: Number(e.target.value.replace(',', '.')) || 0 } })} />
    </label>
  )
  return (
    <div className="mt-2 space-y-3 rounded-2xl bg-white/[0.04] p-3">
      <input className="field" placeholder="Nome do alimento" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
      <div className="flex gap-2">
        {(['g', 'ml', 'un'] as const).map((u) => (
          <button key={u} onClick={() => setF({ ...f, unit: u })} className={clsx('flex-1 rounded-xl py-2 text-sm font-semibold', f.unit === u ? 'bg-white text-ink-900' : 'bg-white/5')}>
            {u === 'un' ? 'unidade' : u}
          </button>
        ))}
      </div>
      {f.unit === 'un' && (
        <label className="block">
          <span className="label">Gramas por unidade</span>
          <input inputMode="decimal" className="field mt-1" value={f.gramsPerUnit ?? ''} onChange={(e) => setF({ ...f, gramsPerUnit: Number(e.target.value) || undefined })} />
        </label>
      )}
      <div className="text-xs text-white/45">Valores por 100 {f.unit === 'ml' ? 'ml' : 'g'}:</div>
      <div className="grid grid-cols-5 gap-1.5">
        {num('kcal')}
        {num('protein')}
        {num('carbs')}
        {num('fat')}
        {num('fiber')}
      </div>
      <div className="flex gap-2">
        <Button variant="soft" className="flex-1" onClick={onCancel}>
          Cancelar
        </Button>
        <Button className="flex-1" disabled={!f.name.trim()} onClick={() => onSave(f)}>
          Salvar
        </Button>
      </div>
    </div>
  )
}

/** Botões de IA: foto do prato, áudio e texto livre. */
export function AiCapture({ onItems }: { onItems: (items: FoodPortion[]) => void }) {
  const foods = useApp((s) => s.data.foods)
  const upsertFood = useApp((s) => s.upsertFood)
  const [enabled, setEnabled] = useState<boolean | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [rec, setRec] = useState<MediaRecorder | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [text, setText] = useState('')
  const [showText, setShowText] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    aiStatus().then(setEnabled)
  }, [])

  const run = async (kind: 'photo' | 'audio' | 'text', payload: Blob | string) => {
    setBusy(kind)
    setMsg(null)
    try {
      const r = await analyzeFood(kind, payload, foods.map((f) => f.name))
      const { portions, newFoods } = matchItems(r.items ?? [], foods)
      newFoods.forEach(upsertFood)
      onItems(portions)
      setMsg(r.transcript ? `“${r.transcript}”` : `${portions.length} item(ns) identificados — revise as quantidades.`)
    } catch (e) {
      setMsg((e as Error).message)
    } finally {
      setBusy(null)
    }
  }

  const toggleRec = async () => {
    if (rec) {
      rec.stop()
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const r = new MediaRecorder(stream)
      const chunks: Blob[] = []
      r.ondataavailable = (e) => chunks.push(e.data)
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop())
        setRec(null)
        void run('audio', new Blob(chunks, { type: r.mimeType || 'audio/webm' }))
      }
      r.start()
      setRec(r)
    } catch {
      setMsg('Não foi possível acessar o microfone.')
    }
  }

  const disabled = !enabled || !!busy
  return (
    <div className="rounded-2xl border border-azure-400/20 bg-gradient-to-br from-azure-500/10 to-transparent p-3">
      <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-azure-300">
        <Sparkles size={14} /> Registrar com IA
        {enabled === false && <span className="ml-auto rounded-full bg-white/5 px-2 py-0.5 text-[0.65rem] font-medium text-white/40">em breve</span>}
      </div>
      <div className="grid grid-cols-3 gap-2">
        <Button variant="soft" size="sm" disabled={disabled} onClick={() => fileRef.current?.click()}>
          {busy === 'photo' ? <Loader2 size={15} className="animate-spin" /> : <Camera size={15} />} Foto
        </Button>
        <Button variant={rec ? 'ember' : 'soft'} size="sm" disabled={disabled && !rec} onClick={toggleRec}>
          {busy === 'audio' ? <Loader2 size={15} className="animate-spin" /> : rec ? <Square size={14} /> : <Mic size={15} />} {rec ? 'Parar' : 'Áudio'}
        </Button>
        <Button variant="soft" size="sm" disabled={disabled} onClick={() => setShowText((v) => !v)}>
          {busy === 'text' ? <Loader2 size={15} className="animate-spin" /> : <Wand2 size={15} />} Texto
        </Button>
      </div>
      {showText && (
        <div className="mt-2 flex gap-2">
          <input className="field py-2 text-sm" placeholder="Ex.: 2 ovos mexidos e 1 pão francês" value={text} onChange={(e) => setText(e.target.value)} />
          <Button size="sm" disabled={!text.trim() || disabled} onClick={() => run('text', text)}>
            OK
          </Button>
        </div>
      )}
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={async (e) => {
          const f = e.target.files?.[0]
          e.target.value = ''
          if (f) void run('photo', await shrinkImage(f))
        }}
      />
      {msg && <div className="mt-2 text-xs text-white/60">{msg}</div>}
    </div>
  )
}

export function FoodBuilder({ items, onChange }: { items: FoodPortion[]; onChange: (items: FoodPortion[]) => void }) {
  return (
    <div className="space-y-3">
      <AiCapture onItems={(add) => onChange([...items, ...add])} />
      <FoodSearch onPick={(f) => onChange([...items, { foodId: f.id, qty: f.unit === 'un' ? 1 : 100 }])} />
      <div className="space-y-2">
        {items.map((it, i) => (
          <PortionRow
            key={i}
            item={it}
            onChange={(qty) => onChange(items.map((x, j) => (j === i ? { ...x, qty } : x)))}
            onRemove={() => onChange(items.filter((_, j) => j !== i))}
          />
        ))}
      </div>
      {items.length > 0 && <MacroLine items={items} />}
    </div>
  )
}
