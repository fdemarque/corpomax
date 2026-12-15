import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { Muscle, Sex } from '../../lib/types'
import { ANIMATIONS, type RigAnimation, type SceneEl } from './animations'
import { DIMS, L, add, easeInOut, interpolate, solve, type LimbPts, type Skeleton, type Vec } from './rig'

const COL = {
  near: '#3b82f6',
  nearHi: '#9cc5ff',
  far: '#1f4fc4',
  torso: '#2f74ee',
  hair: '#173a8f',
  equipDark: '#2a3348',
  equipMid: '#7c8aa5',
  pad: '#3a4560',
  cable: '#9aa6bd',
  plate: '#c9d2e3',
  hot: '#ff5a1f',
  hotGlow: '#ffb347',
  warm: '#ffb020',
}

interface Props {
  animation: string | RigAnimation
  sex?: Sex
  primary?: Muscle[]
  secondary?: Muscle[]
  playing?: boolean
  className?: string
  showScene?: boolean
  speed?: number
  /** força um instante fixo (0..1) da animação */
  at?: number
}

const smooth = (pts: Vec[], closed = true) => {
  const n = pts.length
  if (n < 3) return ''
  const p = (i: number) => pts[(i + n) % n]
  let d = `M${p(0)[0].toFixed(2)},${p(0)[1].toFixed(2)}`
  const last = closed ? n : n - 1
  for (let i = 0; i < last; i++) {
    const p0 = closed || i > 0 ? p(i - 1) : p(i)
    const p1 = p(i)
    const p2 = p(i + 1)
    const p3 = closed || i < n - 2 ? p(i + 2) : p2
    const c1: Vec = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2: Vec = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += ` C${c1[0].toFixed(2)},${c1[1].toFixed(2)} ${c2[0].toFixed(2)},${c2[1].toFixed(2)} ${p2[0].toFixed(2)},${p2[1].toFixed(2)}`
  }
  return d + (closed ? 'Z' : '')
}

const lerpV = (a: Vec, b: Vec, t: number): Vec => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
const norm = (a: Vec, b: Vec): Vec => {
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const l = Math.hypot(dx, dy) || 1
  return [dy / l, -dx / l]
}

type Shape = { kind: 'seg'; p: Vec; q: Vec; w: number } | { kind: 'dot'; c: Vec; r: number } | { kind: 'ell'; c: Vec; rx: number; ry: number; rot: number }

function torsoPath(sk: Skeleton, sex: Sex): string {
  const { hip, axis, front } = sk
  if (sk.view === 'side') {
    const prof: [number, number, number][] =
      sex === 'male'
        ? [[-0.1, 7, 9], [0.05, 9, 10.5], [0.4, 8.5, 8], [0.7, 11.5, 9.5], [0.9, 10.5, 9], [1.04, 5.5, 6.5]]
        : [[-0.1, 7, 11], [0.05, 9, 12.5], [0.4, 7, 7], [0.68, 11.5, 8.5], [0.86, 9, 8], [1.04, 5, 6]]
    const fr = prof.map(([f, wf]) => add(add(hip, axis, L.torso * f), front, wf))
    const bk = prof.map(([f, , wb]) => add(add(hip, axis, L.torso * f), front, -wb)).reverse()
    return smooth([...fr, ...bk])
  }
  const side: Vec = [axis[1] * -1, axis[0]] // perpendicular (screen right when upright)
  const prof: [number, number][] =
    sex === 'male'
      ? [[-0.14, 7], [0, 16.5], [0.4, 14.5], [0.74, 19], [0.95, 22.5], [1.05, 8]]
      : [[-0.14, 7], [0, 19], [0.42, 13], [0.72, 16.5], [0.95, 18.5], [1.05, 7.5]]
  const r = prof.map(([f, w]) => add(add(hip, axis, L.torso * f), side, -w))
  const l = prof.map(([f, w]) => add(add(hip, axis, L.torso * f), side, w)).reverse()
  return smooth([...r, ...l])
}

