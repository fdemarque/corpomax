import type { Pose, Vec, View } from './rig'

export type PropKind = 'barbell' | 'dumbbell' | 'dumbbell1' | 'plate-hip' | 'pad-ankle' | 'platform' | 'bar-front' | 'handle'

export type SceneEl =
  | { t: 'rect'; x: number; y: number; w: number; h: number; r?: number; tone?: 'dark' | 'mid' | 'pad' }
  | { t: 'line'; pts: Vec[]; w?: number; tone?: 'dark' | 'mid' | 'cable' | 'pad' }
  | { t: 'circle'; c: Vec; r: number; tone?: 'dark' | 'mid' }

export interface RigAnimation {
  view: View
  frames: Pose[]
  mode?: 'pingpong' | 'loop'
  /** duração de um ciclo completo em ms */
  duration?: number
  props?: PropKind[]
  /** ancoragem de cabos: do(s) punho(s) até este ponto */
  cable?: Vec
  scene?: SceneEl[]
  /** índice do quadro de pico de contração (para o brilho dos músculos) */
  peak?: number
}

const FLOOR = 180
const ANK = 173
const stand = (o: Partial<Pose> = {}): Pose => ({
  hip: [100, 107],
  torso: 180,
  arm: { a: 3, b: 3 },
  leg: { to: [101, ANK] },
  legF: { to: [99, ANK] },
  foot: 90,
  ...o,
})
const standFront = (o: Partial<Pose> = {}): Pose => ({
  hip: [100, 107],
  torso: 180,
  arm: { a: 10, b: 6 },
  leg: { a: 3, b: 0 },
  ...o,
})
const seatedFront = (o: Partial<Pose> = {}): Pose => ({
  hip: [100, 128],
  torso: 180,
  arm: { a: 15, b: 10 },
  leg: { a: 10, b: 0 },
  thighScale: 0.4,
  ...o,
})

const bench = (x: number, w: number, y: number): SceneEl[] => [
  { t: 'rect', x, y, w, h: 7, r: 3, tone: 'pad' },
  { t: 'rect', x: x + 8, y: y + 7, w: 5, h: FLOOR - y - 7, tone: 'dark' },
  { t: 'rect', x: x + w - 13, y: y + 7, w: 5, h: FLOOR - y - 7, tone: 'dark' },
]
const mat: SceneEl[] = [{ t: 'rect', x: 22, y: FLOOR - 4, w: 156, h: 4, r: 2, tone: 'pad' }]
const towerR: SceneEl[] = [
  { t: 'rect', x: 160, y: 14, w: 7, h: FLOOR - 14, tone: 'dark' },
  { t: 'circle', c: [158, 22], r: 4, tone: 'mid' },
]
const sideRun = (lean: number, amp: number, arm: number, hipY = 105): Pose[] => {
  const legS = { a: -4, b: -4 }
  const f1: Pose = {
    hip: [100, hipY + 1.5], torso: 180 - lean,
    arm: { a: -arm, b: -arm + 85 }, armF: { a: arm, b: arm + 95 },
    leg: { a: amp, b: amp * 0.15 - 8 }, legF: { a: -amp * 0.7, b: -amp * 2.3 },
  }
  const f2: Pose = {
    hip: [100, hipY - 1.5], torso: 180 - lean,
    arm: { a: 0, b: 80 }, armF: { a: 0, b: 85 },
    leg: legS, legF: { a: amp * 0.5, b: -amp * 2.4 },
  }
  const swap = (p: Pose): Pose => ({ ...p, arm: p.armF!, armF: p.arm, leg: p.legF!, legF: p.leg })
  return [f1, f2, swap(f1), swap(f2)]
}
const circleFrames = (n: number, make: (ang: number) => Pose): Pose[] =>
  Array.from({ length: n }, (_, i) => make((i / n) * Math.PI * 2))

