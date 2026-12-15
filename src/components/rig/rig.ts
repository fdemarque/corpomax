// Esqueleto 2D com cinemática direta/inversa usado nas animações dos exercícios.
// Convenção de ângulos: 0° aponta para baixo (+y), 90° para frente (+x), 180° para cima.
// Braços usam ângulos relativos ao tronco; pernas usam ângulos absolutos.

export type Vec = [number, number]

export type LimbSpec = { a: number; b: number } | { to: Vec; bend?: number }

export interface Pose {
  hip: Vec
  torso: number
  head?: number
  shrug?: number
  arm: LimbSpec
  armF?: LimbSpec
  leg: LimbSpec
  legF?: LimbSpec
  /** ângulo absoluto do pé (sobrescreve o padrão perpendicular à canela) */
  foot?: number
  footF?: number
  /** escala da coxa (perspectiva em vistas frontais sentadas) */
  thighScale?: number
}

export const L = { torso: 46, neck: 5, head: 10.5, ua: 25, fa: 23, th: 34, sh: 33, foot: 13 }

const RAD = Math.PI / 180
export const dir = (deg: number): Vec => [Math.sin(deg * RAD), Math.cos(deg * RAD)]
export const angOf = (dx: number, dy: number) => Math.atan2(dx, dy) / RAD
export const add = (a: Vec, b: Vec, s = 1): Vec => [a[0] + b[0] * s, a[1] + b[1] * s]
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const lerpV = (a: Vec, b: Vec, t: number): Vec => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]

export interface LimbPts {
  root: Vec
  mid: Vec
  end: Vec
  a: number // absolute angle seg 1
  b: number // absolute angle seg 2
}

export function ik(root: Vec, target: Vec, l1: number, l2: number, bend: number): LimbPts {
  const dx = target[0] - root[0]
  const dy = target[1] - root[1]
  const d = Math.min(Math.max(Math.hypot(dx, dy), Math.abs(l1 - l2) + 0.5), l1 + l2 - 0.01)
  const base = angOf(dx, dy)
  const cosA = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)
  const A = Math.acos(Math.min(1, Math.max(-1, cosA))) / RAD
  const a = base + bend * A
  const mid = add(root, dir(a), l1)
  const b = angOf(target[0] - mid[0], target[1] - mid[1])
  const end = add(mid, dir(b), l2)
  return { root, mid, end, a, b }
}

export function fk(root: Vec, a: number, b: number, l1: number, l2: number): LimbPts {
  const mid = add(root, dir(a), l1)
  const end = add(mid, dir(b), l2)
  return { root, mid, end, a, b }
}

function solveLimb(spec: LimbSpec, root: Vec, l1: number, l2: number, offset: number, defBend: number, tOff: Vec = [0, 0]): LimbPts {
  if ('to' in spec) return ik(root, add(spec.to, tOff), l1, l2, spec.bend ?? defBend)
  return fk(root, spec.a + offset, spec.b + offset, l1, l2)
}

export type View = 'side' | 'front'

export interface Skeleton {
  view: View
  hip: Vec
  shoulder: Vec
  neck: Vec
  head: Vec
  torso: number
  axis: Vec // unit vector hip -> shoulder
  front: Vec // unit normal pointing to the front of the body
  armN: LimbPts
  armF: LimbPts
  legN: LimbPts
  legF: LimbPts
  footN: Vec // toe point
  footF: Vec
  /** front view only: hip joint and shoulder joint half widths */
  sw: number
  hw: number
}

export interface BodyDims {
  sw: number
  hw: number
}

export const DIMS: Record<'male' | 'female', BodyDims> = {
  male: { sw: 20, hw: 9 },
  female: { sw: 17, hw: 10.5 },
}

const FAR_OFF: Vec = [-2.5, -1.5]