function muscleShapes(sk: Skeleton, m: Muscle, sex: Sex): Shape[] {
  const { hip, axis, front, view } = sk
  const T = (f: number, off = 0, offAxis: Vec = front): Vec => add(add(hip, axis, L.torso * f), offAxis, off)
  const seg = (l: LimbPts, which: 1 | 2, f0: number, f1: number, off: number, w: number, side = 1): Shape => {
    const a = which === 1 ? l.root : l.mid
    const b = which === 1 ? l.mid : l.end
    const n = norm(a, b)
    return { kind: 'seg', p: add(lerpV(a, b, f0), n, off * side), q: add(lerpV(a, b, f1), n, off * side), w }
  }
  const limbs = (kind: 'arm' | 'leg') => (kind === 'arm' ? [sk.armN, sk.armF] : [sk.legN, sk.legF])
  const each = (kind: 'arm' | 'leg', fn: (l: LimbPts, side: number) => Shape) =>
    limbs(kind).map((l, i) => fn(l, view === 'front' ? (i === 0 ? -1 : 1) : 1))

  if (view === 'side') {
    switch (m) {
      case 'peitoral':
        return [{ kind: 'seg', p: T(0.62, 6.5), q: T(0.88, 6.5), w: sex === 'male' ? 9 : 7 }]
      case 'abdomen':
        return [{ kind: 'seg', p: T(0.1, 6), q: T(0.55, 6), w: 7 }]
      case 'obliquos':
        return [{ kind: 'seg', p: T(0.15, 2), q: T(0.5, 2), w: 7 }]
      case 'dorsais':
        return [{ kind: 'seg', p: T(0.42, -5.5), q: T(0.85, -5.5), w: 10 }]
      case 'trapezio':
        return [{ kind: 'seg', p: T(0.86, -4), q: T(1.06, -3), w: 7 }]
      case 'lombar':
        return [{ kind: 'seg', p: T(0.06, -6), q: T(0.36, -6), w: 7 }]
      case 'cardio':
        return [{ kind: 'dot', c: T(0.72, 4), r: 5 }]
      case 'deltoides':
        return [sk.armN, sk.armF].map((a) => ({ kind: 'dot' as const, c: lerpV(a.root, a.mid, 0.12), r: 6.5 }))
      case 'biceps':
        return each('arm', (l) => seg(l, 1, 0.25, 0.8, 2.2, 5.5))
      case 'triceps':
        return each('arm', (l) => seg(l, 1, 0.2, 0.8, -2.2, 5.5))
      case 'antebraco':
        return each('arm', (l) => seg(l, 2, 0.08, 0.6, 0, 5.5))
      case 'gluteos':
        return [{ kind: 'dot', c: add(add(hip, front, -7), axis, 1), r: 8 }]
      case 'quadriceps':
        return each('leg', (l) => seg(l, 1, 0.12, 0.88, 3.2, 8.5))
      case 'posteriores':
        return each('leg', (l) => seg(l, 1, 0.12, 0.85, -3.2, 8))
      case 'adutores':
        return each('leg', (l) => seg(l, 1, 0.08, 0.55, 0, 6))
      case 'abdutores':
        return [{ kind: 'dot', c: add(hip, axis, 2), r: 6.5 }]
      case 'panturrilhas':
        return each('leg', (l) => seg(l, 2, 0.08, 0.5, -3, 8))
    }
  }
  const sideV: Vec = [-axis[1], axis[0]]
  const S = (f: number, x: number): Vec => add(add(hip, axis, L.torso * f), sideV, x)
  const pair = (fn: (s: number) => Shape) => [fn(-1), fn(1)]
  switch (m) {
    case 'peitoral':
      return pair((s) => ({ kind: 'ell', c: S(0.78, 8.5 * s), rx: sex === 'male' ? 8.5 : 7, ry: 5.5, rot: 0 }))
    case 'abdomen':
      return [{ kind: 'seg', p: S(0.1, 0), q: S(0.6, 0), w: 11 }]
    case 'obliquos':
      return pair((s) => ({ kind: 'seg', p: S(0.12, 12 * s), q: S(0.5, 12.5 * s), w: 5 }))
    case 'dorsais':
      return pair((s) => ({ kind: 'seg', p: S(0.48, 15 * s), q: S(0.85, 18 * s), w: 6 }))
    case 'trapezio':
      return pair((s) => ({ kind: 'seg', p: S(1.06, 3 * s), q: S(0.98, 14 * s), w: 5.5 }))
    case 'lombar':
      return pair((s) => ({ kind: 'seg', p: S(0.08, 8 * s), q: S(0.3, 8 * s), w: 4 }))
    case 'cardio':
      return [{ kind: 'dot', c: S(0.76, 7), r: 5 }]
    case 'deltoides':
      return [sk.armN, sk.armF].map((a) => ({ kind: 'dot' as const, c: lerpV(a.root, a.mid, 0.1), r: 6.5 }))
    case 'biceps':
      return each('arm', (l) => seg(l, 1, 0.25, 0.82, 0, 5.5))
    case 'triceps':
      return each('arm', (l, s) => seg(l, 1, 0.2, 0.8, 2.6, 4, s))
    case 'antebraco':
      return each('arm', (l) => seg(l, 2, 0.08, 0.6, 0, 5))
    case 'gluteos':
      return pair((s) => ({ kind: 'dot', c: S(-0.04, 13 * s), r: 6 }))
    case 'quadriceps':
      return each('leg', (l) => seg(l, 1, 0.1, 0.88, 0, 9.5))
    case 'posteriores':
      return each('leg', (l, s) => seg(l, 1, 0.15, 0.85, 4, 4, s))
    case 'adutores':
      return each('leg', (l, s) => seg(l, 1, 0.04, 0.6, -4, 5.5, s))
    case 'abdutores':
      return each('leg', (l, s) => seg(l, 1, -0.05, 0.4, 5.5, 5.5, s))
    case 'panturrilhas':
      return each('leg', (l) => seg(l, 2, 0.08, 0.5, 0, 7.5))
  }
  return []
}

