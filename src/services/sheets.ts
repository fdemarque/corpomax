// Persistência em Google Sheets: uma planilha por família/conta, com
// - aba "state": uma linha por entidade (chave | atualizado_em | json em blocos)
// - aba "diario": resumo legível por dia e pessoa (para consultar/analisar no Sheets)
import type { AppData } from '../lib/types'
import { dayMacros, waterTotal } from '../lib/util'
import { gfetch } from './google'

const SHEETS = 'https://sheets.googleapis.com/v4/spreadsheets'
const DRIVE = 'https://www.googleapis.com/drive/v3'
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3'
const CONFIG_NAME = 'corpomax-config.json'
const CHUNK = 40000

export const sheetUrl = (id: string) => `https://docs.google.com/spreadsheets/d/${id}/edit`

export function parseSpreadsheetId(input: string) {
  const m = input.match(/\/d\/([a-zA-Z0-9-_]+)/)
  return m ? m[1] : input.trim()
}

async function readConfig(): Promise<{ id?: string; spreadsheetId?: string } | null> {
  const r = await gfetch(`${DRIVE}/files?spaces=appDataFolder&q=${encodeURIComponent(`name='${CONFIG_NAME}'`)}&fields=files(id)`)
  const j = await r.json()
  const f = j.files?.[0]
  if (!f) return null
  const c = await gfetch(`${DRIVE}/files/${f.id}?alt=media`)
  return { id: f.id, ...(await c.json()) }
}

async function writeConfig(spreadsheetId: string) {
  const existing = await readConfig().catch(() => null)
  const body = JSON.stringify({ spreadsheetId })
  if (existing?.id) {
    await gfetch(`${UPLOAD}/files/${existing.id}?uploadType=media`, { method: 'PATCH', body, headers: { 'Content-Type': 'application/json' } })
    return
  }
  const boundary = 'cmx' + Date.now()
  const meta = JSON.stringify({ name: CONFIG_NAME, parents: ['appDataFolder'] })
  const multipart = `--${boundary}\r\nContent-Type: application/json\r\n\r\n${meta}\r\n--${boundary}\r\nContent-Type: application/json\r\n\r\n${body}\r\n--${boundary}--`
  await gfetch(`${UPLOAD}/files?uploadType=multipart`, { method: 'POST', body: multipart, headers: { 'Content-Type': `multipart/related; boundary=${boundary}` } })
}

async function createSpreadsheet(): Promise<string> {
  const r = await gfetch(SHEETS, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      properties: { title: 'CorpoMax — dados', locale: 'pt_BR' },
      sheets: [
        { properties: { title: 'diario', gridProperties: { frozenRowCount: 1 } } },
        { properties: { title: 'state', gridProperties: { frozenRowCount: 1 } } },
      ],
    }),
  })
  const j = await r.json()
  return j.spreadsheetId as string
}

export async function ensureSpreadsheet(known?: string): Promise<string> {
  if (known) return known
  const cfg = await readConfig().catch(() => null)
  if (cfg?.spreadsheetId) {
    try {
      await gfetch(`${SHEETS}/${cfg.spreadsheetId}?fields=spreadsheetId`)
      return cfg.spreadsheetId
    } catch {
      /* planilha apagada ou sem acesso: cria outra */
    }
  }
  const id = await createSpreadsheet()
  await writeConfig(id)
  return id
}

