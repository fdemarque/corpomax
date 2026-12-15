// Lembretes de refeição usando a API de Notificações enquanto o app está aberto
// (ou em segundo plano recente). PWAs não têm agendamento confiável com o app
// fechado sem um servidor de push — isso pode ser adicionado futuramente.
import type { DayLog, PlannedMeal } from '../lib/types'
import { minutesOf, nowMinutes } from '../lib/util'

const KEY = 'corpomax-reminders'
let timers: ReturnType<typeof setTimeout>[] = []

export const remindersEnabled = () => localStorage.getItem(KEY) === '1' && typeof Notification !== 'undefined' && Notification.permission === 'granted'

export async function enableReminders(): Promise<boolean> {
  if (typeof Notification === 'undefined') return false
  if (remindersEnabled()) {
    localStorage.removeItem(KEY)
    return false
  }
  const p = await Notification.requestPermission()
  if (p === 'granted') localStorage.setItem(KEY, '1')
  return p === 'granted'
}

async function notify(title: string, body: string) {
  const reg = await navigator.serviceWorker?.getRegistration()
  if (reg) reg.showNotification(title, { body, icon: '/icons/icon-192.png', badge: '/icons/icon-192.png', tag: title })
  else new Notification(title, { body, icon: '/icons/icon-192.png' })
}

export function scheduleMealReminders(meals: PlannedMeal[], getDay: () => DayLog) {
  timers.forEach(clearTimeout)
  timers = []
  if (!remindersEnabled()) return
  const now = nowMinutes()
  for (const m of meals) {
    const diff = minutesOf(m.time) - now
    if (diff <= 0) continue
    timers.push(
      setTimeout(() => {
        if (getDay().meals.some((l) => l.mealId === m.id)) return
        void notify(`Hora do ${m.name.toLowerCase()} 🍽️`, `Marque no CorpoMax quando fizer a refeição das ${m.time}.`)
      }, diff * 60_000),
    )
  }
}
