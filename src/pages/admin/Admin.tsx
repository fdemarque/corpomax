import { Apple, ChevronRight, Database, Dumbbell, PersonStanding, Salad, UserRound, Users } from 'lucide-react'
import { Route, Routes, useNavigate } from 'react-router'
import { Card } from '../../components/ui'
import { useProfile } from '../../store/useApp'
import DataAdmin from './DataAdmin'
import DietAdmin from './DietAdmin'
import ExercisesAdmin from './ExercisesAdmin'
import FoodsAdmin from './FoodsAdmin'
import PeopleAdmin from './PeopleAdmin'
import ProfileAdmin from './ProfileAdmin'
import WorkoutAdmin from './WorkoutAdmin'

function Menu() {
  const nav = useNavigate()
  const p = useProfile()
  const items = [
    { to: 'perfil', icon: UserRound, title: 'Perfil e metas', text: 'Peso, altura, água, calorias e macros', c: 'text-azure-300' },
    { to: 'pessoas', icon: Users, title: 'Pessoas', text: 'Cadastre e alterne entre perfis', c: 'text-fuchsia-300' },
    { to: 'dieta', icon: Salad, title: 'Dieta', text: 'Refeições e porções da nutricionista', c: 'text-lime-300' },
    { to: 'treinos', icon: Dumbbell, title: 'Treinos', text: 'Fichas A/B/C, séries, cargas e cardio', c: 'text-ember-300' },
    { to: 'alimentos', icon: Apple, title: 'Alimentos', text: 'Base nutricional (por 100 g/ml)', c: 'text-rose-300' },
    { to: 'exercicios', icon: PersonStanding, title: 'Biblioteca de exercícios', text: 'Animações, músculos e execução', c: 'text-amber-300' },
    { to: 'dados', icon: Database, title: 'Conta, dados e segurança', text: 'Google Sheets, digital, IA, backup', c: 'text-aqua-300' },
  ]
  return (
    <div className="pt-safe px-4">
      <header className="py-3">
        <h1 className="text-3xl font-extrabold tracking-tight">Gestão</h1>
        <p className="text-white/50">Editando dados de {p?.name ?? '—'}</p>
      </header>
      <div className="space-y-2.5">
        {items.map((it) => (
          <Card key={it.to} onClick={() => nav(it.to)} className="flex items-center gap-4 p-4">
            <div className="grid h-11 w-11 place-items-center rounded-2xl bg-white/[0.06]">
              <it.icon size={21} className={it.c} />
            </div>
            <div className="flex-1">
              <div className="font-bold">{it.title}</div>
              <div className="text-sm text-white/45">{it.text}</div>
            </div>
            <ChevronRight size={18} className="text-white/30" />
          </Card>
        ))}
      </div>
    </div>
  )
}

export default function Admin() {
  return (
    <Routes>
      <Route index element={<Menu />} />
      <Route path="perfil" element={<ProfileAdmin />} />
      <Route path="pessoas" element={<PeopleAdmin />} />
      <Route path="dieta" element={<DietAdmin />} />
      <Route path="treinos" element={<WorkoutAdmin />} />
      <Route path="alimentos" element={<FoodsAdmin />} />
      <Route path="exercicios" element={<ExercisesAdmin />} />
      <Route path="dados" element={<DataAdmin />} />
    </Routes>
  )
}
