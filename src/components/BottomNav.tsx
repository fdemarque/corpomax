import clsx from 'clsx'
import { CalendarDays, Dumbbell, House, SlidersHorizontal } from 'lucide-react'
import { motion } from 'motion/react'
import { NavLink, useLocation } from 'react-router'

const items = [
  { to: '/', label: 'Início', icon: House },
  { to: '/treino', label: 'Treino', icon: Dumbbell },
  { to: '/diario', label: 'Diário', icon: CalendarDays },
  { to: '/gestao', label: 'Gestão', icon: SlidersHorizontal },
]

export function BottomNav() {
  const loc = useLocation()
  const active = (to: string) => (to === '/' ? loc.pathname === '/' : loc.pathname.startsWith(to))
  return (
    <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 mx-auto max-w-lg px-4">
      <div className="glass flex items-center justify-around rounded-[1.6rem] bg-ink-850/80 px-2 py-2">
        {items.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} className="relative flex flex-1 flex-col items-center gap-0.5 py-1.5">
            {active(to) && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-2xl bg-white/[0.08]" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
            <Icon size={21} className={clsx('relative transition', active(to) ? 'text-azure-300' : 'text-white/45')} />
            <span className={clsx('relative text-[0.68rem] font-semibold', active(to) ? 'text-white' : 'text-white/45')}>{label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