const SHAPE = (s: Shape, color: string, opacity: number, extra = 0, key?: string | number) => {
  if (s.kind === 'seg')
    return <line key={key} x1={s.p[0]} y1={s.p[1]} x2={s.q[0]} y2={s.q[1]} stroke={color} strokeWidth={s.w + extra} strokeLinecap="round" opacity={opacity} />
  if (s.kind === 'dot') return <circle key={key} cx={s.c[0]} cy={s.c[1]} r={s.r + extra / 2} fill={color} opacity={opacity} />
  return <ellipse key={key} cx={s.c[0]} cy={s.c[1]} rx={s.rx + extra / 2} ry={s.ry + extra / 2} fill={color} opacity={opacity} transform={`rotate(${s.rot} ${s.c[0]} ${s.c[1]})`} />
}

function Scene({ els }: { els: SceneEl[] }) {
  const tone = (t?: string) => (t === 'mid' ? COL.equipMid : t === 'pad' ? COL.pad : t === 'cable' ? COL.cable : COL.equipDark)
  return (
    <g>
      {els.map((e, i) => {
        if (e.t === 'rect') return <rect key={i} x={e.x} y={e.y} width={e.w} height={e.h} rx={e.r ?? 1} fill={tone(e.tone)} />
        if (e.t === 'circle') return <circle key={i} cx={e.c[0]} cy={e.c[1]} r={e.r} fill="none" stroke={tone(e.tone)} strokeWidth={3} />
        return <polyline key={i} points={e.pts.map((p) => p.join(',')).join(' ')} fill="none" stroke={tone(e.tone)} strokeWidth={e.w ?? 3} strokeLinecap="round" strokeLinejoin="round" />
      })}
    </g>
  )
}

