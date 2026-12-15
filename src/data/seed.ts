import type { DietPlan, Profile, WorkoutPlan } from '../lib/types'
import { uid } from '../lib/util'

// Dados de EXEMPLO genéricos. Os dados reais de cada pessoa são cadastrados
// pela área de Gestão do app (ou importados via JSON) e ficam apenas no
// aparelho e na planilha Google do usuário — nunca no repositório.

export function exampleProfile(name = 'Você', sex: Profile['sex'] = 'male', email?: string): Profile {
  return {
    id: uid(),
    name,
    email,
    sex,
    heightCm: sex === 'male' ? 175 : 163,
    weightKg: sex === 'male' ? 80 : 62,
    weightGoalKg: sex === 'male' ? 76 : 58,
    waterGoalMl: sex === 'male' ? 3000 : 2500,
    goals: sex === 'male'
      ? { kcal: 2200, protein: 160, carbs: 220, fat: 70, fiber: 30 }
      : { kcal: 1700, protein: 115, carbs: 170, fat: 55, fiber: 25 },
    createdAt: new Date().toISOString(),
  }
}

export function exampleDiet(): DietPlan {
  return {
    notes: 'Plano de exemplo — edite em Gestão › Dieta com os dados da sua nutricionista.',
    meals: [
      { id: uid(), name: 'Café da manhã', time: '07:30', items: [
        { foodId: 'pao-integral', qty: 2 }, { foodId: 'ovo', qty: 2 }, { foodId: 'mamao', qty: 150 }, { foodId: 'cafe', qty: 150 },
      ] },
      { id: uid(), name: 'Lanche da manhã', time: '10:00', items: [
        { foodId: 'iogurte-natural', qty: 170 }, { foodId: 'aveia', qty: 20 },
      ] },
      { id: uid(), name: 'Almoço', time: '12:30', items: [
        { foodId: 'arroz-branco', qty: 120 }, { foodId: 'feijao-carioca', qty: 100 }, { foodId: 'frango-peito', qty: 140 },
        { foodId: 'salada-folhas', qty: 80 }, { foodId: 'azeite', qty: 5 },
      ] },
      { id: uid(), name: 'Lanche da tarde', time: '16:00', items: [
        { foodId: 'banana', qty: 1 }, { foodId: 'whey', qty: 30 },
      ] },
      { id: uid(), name: 'Jantar', time: '19:30', items: [
        { foodId: 'batata-doce', qty: 150 }, { foodId: 'patinho', qty: 130 }, { foodId: 'legumes-mix', qty: 120 },
      ] },
      { id: uid(), name: 'Ceia', time: '22:00', items: [
        { foodId: 'iogurte-grego', qty: 100 }, { foodId: 'castanha-para', qty: 2 },
      ] },
    ],
  }
}

const ex = (exerciseId: string, sets: number, reps: string, restSec = 60, load = '') => ({ id: uid(), exerciseId, sets, reps, restSec, load })

export function exampleWorkout(): WorkoutPlan {
  return {
    notes: 'Ficha de exemplo — edite em Gestão › Treinos com a sua ficha da academia.',
    sheets: [
      { id: uid(), code: 'A', name: 'Ficha A', focus: 'Peito · Ombros · Tríceps', exercises: [
        ex('supino-reto', 4, '10'), ex('supino-inclinado', 3, '12'), ex('crucifixo', 3, '12'),
        ex('desenvolvimento', 3, '10'), ex('elevacao-lateral', 3, '15'), ex('triceps-pulley', 3, '12'), ex('triceps-frances', 3, '12'),
      ] },
      { id: uid(), code: 'B', name: 'Ficha B', focus: 'Costas · Bíceps · Core', exercises: [
        ex('puxada-frontal', 4, '10'), ex('remada-baixa', 3, '12'), ex('remada-curvada', 3, '10'), ex('pullover', 3, '12'),
        ex('rosca-direta', 3, '12'), ex('rosca-martelo', 3, '12'), ex('abdominal', 3, '20', 45), ex('prancha', 3, '40s', 45),
      ] },
      { id: uid(), code: 'C', name: 'Ficha C', focus: 'Pernas · Glúteos', exercises: [
        ex('agachamento', 4, '10', 90), ex('leg-press', 4, '12', 90), ex('cadeira-extensora', 3, '15'), ex('mesa-flexora', 3, '12'),
        ex('stiff', 3, '12'), ex('elevacao-pelvica', 3, '12'), ex('panturrilha', 4, '15', 45),
      ] },
    ],
    cardio: [
      { id: uid(), exerciseId: 'esteira', minutes: 20, notes: 'Zona 2 após o treino' },
      { id: uid(), exerciseId: 'bicicleta', minutes: 30 },
    ],
  }
}
