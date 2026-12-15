import { useApp } from '../store/useApp'
import { AuthError, getStoredToken } from './google'
import { ensureSpreadsheet, merge, pull, push } from './sheets'

let timer: ReturnType<typeof setTimeout> | undefined
let running: Promise<void> | null = null
let applyingRemote = false

export function syncNow(): Promise<void> {
  if (running) return running
  running = (async () => {
    const st = useApp.getState()
    if (st.session?.mode !== 'google') return
    if (!getStoredToken()) return st.setSync({ status: 'disconnected' })
    if (!navigator.onLine) return st.setSync({ status: 'offline' })
    st.setSync({ status: 'syncing', error: undefined })
    try {
      const id = await ensureSpreadsheet(st.sync.spreadsheetId)
      if (id !== st.sync.spreadsheetId) st.setSync({ spreadsheetId: id })
      const remote = await pull(id)
      const { data, changed, localNewer } = merge(useApp.getState().data, remote)
      if (changed) {
        applyingRemote = true
        useApp.getState().replaceData(data)
        applyingRemote = false
      }
      if (localNewer) await push(id, data)
      useApp.getState().setSync({ status: 'ok', lastSync: Date.now() })
    } catch (e) {
      if (e instanceof AuthError) useApp.getState().setSync({ status: 'disconnected' })
      else useApp.getState().setSync({ status: 'error', error: (e as Error).message })
    }
  })().finally(() => {
    running = null
  })
  return running
}

export function scheduleSync(delay = 2500) {
  clearTimeout(timer)
  timer = setTimeout(() => void syncNow(), delay)
}

let started = false
export function startAutoSync() {
  if (started) return
  started = true
  useApp.subscribe((s, prev) => {
    if (s.data !== prev.data && !applyingRemote) scheduleSync()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') scheduleSync(300)
  })
  window.addEventListener('online', () => scheduleSync(300))
  setInterval(() => scheduleSync(0), 90_000)
  scheduleSync(200)
}