export function RigFigure({ animation, sex = 'male', primary = [], secondary = [], playing = true, className, showScene = true, speed = 1, at }: Props) {
  const anim = typeof animation === 'string' ? ANIMATIONS[animation] ?? ANIMATIONS.idle : animation
  const uid = useId().replace(/:/g, '')
  const [now, setNow] = useState(0)
  const start = useRef<number | null>(null)
  const ref = useRef<SVGSVGElement>(null)
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting))
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (!playing || !visible) return
    let raf = 0
    const tick = (ts: number) => {
      if (start.current === null) start.current = ts - now
      setNow(ts - start.current)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      start.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, visible])

  const dims = DIMS[sex]
  const dur = (anim.duration ?? 2600) / speed
  const { sk, k } = useMemo(() => {
    const frames = anim.frames
    if (frames.length === 1) return { sk: solve(frames[0], anim.view, dims), k: 1 }
    const phase = at !== undefined ? at : playing ? (now % dur) / dur : 0.5
    if (anim.mode === 'loop') {
      const n = frames.length
      const pos = phase * n
      const i = Math.floor(pos) % n
      const f = pos - Math.floor(pos)
      const pose = interpolate(frames[i], frames[(i + 1) % n], f, anim.view, dims)
      return { sk: solve(pose, anim.view, dims), k: 0.6 + 0.4 * Math.sin(phase * Math.PI * 4) }
    }
    let u = phase < 0.5 ? phase * 2 : 2 - phase * 2
    u = Math.min(1, Math.max(0, (u - 0.07) / 0.86))
    const e = at !== undefined ? at : playing ? easeInOut(u) : 1
    const pose = interpolate(frames[0], frames[1], e, anim.view, dims)
    const peakFirst = anim.peak === 0
    return { sk: solve(pose, anim.view, dims), k: peakFirst ? 1 - e : e }
  }, [anim, now, dur, dims, playing, at])

  const W = sex === 'male' ? { ua: 10.5, fa: 8.5, th: 15, sh: 11, ft: 6 } : { ua: 9, fa: 7.5, th: 15, sh: 10.5, ft: 5.5 }
  const front = sk.view === 'front'

  const limb = (l: LimbPts, w1: number, w2: number, color: string, hi = true) => (
    <g>
      <line x1={l.root[0]} y1={l.root[1]} x2={l.mid[0]} y2={l.mid[1]} stroke={color} strokeWidth={w1} strokeLinecap="round" />
      <line x1={l.mid[0]} y1={l.mid[1]} x2={l.end[0]} y2={l.end[1]} stroke={color} strokeWidth={w2} strokeLinecap="round" />
      {hi && (
        <>
          <line x1={l.root[0]} y1={l.root[1]} x2={l.mid[0]} y2={l.mid[1]} stroke={COL.nearHi} strokeWidth={w1 * 0.28} strokeLinecap="round" opacity={0.28} transform={`translate(${-w1 * 0.18} ${-w1 * 0.12})`} />
          <line x1={l.mid[0]} y1={l.mid[1]} x2={l.end[0]} y2={l.end[1]} stroke={COL.nearHi} strokeWidth={w2 * 0.28} strokeLinecap="round" opacity={0.25} transform={`translate(${-w2 * 0.18} ${-w2 * 0.12})`} />
        </>
      )}
    </g>
  )
  const foot = (ankle: Vec, toe: Vec, color: string) => (
    <line x1={ankle[0]} y1={ankle[1]} x2={toe[0]} y2={toe[1]} stroke={color} strokeWidth={W.ft} strokeLinecap="round" />
  )

  // músculos agrupados por camada
  const ARM: Muscle[] = ['deltoides', 'biceps', 'triceps', 'antebraco']
  const LEG: Muscle[] = ['quadriceps', 'posteriores', 'adutores', 'panturrilhas']
  const groupOf = (m: Muscle) => (ARM.includes(m) ? 'arm' : LEG.includes(m) ? 'leg' : 'torso')
  const muscles = (group: 'arm' | 'leg' | 'torso', which: 'near' | 'far' | 'both' = 'both') => {
    const out: React.ReactNode[] = []
    const draw = (list: Muscle[], isPrimary: boolean) => {
      for (const m of list) {
        if (groupOf(m) !== group) continue
        let shapes = muscleShapes(sk, m, sex)
        if (group !== 'torso' && which !== 'both') shapes = which === 'near' ? shapes.slice(0, 1) : shapes.slice(1, 2)
        const dim = which === 'far' ? 0.7 : 1
        shapes.forEach((s, i) => {
          const key = `${m}-${which}-${i}`
          if (isPrimary) {
            out.push(<g key={key} filter={`url(#glow-${uid})`}>{SHAPE(s, COL.hotGlow, (0.25 + 0.55 * k) * dim, 3)}</g>)
            out.push(SHAPE(s, COL.hot, (0.6 + 0.4 * k) * dim, 0, key + 'c'))
          } else {
            out.push(SHAPE(s, COL.warm, (0.35 + 0.3 * k) * dim, 0, key))
          }
        })
      }
    }
    draw(secondary, false)
    draw(primary, true)
    return out
  }

  const props = anim.props ?? []
  const handN = sk.armN.end
  const handF = sk.armF.end
  const plate = (c: Vec, r: number, key: string) => (
    <g key={key}>
      <circle cx={c[0]} cy={c[1]} r={r} fill={COL.plate} stroke="#5d6b86" strokeWidth={1.5} />
      <circle cx={c[0]} cy={c[1]} r={r * 0.62} fill="none" stroke="#97a3ba" strokeWidth={1} />
      <circle cx={c[0]} cy={c[1]} r={Math.max(1.6, r * 0.2)} fill="#5d6b86" />
    </g>
  )
  const propsBack: React.ReactNode[] = []
  const propsFront: React.ReactNode[] = []
  for (const p of props) {
    if (p === 'barbell') {
      if (front) {
        const y = (handN[1] + handF[1]) / 2
        propsFront.push(
          <g key="bb">
            <line x1={handN[0] - 26} y1={y} x2={handF[0] + 26} y2={y} stroke="#a9b4c8" strokeWidth={3} strokeLinecap="round" />
            <rect x={handN[0] - 30} y={y - 12} width={6} height={24} rx={2} fill={COL.plate} />
            <rect x={handF[0] + 24} y={y - 12} width={6} height={24} rx={2} fill={COL.plate} />
          </g>,
        )
      } else propsFront.push(plate(handN, 12, 'bb'))
    }
    if (p === 'dumbbell') {
      if (front) {
        ;[handN, handF].forEach((h, i) =>
          propsFront.push(
            <g key={'db' + i}>
              <line x1={h[0] - 8} y1={h[1]} x2={h[0] + 8} y2={h[1]} stroke="#a9b4c8" strokeWidth={2.5} />
              <rect x={h[0] - 11} y={h[1] - 6} width={4} height={12} rx={1.5} fill={COL.plate} />
              <rect x={h[0] + 7} y={h[1] - 6} width={4} height={12} rx={1.5} fill={COL.plate} />
            </g>,
          ),
        )
      } else {
        propsBack.push(plate(handF, 5.5, 'dbf'))
        propsFront.push(plate(handN, 5.5, 'dbn'))
      }
    }
    if (p === 'dumbbell1') propsFront.push(plate(handN, 7, 'db1'))
    if (p === 'handle') {
      ;[handN, handF].forEach((h, i) => propsFront.push(<circle key={'h' + i} cx={h[0]} cy={h[1]} r={3} fill={COL.equipDark} stroke={COL.equipMid} strokeWidth={1.2} />))
    }
    if (p === 'bar-front') {
      const y = (handN[1] + handF[1]) / 2
      propsFront.push(<line key="barf" x1={handN[0] - 12} y1={y} x2={handF[0] + 12} y2={y} stroke="#a9b4c8" strokeWidth={3.5} strokeLinecap="round" />)
    }
    if (p === 'plate-hip') propsFront.push(plate(add(sk.hip, sk.front, 10), 13, 'ph'))
    if (p === 'pad-ankle') {
      const n = norm(sk.legN.mid, sk.legN.end)
      const c = add(lerpV(sk.legN.mid, sk.legN.end, 0.88), n, 6.5)
      propsFront.push(<circle key="pad" cx={c[0]} cy={c[1]} r={5.5} fill={COL.pad} stroke={COL.equipMid} strokeWidth={1.2} />)
    }
    if (p === 'platform') {
      const mid = lerpV(sk.legN.end, sk.footN, 0.5)
      const d: Vec = [0.707, -0.707]
      const c = add(mid, d, 5)
      const t: Vec = [-0.707, -0.707]
      const a = add(c, t, -20)
      const b = add(c, t, 20)
      propsBack.push(<line key="plat" x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={COL.equipMid} strokeWidth={6} strokeLinecap="round" />)
    }
  }
  const cables: React.ReactNode[] = []
  if (anim.cable) {
    const A = anim.cable
    if (props.includes('bar-front')) {
      const m = lerpV(handN, handF, 0.5)
      cables.push(<line key="c0" x1={m[0]} y1={m[1]} x2={A[0]} y2={A[1]} stroke={COL.cable} strokeWidth={1.4} />)
    } else if (front) {
      cables.push(<line key="c1" x1={handF[0]} y1={handF[1]} x2={A[0]} y2={A[1]} stroke={COL.cable} strokeWidth={1.4} />)
      cables.push(<line key="c2" x1={handN[0]} y1={handN[1]} x2={200 - A[0]} y2={A[1]} stroke={COL.cable} strokeWidth={1.4} />)
    } else {
      cables.push(<line key="c3" x1={handN[0]} y1={handN[1]} x2={A[0]} y2={A[1]} stroke={COL.cable} strokeWidth={1.4} />)
    }
  }

  const headEl = (
    <g>
      <line x1={sk.shoulder[0]} y1={sk.shoulder[1]} x2={sk.neck[0]} y2={sk.neck[1]} stroke={COL.torso} strokeWidth={8} strokeLinecap="round" />
      {sex === 'female' && !front && (
        <ellipse cx={add(sk.head, sk.front, -10)[0]} cy={add(sk.head, sk.front, -10)[1] + 4} rx={4.5} ry={9} fill={COL.hair} transform={`rotate(${-sk.torso + 180} ${add(sk.head, sk.front, -10)[0]} ${add(sk.head, sk.front, -10)[1] + 4})`} />
      )}
      {sex === 'female' && front && (
        <path d={`M${sk.head[0] - 11},${sk.head[1]} Q${sk.head[0] - 14},${sk.head[1] + 14} ${sk.head[0] - 8},${sk.head[1] + 16} L${sk.head[0] + 8},${sk.head[1] + 16} Q${sk.head[0] + 14},${sk.head[1] + 14} ${sk.head[0] + 11},${sk.head[1]} Z`} fill={COL.hair} />
      )}
      <circle cx={sk.head[0]} cy={sk.head[1]} r={L.head} fill={COL.near} />
      {/* cabelo */}
      {front ? (
        <path d={`M${sk.head[0] - L.head},${sk.head[1] - 1} A${L.head},${L.head} 0 0 1 ${sk.head[0] + L.head},${sk.head[1] - 1} Q${sk.head[0]},${sk.head[1] - (sex === 'female' ? 3 : 6)} ${sk.head[0] - L.head},${sk.head[1] - 1}Z`} fill={COL.hair} />
      ) : (
        (() => {
          const up = sk.axis
          const fr = sk.front
          const a = add(add(sk.head, fr, -L.head), up, 0)
          const b = add(add(sk.head, fr, L.head * 0.55), up, L.head * 0.8)
          const top = add(sk.head, up, L.head + 0.8)
          return <path d={`M${a[0]},${a[1]} Q${add(top, fr, -9)[0]},${add(top, fr, -9)[1]} ${top[0]},${top[1]} Q${add(top, fr, 6)[0]},${add(top, fr, 6)[1]} ${b[0]},${b[1]} Q${sk.head[0]},${sk.head[1]} ${a[0]},${a[1]}Z`} fill={COL.hair} />
        })()
      )}
      <circle cx={sk.head[0] - 3} cy={sk.head[1] - 3} r={3} fill="#fff" opacity={0.18} />
    </g>
  )

  return (
    <svg ref={ref} viewBox="0 0 200 200" className={className} role="img">
      <defs>
        <filter id={`glow-${uid}`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2.6" />
        </filter>
        <radialGradient id={`shadow-${uid}`}>
          <stop offset="0%" stopColor="#000" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#000" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx={100} cy={181} rx={62} ry={5} fill={`url(#shadow-${uid})`} />
      {showScene && anim.scene && <Scene els={anim.scene} />}
      {cables}
      {propsBack}
      {!front ? (
        <>
          {limb(sk.legF, W.th, W.sh, COL.far, false)}
          {foot(sk.legF.end, sk.footF, COL.far)}
          {muscles('leg', 'far')}
          {limb(sk.armF, W.ua, W.fa, COL.far, false)}
          {muscles('arm', 'far')}
          <path d={torsoPath(sk, sex)} fill={COL.torso} stroke={COL.torso} strokeWidth={2} strokeLinejoin="round" />
          {muscles('torso')}
          {headEl}
          {limb(sk.legN, W.th, W.sh, COL.near)}
          {foot(sk.legN.end, sk.footN, COL.near)}
          {muscles('leg', 'near')}
          {limb(sk.armN, W.ua, W.fa, COL.near)}
          {muscles('arm', 'near')}
        </>
      ) : (
        <>
          {limb(sk.legN, W.th - 1, W.sh, COL.near)}
          {limb(sk.legF, W.th - 1, W.sh, COL.near)}
          {foot(sk.legN.end, sk.footN, COL.near)}
          {foot(sk.legF.end, sk.footF, COL.near)}
          {muscles('leg')}
          <path d={torsoPath(sk, sex)} fill={COL.torso} stroke={COL.torso} strokeWidth={2} strokeLinejoin="round" />
          {muscles('torso')}
          {headEl}
          {limb(sk.armN, W.ua, W.fa, COL.near)}
          {limb(sk.armF, W.ua, W.fa, COL.near)}
          {muscles('arm')}
        </>
      )}
      {propsFront}
    </svg>
  )
}