export const ANIMATIONS: Record<string, RigAnimation> = {
  idle: {
    view: 'front',
    duration: 4200,
    frames: [standFront({ arm: { a: 9, b: 5 } }), standFront({ hip: [100, 106.3], arm: { a: 12, b: 8 } })],
  },

  // ---------------- PEITO ----------------
  'supino-reto': {
    view: 'side',
    props: ['barbell'],
    scene: bench(40, 112, 134),
    frames: [
      { hip: [128, 124], torso: -90, arm: { to: [84, 76] }, leg: { to: [166, ANK] }, foot: 90 },
      { hip: [128, 124], torso: -90, arm: { to: [90, 110] }, leg: { to: [166, ANK] }, foot: 90 },
    ],
  },
  'supino-inclinado': {
    view: 'side',
    props: ['dumbbell'],
    scene: [
      { t: 'line', pts: [[132, 136], [78, 92]], w: 9, tone: 'pad' },
      { t: 'rect', x: 112, y: 134, w: 36, h: 7, r: 3, tone: 'pad' },
      { t: 'rect', x: 124, y: 141, w: 6, h: 39, tone: 'dark' },
    ],
    frames: [
      { hip: [126, 128], torso: -128, arm: { to: [92, 50] }, leg: { to: [162, ANK] }, foot: 90 },
      { hip: [126, 128], torso: -128, arm: { to: [100, 90] }, leg: { to: [162, ANK] }, foot: 90 },
    ],
  },
  crucifixo: {
    view: 'front',
    cable: [178, 34],
    scene: [
      { t: 'rect', x: 8, y: 20, w: 7, h: 160, tone: 'dark' },
      { t: 'rect', x: 185, y: 20, w: 7, h: 160, tone: 'dark' },
      { t: 'circle', c: [182, 34], r: 4, tone: 'mid' },
      { t: 'circle', c: [18, 34], r: 4, tone: 'mid' },
    ],
    props: ['handle'],
    frames: [standFront({ arm: { a: 98, b: 104 } }), standFront({ arm: { a: -8, b: -42 } })],
  },
  flexao: {
    view: 'side',
    scene: mat,
    frames: [
      { hip: [112.7, 141.1], torso: -111.8, arm: { to: [72, 172], bend: 1 }, leg: { to: [172, 165] }, foot: 5 },
      { hip: [107.9, 160.9], torso: -93.6, arm: { to: [72, 172], bend: 1 }, leg: { to: [172, 165] }, foot: 5 },
    ],
  },

  // ---------------- COSTAS ----------------
  'puxada-frontal': {
    view: 'front',
    props: ['bar-front'],
    cable: [100, 12],
    scene: [
      { t: 'rect', x: 76, y: 132, w: 48, h: 7, r: 3, tone: 'pad' },
      { t: 'rect', x: 96, y: 139, w: 8, h: 41, tone: 'dark' },
      { t: 'circle', c: [100, 12], r: 5, tone: 'mid' },
    ],
    frames: [seatedFront({ arm: { a: 158, b: 168 } }), seatedFront({ arm: { a: 38, b: 168 } })],
  },
  'remada-curvada': {
    view: 'side',
    props: ['barbell'],
    frames: [
      stand({ hip: [90, 112], torso: 125, arm: { to: [128, 132] } }),
      stand({ hip: [90, 112], torso: 125, arm: { to: [112, 116] } }),
    ],
  },
  'remada-baixa': {
    view: 'side',
    cable: [150, 140],
    props: ['handle'],
    scene: [
      { t: 'rect', x: 40, y: 157, w: 62, h: 6, r: 3, tone: 'pad' },
      { t: 'rect', x: 66, y: 163, w: 6, h: 17, tone: 'dark' },
      { t: 'rect', x: 136, y: 140, w: 6, h: 40, r: 2, tone: 'mid' },
      { t: 'rect', x: 150, y: 120, w: 7, h: 60, tone: 'dark' },
      { t: 'circle', c: [150, 140], r: 4, tone: 'mid' },
    ],
    frames: [
      { hip: [72, 150], torso: 160, arm: { to: [126, 132] }, leg: { to: [130, 160] }, foot: 175 },
      { hip: [72, 150], torso: 184, arm: { to: [90, 132] }, leg: { to: [130, 160] }, foot: 175 },
    ],
  },
  'barra-fixa': {
    view: 'front',
    scene: [
      { t: 'line', pts: [[36, 30], [164, 30]], w: 4, tone: 'mid' },
      { t: 'rect', x: 30, y: 26, w: 6, h: 154, tone: 'dark' },
      { t: 'rect', x: 164, y: 26, w: 6, h: 154, tone: 'dark' },
    ],
    frames: [
      { hip: [100, 124], torso: 180, arm: { to: [127, 31] }, leg: { a: 3, b: -6 } },
      { hip: [100, 90], torso: 180, arm: { to: [127, 31] }, leg: { a: 8, b: -14 } },
    ],
  },
  'levantamento-terra': {
    view: 'side',
    props: ['barbell'],
    frames: [
      stand({ hip: [82, 128], torso: 122, arm: { to: [117, 148] } }),
      stand({ hip: [98, 107], torso: 178, arm: { to: [101, 110] } }),
    ],
  },
  pullover: {
    view: 'side',
    props: ['dumbbell1'],
    scene: bench(40, 112, 134),
    frames: [
      { hip: [128, 124], torso: -90, arm: { a: 192, b: 196 }, leg: { to: [166, ANK] }, foot: 90 },
      { hip: [128, 124], torso: -90, arm: { a: 92, b: 96 }, leg: { to: [166, ANK] }, foot: 90 },
    ],
  },

  // ---------------- OMBROS ----------------
  desenvolvimento: {
    view: 'front',
    props: ['dumbbell'],
    scene: [
      { t: 'rect', x: 84, y: 72, w: 32, h: 60, r: 4, tone: 'pad' },
      { t: 'rect', x: 76, y: 132, w: 48, h: 7, r: 3, tone: 'pad' },
      { t: 'rect', x: 96, y: 139, w: 8, h: 41, tone: 'dark' },
    ],
    frames: [seatedFront({ arm: { a: 84, b: 176 } }), seatedFront({ arm: { a: 158, b: 172 } })],
  },
  'elevacao-lateral': {
    view: 'front',
    props: ['dumbbell'],
    frames: [standFront({ arm: { a: 10, b: 6 } }), standFront({ arm: { a: 86, b: 92 } })],
  },
  'elevacao-frontal': {
    view: 'side',
    props: ['dumbbell'],
    frames: [stand({ arm: { a: 4, b: 4 } }), stand({ arm: { a: 92, b: 96 } })],
  },
  encolhimento: {
    view: 'front',
    props: ['dumbbell'],
    frames: [standFront({ arm: { a: 6, b: 3 } }), standFront({ shrug: 7, arm: { a: 6, b: 3 } })],
  },

  // ---------------- BRAÇOS ----------------
  'rosca-direta': {
    view: 'side',
    props: ['barbell'],
    frames: [stand({ arm: { a: 2, b: 8 } }), stand({ arm: { a: 12, b: 158 } })],
  },
  'rosca-martelo': {
    view: 'side',
    props: ['dumbbell'],
    frames: [stand({ arm: { a: 2, b: 6 } }), stand({ arm: { a: 10, b: 150 } })],
  },
  'triceps-pulley': {
    view: 'side',
    cable: [158, 22],
    props: ['handle'],
    scene: towerR,
    frames: [stand({ torso: 172, arm: { a: -6, b: 138 } }), stand({ torso: 172, arm: { a: -6, b: 4 } })],
  },
  'triceps-testa': {
    view: 'side',
    props: ['barbell'],
    scene: bench(40, 112, 134),
    frames: [
      { hip: [128, 124], torso: -90, arm: { a: 104, b: 196 }, leg: { to: [166, ANK] }, foot: 90 },
      { hip: [128, 124], torso: -90, arm: { a: 104, b: 102 }, leg: { to: [166, ANK] }, foot: 90 },
    ],
  },
  'triceps-frances': {
    view: 'side',
    props: ['dumbbell1'],
    frames: [stand({ arm: { a: 170, b: 335 } }), stand({ arm: { a: 170, b: 178 } })],
  },

  // ---------------- PERNAS ----------------
  agachamento: {
    view: 'side',
    props: ['barbell'],
    frames: [
      stand({ hip: [100, 107], torso: 178, arm: { a: -52, b: 148 } }),
      stand({ hip: [80, 138], torso: 142, arm: { a: -52, b: 148 } }),
    ],
  },
  'leg-press': {
    view: 'side',
    props: ['platform'],
    scene: [
      { t: 'line', pts: [[74, 158], [36, 116]], w: 9, tone: 'pad' },
      { t: 'rect', x: 62, y: 156, w: 30, h: 7, r: 3, tone: 'pad' },
      { t: 'line', pts: [[92, 168], [176, 84]], w: 4, tone: 'dark' },
      { t: 'rect', x: 30, y: 163, w: 120, h: 6, tone: 'dark' },
    ],
    frames: [
      { hip: [72, 150], torso: -130, arm: { a: 40, b: 60 }, leg: { to: [104, 116] }, foot: -135 },
      { hip: [72, 150], torso: -130, arm: { a: 40, b: 60 }, leg: { to: [118, 104] }, foot: -135 },
    ],
  },
  'cadeira-extensora': {
    view: 'side',
    props: ['pad-ankle'],
    scene: [
      { t: 'rect', x: 62, y: 134, w: 50, h: 7, r: 3, tone: 'pad' },
      { t: 'line', pts: [[70, 132], [62, 82]], w: 9, tone: 'pad' },
      { t: 'rect', x: 80, y: 141, w: 8, h: 39, tone: 'dark' },
    ],
    frames: [
      { hip: [86, 128], torso: 188, arm: { a: 18, b: 28 }, leg: { a: 90, b: 4 } },
      { hip: [86, 128], torso: 188, arm: { a: 18, b: 28 }, leg: { a: 90, b: 84 } },
    ],
  },
  'mesa-flexora': {
    view: 'side',
    props: ['pad-ankle'],
    scene: bench(30, 136, 136),
    frames: [
      { hip: [96, 128], torso: 90, arm: { a: 120, b: 150 }, leg: { a: -90, b: -90 }, foot: 0 },
      { hip: [96, 128], torso: 90, arm: { a: 120, b: 150 }, leg: { a: -90, b: -168 }, foot: -80 },
    ],
  },
  stiff: {
    view: 'side',
    props: ['barbell'],
    frames: [
      stand({ arm: { a: 3, b: 3 } }),
      stand({ hip: [82, 110], torso: 102, arm: { to: [126, 150] } }),
    ],
  },
  'elevacao-pelvica': {
    view: 'side',
    props: ['plate-hip'],
    scene: bench(18, 46, 130),
    frames: [
      { hip: [96, 150], torso: -122, arm: { a: 10, b: 10 }, leg: { to: [142, ANK] }, foot: 90 },
      { hip: [106, 124], torso: -90, arm: { a: 0, b: 0 }, leg: { to: [142, ANK] }, foot: 90 },
    ],
  },
  afundo: {
    view: 'side',
    props: ['dumbbell'],
    frames: [
      { hip: [100, 108], torso: 180, arm: { a: 3, b: 3 }, leg: { to: [126, ANK] }, legF: { to: [70, 168] }, foot: 90, footF: 40 },
      { hip: [98, 136], torso: 180, arm: { a: 3, b: 3 }, leg: { to: [126, ANK] }, legF: { to: [70, 168] }, foot: 90, footF: 40 },
    ],
  },
  panturrilha: {
    view: 'side',
    props: ['dumbbell'],
    frames: [stand({ leg: { to: [101, ANK] }, legF: { to: [99, ANK] } }), stand({ hip: [100, 97], leg: { to: [101, 163] }, legF: { to: [99, 163] }, foot: 45 })],
  },
  'cadeira-abdutora': {
    view: 'front',
    scene: [
      { t: 'rect', x: 84, y: 72, w: 32, h: 60, r: 4, tone: 'pad' },
      { t: 'rect', x: 72, y: 132, w: 56, h: 7, r: 3, tone: 'pad' },
      { t: 'rect', x: 96, y: 139, w: 8, h: 41, tone: 'dark' },
    ],
    frames: [seatedFront({ leg: { a: 6, b: -2 } }), seatedFront({ leg: { a: 62, b: 14 } })],
  },
  'cadeira-adutora': {
    view: 'front',
    peak: 0,
    scene: [
      { t: 'rect', x: 84, y: 72, w: 32, h: 60, r: 4, tone: 'pad' },
      { t: 'rect', x: 72, y: 132, w: 56, h: 7, r: 3, tone: 'pad' },
      { t: 'rect', x: 96, y: 139, w: 8, h: 41, tone: 'dark' },
    ],
    frames: [seatedFront({ leg: { a: 6, b: -2 } }), seatedFront({ leg: { a: 62, b: 14 } })],
  },

  // ---------------- CORE ----------------
  abdominal: {
    view: 'side',
    scene: mat,
    frames: [
      { hip: [112, 165], torso: -92, arm: { a: 150, b: 215 }, leg: { to: [152, 172] }, foot: 90 },
      { hip: [112, 165], torso: -126, arm: { a: 150, b: 215 }, leg: { to: [152, 172] }, foot: 90 },
    ],
  },
  'abdominal-infra': {
    view: 'side',
    scene: mat,
    frames: [
      { hip: [100, 168], torso: -90, arm: { a: 0, b: 0 }, leg: { a: 86, b: 88 }, foot: 175 },
      { hip: [100, 168], torso: -90, arm: { a: 0, b: 0 }, leg: { a: 172, b: 172 }, foot: 260 },
    ],
  },
  prancha: {
    view: 'side',
    scene: mat,
    duration: 3000,
    frames: [
      { hip: [117.7, 155.4], torso: -96.7, arm: { to: [52, 173], bend: 1 }, leg: { to: [182, 164] }, foot: 5 },
      { hip: [117.7, 153.4], torso: -98, arm: { to: [52, 173], bend: 1 }, leg: { to: [182, 164] }, foot: 5 },
    ],
  },

  // ---------------- CARDIO ----------------
  esteira: {
    view: 'side',
    mode: 'loop',
    duration: 900,
    scene: [
      { t: 'rect', x: 34, y: 172, w: 136, h: 8, r: 4, tone: 'dark' },
      { t: 'line', pts: [[166, 174], [154, 104], [138, 100]], w: 4, tone: 'mid' },
    ],
    frames: sideRun(10, 38, 38),
  },
  caminhada: {
    view: 'side',
    mode: 'loop',
    duration: 1400,
    scene: [
      { t: 'rect', x: 34, y: 176, w: 136, h: 6, r: 3, tone: 'dark' },
      { t: 'line', pts: [[166, 176], [154, 104], [138, 100]], w: 4, tone: 'mid' },
    ],
    frames: sideRun(2, 24, 18, 106),
  },
  bicicleta: {
    view: 'side',
    mode: 'loop',
    duration: 1300,
    scene: [
      { t: 'line', pts: [[86, 122], [108, 160]], w: 5, tone: 'dark' },
      { t: 'line', pts: [[108, 160], [134, 98]], w: 5, tone: 'dark' },
      { t: 'line', pts: [[128, 98], [140, 96]], w: 4, tone: 'mid' },
      { t: 'rect', x: 76, y: 116, w: 22, h: 6, r: 3, tone: 'pad' },
      { t: 'circle', c: [110, 160], r: 14, tone: 'mid' },
      { t: 'rect', x: 60, y: 174, w: 100, h: 6, r: 3, tone: 'dark' },
    ],
    frames: circleFrames(12, (t) => ({
      hip: [86, 112],
      torso: 150,
      arm: { to: [134, 96] },
      leg: { to: [110 + Math.cos(t) * 13, 158 + Math.sin(t) * 13] },
      legF: { to: [110 - Math.cos(t) * 13 - 2, 158 - Math.sin(t) * 13 - 1] },
      foot: 100,
    })),
  },
  eliptico: {
    view: 'side',
    mode: 'loop',
    duration: 1600,
    scene: [
      { t: 'rect', x: 50, y: 174, w: 110, h: 6, r: 3, tone: 'dark' },
      { t: 'line', pts: [[150, 174], [146, 96]], w: 5, tone: 'dark' },
    ],
    frames: circleFrames(12, (t) => ({
      hip: [100, 102 + Math.sin(t * 2) * 1],
      torso: 176,
      arm: { to: [122 + Math.cos(t) * 10, 96 + Math.sin(t) * 3] },
      armF: { to: [120 - Math.cos(t) * 10, 95 - Math.sin(t) * 3] },
      leg: { to: [104 + Math.cos(t) * 18, 162 + Math.sin(t) * 5] },
      legF: { to: [102 - Math.cos(t) * 18, 161 - Math.sin(t) * 5] },
      foot: 92,
    })),
  },
}

export const ANIMATION_IDS = Object.keys(ANIMATIONS).filter((k) => k !== 'idle')