export async function connectSpreadsheet(input: string): Promise<string> {
  const id = parseSpreadsheetId(input)
  const r = await gfetch(`${SHEETS}/${id}?fields=sheets.properties.title`)
  const j = await r.json()
  const titles: string[] = j.sheets.map((s: { properties: { title: string } }) => s.properties.title)
  const missing = ['state', 'diario'].filter((t) => !titles.includes(t))
  if (missing.length)
    await gfetch(`${SHEETS}/${id}:batchUpdate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requests: missing.map((title) => ({ addSheet: { properties: { title } } })) }),
    })
  await writeConfig(id)
  return id
}

// ---------- serialização ----------

type Entities = Record<string, unknown>

function entitiesOf(d: AppData): Entities {
  const e: Entities = { profiles: d.profiles, foods: d.foods, exercises: d.exercises }
  for (const [pid, v] of Object.entries(d.diets)) e[`diet:${pid}`] = v
  for (const [pid, v] of Object.entries(d.workouts)) e[`workout:${pid}`] = v
  for (const [k, v] of Object.entries(d.logs)) e[`log:${k}`] = v
  return e
}

function applyEntity(d: AppData, key: string, value: unknown): AppData {
  if (key === 'profiles') return { ...d, profiles: value as AppData['profiles'] }
  if (key === 'foods') return { ...d, foods: value as AppData['foods'] }
  if (key === 'exercises') return { ...d, exercises: value as AppData['exercises'] }
  const [kind, ...rest] = key.split(':')
  const id = rest.join(':')
  if (kind === 'diet') return { ...d, diets: { ...d.diets, [id]: value as AppData['diets'][string] } }
  if (kind === 'workout') return { ...d, workouts: { ...d.workouts, [id]: value as AppData['workouts'][string] } }
  if (kind === 'log') return { ...d, logs: { ...d.logs, [id]: value as AppData['logs'][string] } }
  return d
}

export interface RemoteRow {
  key: string
  updatedAt: number
  value: unknown
}

export async function pull(id: string): Promise<RemoteRow[]> {
  const r = await gfetch(`${SHEETS}/${id}/values/state!A2:Z`)
  const j = await r.json()
  const rows: string[][] = j.values ?? []
  return rows
    .filter((row) => row[0])
    .map((row) => {
      let value: unknown = null
      try {
        value = JSON.parse(row.slice(2).join(''))
      } catch {
        /* linha corrompida */
      }
      return { key: row[0], updatedAt: Number(row[1]) || 0, value }
    })
    .filter((r) => r.value !== null)
}

export function merge(local: AppData, remote: RemoteRow[]): { data: AppData; changed: boolean; localNewer: boolean } {
  let data = local
  let changed = false
  const remoteKeys = new Set<string>()
  for (const row of remote) {
    remoteKeys.add(row.key)
    const lt = local.meta[row.key] ?? 0
    if (row.updatedAt > lt) {
      data = applyEntity(data, row.key, row.value)
      data = { ...data, meta: { ...data.meta, [row.key]: row.updatedAt } }
      changed = true
    }
  }
  const localNewer = Object.keys(entitiesOf(data)).some((k) => !remoteKeys.has(k) || (data.meta[k] ?? 0) > (remote.find((r) => r.key === k)?.updatedAt ?? 0))
  return { data, changed, localNewer }
}

export async function push(id: string, d: AppData) {
  const ents = entitiesOf(d)
  const rows: (string | number)[][] = [['chave', 'atualizado_em', 'json']]
  for (const [k, v] of Object.entries(ents)) {
    const json = JSON.stringify(v)
    const chunks: string[] = []
    for (let i = 0; i < json.length; i += CHUNK) chunks.push(json.slice(i, i + CHUNK))
    rows.push([k, d.meta[k] ?? 0, ...chunks])
  }

  const foods = new Map(d.foods.map((f) => [f.id, f]))
  const names = new Map(d.profiles.map((p) => [p.id, p.name]))
  const diary: (string | number)[][] = [['data', 'pessoa', 'agua_ml', 'kcal', 'proteina_g', 'carbo_g', 'gordura_g', 'fibra_g', 'refeicoes', 'treino', 'exercicios_feitos', 'cardio_min', 'peso_kg']]
  const logs = Object.entries(d.logs).sort(([a], [b]) => (a.split('|')[1] < b.split('|')[1] ? 1 : -1))
  for (const [k, log] of logs) {
    const [pid, date] = k.split('|')
    const m = dayMacros(log, foods)
    const sheet = d.workouts[pid]?.sheets.find((s) => s.id === log.workout?.sheetId)
    diary.push([
      date,
      names.get(pid) ?? pid,
      waterTotal(log),
      Math.round(m.kcal),
      Math.round(m.protein),
      Math.round(m.carbs),
      Math.round(m.fat),
      Math.round(m.fiber),
      log.meals.length,
      sheet ? `${sheet.code} — ${sheet.focus}` : '',
      log.workout?.done.length ?? 0,
      log.cardio.reduce((s, c) => s + c.minutes, 0),
      log.weightKg ?? '',
    ])
  }

  await gfetch(`${SHEETS}/${id}/values:batchClear`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ranges: ['state!A1:ZZ', 'diario!A1:ZZ'] }),
  })
  await gfetch(`${SHEETS}/${id}/values:batchUpdate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      valueInputOption: 'RAW',
      data: [
        { range: 'state!A1', values: rows },
        { range: 'diario!A1', values: diary },
      ],
    }),
  })
}
