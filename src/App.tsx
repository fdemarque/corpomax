import { AnimatePresence, motion } from 'motion/react'
import { useEffect } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router'
import { BottomNav } from './components/BottomNav'
import { RigFigure } from './components/rig/RigFigure'
import { ANIMATION_IDS } from './components/rig/animations'
import Admin from './pages/admin/Admin'
import Diary from './pages/Diary'
import Home from './pages/Home'
import Login from './pages/Login'
import Workout from './pages/Workout'
import WorkoutSheetPage from './pages/WorkoutSheet'
import { getStoredToken } from './services/google'
import { biometricEnrolled } from './services/biometric'
import { applyPrivateSeed } from './services/bootstrap'
import { startAutoSync, syncNow } from './services/sync'
import { scheduleMealReminders } from './services/reminders'
import { useApp, useProfile } from './store/useApp'

function Shell() {
  const loc = useLocation()
  const profile = useProfile()
  const meals = useApp((s) => (profile ? s.data.diets[profile.id]?.meals : undefined))
  useEffect(() => {
    if (meals) scheduleMealReminders(meals, () => useApp.getState().day())
  }, [meals])
  return (
    <div className="mx-auto min-h-dvh max-w-lg">
      <AnimatePresence mode="wait">
        <motion.main
          key={loc.pathname.split('/').slice(0, 3).join('/')}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.22 }}
          className="pb-28"
        >
          <Routes location={loc}>
            <Route path="/" element={<Home />} />
            <Route path="/treino" element={<Workout />} />
            <Route path="/treino/:sheetId" element={<WorkoutSheetPage />} />
            <Route path="/diario" element={<Diary />} />
            <Route path="/gestao/*" element={<Admin />} />
            <Route path="*" element={<Home />} />
          </Routes>
        </motion.main>
      </AnimatePresence>
      <BottomNav />
    </div>
  )
}

/** Galeria de desenvolvimento: /dev/animacoes */
function DevGallery() {
  return (
    <div className="grid grid-cols-3 gap-2 p-2 sm:grid-cols-6">
      {ANIMATION_IDS.map((id) => (
        <div key={id} className="glass rounded-xl p-1 text-xs">
          {id}
          <RigFigure animation={id} sex={id.length % 2 ? 'female' : 'male'} primary={['peitoral', 'quadriceps']} />
        </div>
      ))}
    </div>
  )
}

export default function App() {
  const session = useApp((s) => s.session)
  const unlocked = useApp((s) => s.unlocked)
  const setUnlocked = useApp((s) => s.setUnlocked)

  // Sessão Google ainda válida e sem digital cadastrada: entra direto.
  useEffect(() => {
    if (session && !unlocked && !biometricEnrolled() && (session.mode === 'local' || getStoredToken())) setUnlocked(true)
  }, [session, unlocked, setUnlocked])

  useEffect(() => {
    if (session?.mode === 'google' && unlocked) {
      startAutoSync()
      void syncNow().then(() => applyPrivateSeed())
    }
  }, [session, unlocked])

  if (location.pathname === '/dev/animacoes') return <DevGallery />

  return <BrowserRouter>{session && unlocked ? <Shell /> : <Login />}</BrowserRouter>
}