export function solve(p: Pose, view: View, dims: BodyDims): Skeleton {
  const axis = dir(p.torso)
  const front: Vec = [-axis[1], axis[0]]
  const shoulderC = add(p.hip, axis, L.torso + (p.shrug ?? 0))
  const neck = add(shoulderC, axis, L.neck)
  const head = add(neck, dir(p.torso + (p.head ?? 0)), L.head)
  const offset = p.torso - 180
  const th = L.th * (p.thighScale ?? 1)

  if (view === 'side') {
    const shoulder = shoulderC
    const armN = solveLimb(p.arm, shoulder, L.ua, L.fa, offset, -1)
    const armF = solveLimb(p.armF ?? p.arm, add(shoulder, FAR_OFF), L.ua, L.fa, offset, -1, p.armF ? [0, 0] : FAR_OFF)
    const legN = solveLimb(p.leg, p.hip, th, L.sh, 0, 1)
    const legF = solveLimb(p.legF ?? p.leg, add(p.hip, FAR_OFF), th, L.sh, 0, 1, p.legF ? [0, 0] : FAR_OFF)
    const footN = add(legN.end, dir(p.foot ?? legN.b + 90), L.foot)
    const footF = add(legF.end, dir(p.footF ?? p.foot ?? legF.b + 90), L.foot)
    return { view, hip: p.hip, shoulder, neck, head, torso: p.torso, axis, front, armN, armF, legN, legF, footN, footF, sw: 0, hw: 0 }
  }

  // Vista frontal: calcula o lado direito da tela (lado esquerdo da pessoa) e espelha o outro.
  const cx = p.hip[0]
  const mirror = (v: Vec): Vec => [2 * cx - v[0], v[1]]
  const mirrorLimb = (l: LimbPts): LimbPts => ({ root: mirror(l.root), mid: mirror(l.mid), end: mirror(l.end), a: -l.a, b: -l.b })
  const shR: Vec = [shoulderC[0] + dims.sw, shoulderC[1]]
  const hipR: Vec = [p.hip[0] + dims.hw, p.hip[1]]
  const armF = solveLimb(p.armF ?? p.arm, shR, L.ua, L.fa, 0, -1)
  const armNr = solveLimb(p.arm, shR, L.ua, L.fa, 0, -1)
  const legF = solveLimb(p.legF ?? p.leg, hipR, th, L.sh, 0, 1)
  const legNr = solveLimb(p.leg, hipR, th, L.sh, 0, 1)
  const footFAng = p.footF ?? p.foot ?? legF.b + 25
  const footNAng = p.foot ?? legNr.b + 25
  const footF = add(legF.end, dir(footFAng), 7)
  const footNr = add(legNr.end, dir(footNAng), 7)
  return {
    view,
    hip: p.hip,
    shoulder: shoulderC,
    neck,
    head,
    torso: p.torso,
    axis,
    front,
    armN: mirrorLimb(armNr),
    armF,
    legN: mirrorLimb(legNr),
    legF,
    footN: mirror(footNr),
    footF,
    sw: dims.sw,
    hw: dims.hw,
  }
}

// ---------- interpolação ----------

function limbAngles(spec: LimbSpec, pose: Pose, isArm: boolean, view: View, dims: BodyDims, far: boolean): { a: number; b: number } {
  if (!('to' in spec)) return spec
  const sk = solve({ ...pose, arm: isArm ? spec : pose.arm, armF: undefined, leg: isArm ? pose.leg : spec, legF: undefined }, view, dims)
  const l = isArm ? (view === 'front' ? sk.armF : sk.armN) : view === 'front' ? sk.legF : sk.legN
  void far
  const off = isArm ? pose.torso - 180 : 0
  return { a: l.a - off, b: l.b - off }
}

function lerpLimb(sa: LimbSpec | undefined, sb: LimbSpec | undefined, pa: Pose, pb: Pose, t: number, isArm: boolean, view: View, dims: BodyDims, far: boolean): LimbSpec | undefined {
  if (!sa && !sb) return undefined
  const A = sa ?? (isArm ? pa.arm : pa.leg)
  const B = sb ?? (isArm ? pb.arm : pb.leg)
  if ('to' in A && 'to' in B) return { to: lerpV(A.to, B.to, t), bend: A.bend ?? B.bend }
  const aa = limbAngles(A, pa, isArm, view, dims, far)
  const bb = limbAngles(B, pb, isArm, view, dims, far)
  return { a: lerp(aa.a, bb.a, t), b: lerp(aa.b, bb.b, t) }
}

const lerpOpt = (a: number | undefined, b: number | undefined, t: number, def?: number) =>
  a === undefined && b === undefined ? def : lerp(a ?? def ?? 0, b ?? def ?? 0, t)

export function interpolate(a: Pose, b: Pose, t: number, view: View, dims: BodyDims): Pose {
  return {
    hip: lerpV(a.hip, b.hip, t),
    torso: lerp(a.torso, b.torso, t),
    head: lerpOpt(a.head, b.head, t),
    shrug: lerpOpt(a.shrug, b.shrug, t),
    arm: lerpLimb(a.arm, b.arm, a, b, t, true, view, dims, false)!,
    armF: lerpLimb(a.armF, b.armF, a, b, t, true, view, dims, true),
    leg: lerpLimb(a.leg, b.leg, a, b, t, false, view, dims, false)!,
    legF: lerpLimb(a.legF, b.legF, a, b, t, false, view, dims, true),
    foot: lerpOpt(a.foot, b.foot, t),
    footF: lerpOpt(a.footF, b.footF, t),
    thighScale: lerpOpt(a.thighScale, b.thighScale, t),
  }
}

export const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)
