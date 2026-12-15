import { ArrowLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { useNavigate } from 'react-router'

export function AdminHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  const nav = useNavigate()
  return (
    <header className="flex items-center gap-3 py-3">
      <button onClick={() => nav('/gestao')} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/[0.06]">
        <ArrowLeft size={19} />
      </button>
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-2xl font-extrabold">{title}</h1>
        {subtitle && <p className="truncate text-sm text-white/45">{subtitle}</p>}
      </div>
      {action}
    </header>
  )
}

export const num = (v: string) => Number(v.replace(',', '.')) || 0
