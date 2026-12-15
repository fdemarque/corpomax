import clsx from 'clsx'
import { AnimatePresence, motion } from 'motion/react'
import { X } from 'lucide-react'
import { useEffect, type ButtonHTMLAttributes, type ReactNode } from 'react'

export function Card({ className, children, onClick }: { className?: string; children: ReactNode; onClick?: () => void }) {
  const Comp = onClick ? motion.button : motion.div
  return (
    <Comp
      onClick={onClick}
      whileTap={onClick ? { scale: 0.985 } : undefined}
      className={clsx('glass block w-full rounded-[1.75rem] p-5 text-left', className)}
    >
      {children}
    </Comp>
  )
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' | 'soft' | 'ember' | 'danger'; size?: 'sm' | 'md' | 'lg' }
export function Button({ variant = 'primary', size = 'md', className, children, ...rest }: BtnProps) {
  return (
    <button
      {...rest}
      className={clsx(
        'inline-flex items-center justify-center gap-2 rounded-2xl font-semibold transition active:scale-[0.97] disabled:opacity-40 disabled:active:scale-100',
        size === 'sm' && 'px-3 py-1.5 text-sm',
        size === 'md' && 'px-4 py-2.5 text-sm',
        size === 'lg' && 'px-5 py-3.5 text-base',
        variant === 'primary' && 'bg-gradient-to-br from-azure-400 to-azure-600 text-white shadow-lg shadow-azure-600/30',
        variant === 'ember' && 'bg-gradient-to-br from-ember-400 to-ember-600 text-white shadow-lg shadow-ember-600/30',
        variant === 'soft' && 'bg-white/[0.07] text-white hover:bg-white/10',
        variant === 'ghost' && 'text-white/70 hover:text-white',
        variant === 'danger' && 'bg-red-500/15 text-red-300 hover:bg-red-500/25',
        className,
      )}
    >
      {children}
    </button>
  )
}

export function Ring({ value, size = 120, stroke = 11, from = '#38d3f5', to = '#3b82f6', track = 'rgba(255,255,255,0.07)', children }: { value: number; size?: number; stroke?: number; from?: string; to?: string; track?: string; children?: ReactNode }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const v = Math.max(0, Math.min(1, value))
  const id = `rg-${from.slice(1)}-${to.slice(1)}`
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={from} />
            <stop offset="100%" stopColor={to} />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={`url(#${id})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - v) }}
          transition={{ type: 'spring', stiffness: 60, damping: 18 }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  )
}

export function Bar({ value, color = 'from-azure-400 to-azure-600', className }: { value: number; color?: string; className?: string }) {
  const v = Math.max(0, Math.min(1, value))
  return (
    <div className={clsx('h-2 overflow-hidden rounded-full bg-white/[0.07]', className)}>
      <motion.div className={clsx('h-full rounded-full bg-gradient-to-r', color)} initial={{ width: 0 }} animate={{ width: `${v * 100}%` }} transition={{ type: 'spring', stiffness: 70, damping: 18 }} />
    </div>
  )
}

export function Sheet({ open, onClose, title, children, footer }: { open: boolean; onClose: () => void; title?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [open])
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 flex items-end justify-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
          <motion.div
            className="relative flex max-h-[92dvh] w-full max-w-lg flex-col rounded-t-[2rem] border border-white/10 bg-ink-850 shadow-2xl"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 38 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, i) => {
              if (i.offset.y > 120 || i.velocity.y > 600) onClose()
            }}
          >
            <div className="mx-auto mt-2.5 h-1.5 w-10 shrink-0 rounded-full bg-white/15" />
            <div className="flex items-center justify-between px-5 pb-2 pt-3">
              <div className="text-lg font-bold">{title}</div>
              <button onClick={onClose} className="rounded-full bg-white/5 p-2 text-white/60 hover:text-white" aria-label="Fechar">
                <X size={18} />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-4" onPointerDownCapture={(e) => e.stopPropagation()}>
              {children}
            </div>
            {footer && <div className="pb-safe border-t border-white/5 px-5 pt-3">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function Chip({ children, active, onClick, className }: { children: ReactNode; active?: boolean; onClick?: () => void; className?: string }) {
  return (
    <button
      onClick={onClick}
      className={clsx(
        'shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold transition',
        active ? 'bg-white text-ink-900' : 'bg-white/[0.06] text-white/70 hover:bg-white/10',
        className,
      )}
    >
      {children}
    </button>
  )
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 mt-7 flex items-end justify-between px-1">
      <h2 className="text-[0.8rem] font-bold uppercase tracking-[0.12em] text-white/45">{children}</h2>
      {action}
    </div>
  )
}

export function Field({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={clsx('block', className)}>
      <span className="label mb-1.5 block">{label}</span>
      {children}
    </label>
  )
}

export function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button onClick={() => onChange(!on)} className={clsx('relative h-7 w-12 rounded-full transition', on ? 'bg-azure-500' : 'bg-white/15')}>
      <motion.span layout className={clsx('absolute top-1 h-5 w-5 rounded-full bg-white shadow', on ? 'right-1' : 'left-1')} />
    </button>
  )
}

export function Empty({ icon, title, text }: { icon?: ReactNode; title: string; text?: string }) {
  return (
    <div className="flex flex-col items-center py-10 text-center text-white/50">
      {icon}
      <div className="mt-3 font-semibold text-white/80">{title}</div>
      {text && <div className="mt-1 max-w-xs text-sm">{text}</div>}
    </div>
  )
}
