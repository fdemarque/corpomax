import { Minus, Plus } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { fmt } from '../lib/util'
import { useApp, useProfile } from '../store/useApp'
import { Button, Sheet } from './ui'

export function useWeightHistory(pid?: string) {
  const logs = useApp((s) => s.data.logs)
  return useMemo(
    () =>
      Object.entries(logs)
        .filter(([k, v]) => pid && k.startsWith(pid + '|') && v.weightKg)
        .map(([k, v]) => ({ date: k.split('|')[1], kg: v.weightKg! }))
        .sort((a, b) => (a.date < b.date ? -1 : 1)),
    [logs, pid],
  )
}

export function Sparkline({ values, className }: { values: number[]; className?: string }) {
  if (values.length < 2) return null
  const min = Math.min(...values)
  const max = Math.max(...values)
  const pts = values.map((v, i) => [(i / (values.length - 1)) * 100, 36 - ((v - min) / (max - min || 1)) * 32])
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0]},${p[1]}`).join(' ')
  return (
    <svg viewBox="0 0 100 40" preserveAspectRatio="none" className={className}>
      <defs>
        <linearGradient id="spark" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#60a5fa" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#60a5fa" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${d} L100,40 L0,40 Z`} fill="url(#spark)" />
      <path d={d} fill="none" stroke="#9cc5ff" strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

export function WeightSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const profile = useProfile()
  const logWeight = useApp((s) => s.logWeight)
  const hist = useWeightHistory(profile?.id)
  const [kg, setKg] = useState(profile?.weightKg ?? 70)
  useEffect(() => {
    if (open && profile) setKg(profile.weightKg)
  }, [open, profile])
  if (!profile) return null
  const first = hist[0]?.kg
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Registrar peso"
      footer={
        <Button
          size="lg"
          className="mb-1 w-full"
          onClick={() => {
            logWeight(Math.round(kg * 10) / 10)
            onClose()
          }}
        >
          Salvar {fmt(kg, 1)} kg
        </Button>
      }
    >
      <div className="flex items-center justify-center gap-6 py-6">
        <button onClick={() => setKg((v) => +(v - 0.1).toFixed(1))} className="grid h-14 w-14 place-items-center rounded-full bg-white/[0.07]">
          <Minus />
        </button>
        <div className="text-center">
          <input
            inputMode="decimal"
            value={String(kg).replace('.', ',')}
            onChange={(e) => setKg(Number(e.target.value.replace(',', '.')) || 0)}
            className="text-gradient-blue w-40 bg-transparent text-center text-6xl font-extrabold outline-none"
          />
          <div className="text-white/45">kg</div>
        </div>
        <button onClick={() => setKg((v) => +(v + 0.1).toFixed(1))} className="grid h-14 w-14 place-items-center rounded-full bg-white/[0.07]">
          <Plus />
        </button>
      </div>
      {hist.length > 1 && (
        <div className="rounded-2xl bg-white/[0.04] p-4">
          <div className="flex justify-between text-xs text-white/50">
            <span>Evolução ({hist.length} registros)</span>
            <span>
              {first !== undefined && (
                <b className={hist[hist.length - 1].kg <= first ? 'text-lime-400' : 'text-ember-300'}>
                  {hist[hist.length - 1].kg - first > 0 ? '+' : ''}
                  {fmt(hist[hist.length - 1].kg - first, 1)} kg
                </b>
              )}
            </span>
          </div>
          <Sparkline values={hist.slice(-30).map((h) => h.kg)} className="mt-2 h-20 w-full" />
        </div>
      )}
    </Sheet>
  )
}
