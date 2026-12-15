import type { ExerciseDef } from '../lib/types'

export const MUSCLE_LABEL: Record<string, string> = {
  peitoral: 'Peitoral',
  dorsais: 'Dorsais',
  trapezio: 'Trapézio',
  deltoides: 'Deltoides',
  biceps: 'Bíceps',
  triceps: 'Tríceps',
  antebraco: 'Antebraço',
  abdomen: 'Abdômen',
  obliquos: 'Oblíquos',
  lombar: 'Lombar',
  gluteos: 'Glúteos',
  quadriceps: 'Quadríceps',
  posteriores: 'Posteriores de coxa',
  adutores: 'Adutores',
  abdutores: 'Abdutores',
  panturrilhas: 'Panturrilhas',
  cardio: 'Sistema cardiorrespiratório',
}

export const CATEGORY_LABEL: Record<string, string> = {
  peito: 'Peito',
  costas: 'Costas',
  ombros: 'Ombros',
  bracos: 'Braços',
  pernas: 'Pernas',
  core: 'Core',
  cardio: 'Cardio',
}

export const BASE_EXERCISES: ExerciseDef[] = [
  // PEITO
  {
    id: 'supino-reto', name: 'Supino reto com barra', category: 'peito', equipment: 'Barra + banco reto', animation: 'supino-reto',
    primary: ['peitoral'], secondary: ['triceps', 'deltoides'],
    execution: 'Deitado no banco, pés firmes no chão e escápulas encaixadas. Desça a barra controlando até a linha do peito, cotovelos a ~45° do tronco, e empurre de volta até estender os braços sem travar os cotovelos.',
    tips: 'Mantenha o glúteo no banco e o punho alinhado ao antebraço.',
  },
  {
    id: 'supino-inclinado', name: 'Supino inclinado com halteres', category: 'peito', equipment: 'Halteres + banco inclinado', animation: 'supino-inclinado',
    primary: ['peitoral'], secondary: ['deltoides', 'triceps'],
    execution: 'Banco entre 30° e 45°. Desça os halteres ao lado do peito com os cotovelos levemente abaixo da linha dos ombros e empurre para cima, aproximando os halteres no topo.',
    tips: 'Ênfase na porção superior (clavicular) do peitoral.',
  },
  {
    id: 'crucifixo', name: 'Crucifixo / crossover', category: 'peito', equipment: 'Polias ou halteres', animation: 'crucifixo',
    primary: ['peitoral'], secondary: ['deltoides'],
    execution: 'Com os cotovelos levemente flexionados e fixos, abra os braços em arco até sentir o alongamento do peitoral e depois feche o movimento à frente do corpo, como num abraço.',
    tips: 'O movimento é do ombro; não transforme em supino dobrando os cotovelos.',
  },
  {
    id: 'flexao', name: 'Flexão de braços', category: 'peito', equipment: 'Peso corporal', animation: 'flexao',
    primary: ['peitoral', 'triceps'], secondary: ['deltoides', 'abdomen'],
    execution: 'Mãos um pouco além da largura dos ombros e corpo alinhado da cabeça aos pés. Desça o peito até perto do chão e empurre de volta mantendo o abdômen contraído.',
    tips: 'Se precisar, apoie os joelhos para manter a técnica.',
  },
  // COSTAS
  {
    id: 'puxada-frontal', name: 'Puxada frontal', category: 'costas', equipment: 'Polia alta (pulldown)', animation: 'puxada-frontal',
    primary: ['dorsais'], secondary: ['biceps', 'trapezio', 'deltoides'],
    execution: 'Sentado com as coxas presas, segure a barra com pegada aberta. Puxe a barra até a parte alta do peito levando os cotovelos para baixo e para trás; retorne controlando até estender os braços.',
    tips: 'Peito aberto e sem balançar o tronco.',
  },
  {
    id: 'remada-curvada', name: 'Remada curvada', category: 'costas', equipment: 'Barra ou halteres', animation: 'remada-curvada',
    primary: ['dorsais'], secondary: ['trapezio', 'biceps', 'lombar', 'deltoides'],
    execution: 'Joelhos levemente flexionados e tronco inclinado à frente com a coluna neutra. Puxe a carga em direção ao umbigo, aproximando as escápulas, e desça controlando.',
    tips: 'Não arredonde a lombar; o tronco permanece parado.',
  },
  {
    id: 'remada-baixa', name: 'Remada baixa sentada', category: 'costas', equipment: 'Polia baixa (triângulo)', animation: 'remada-baixa',
    primary: ['dorsais'], secondary: ['trapezio', 'biceps', 'deltoides'],
    execution: 'Sentado com os pés apoiados e joelhos levemente flexionados, puxe o triângulo até o abdômen levando os cotovelos para trás e abrindo o peito. Volte alongando as costas sem curvar a coluna.',
  },
  {
    id: 'barra-fixa', name: 'Barra fixa', category: 'costas', equipment: 'Barra fixa', animation: 'barra-fixa',
    primary: ['dorsais'], secondary: ['biceps', 'trapezio', 'antebraco'],
    execution: 'Pendurado com pegada pronada um pouco além dos ombros, puxe o corpo até o queixo passar a barra, levando os cotovelos para baixo. Desça controlando até estender os braços.',
    tips: 'Use a máquina graviton ou elástico como assistência se necessário.',
  },
  {
    id: 'levantamento-terra', name: 'Levantamento terra', category: 'costas', equipment: 'Barra', animation: 'levantamento-terra',
    primary: ['posteriores', 'gluteos', 'lombar'], secondary: ['dorsais', 'trapezio', 'quadriceps', 'antebraco'],
    execution: 'Pés na largura do quadril com a barra próxima às canelas. Com a coluna neutra, empurre o chão e estenda quadril e joelhos juntos, mantendo a barra rente ao corpo até ficar em pé.',
    tips: 'Exercício técnico: comece leve e priorize a postura.',
  },
  {
    id: 'pullover', name: 'Pullover com halter', category: 'costas', equipment: 'Halter + banco', animation: 'pullover',
    primary: ['dorsais', 'peitoral'], secondary: ['triceps', 'abdomen'],
    execution: 'Deitado no banco, segure um halter acima do peito com os braços quase estendidos. Leve-o em arco para trás da cabeça até alongar e retorne à posição inicial.',
  },
  // OMBROS
  {
    id: 'desenvolvimento', name: 'Desenvolvimento com halteres', category: 'ombros', equipment: 'Halteres + banco', animation: 'desenvolvimento',
    primary: ['deltoides'], secondary: ['triceps', 'trapezio'],
    execution: 'Sentado com as costas apoiadas, halteres na altura das orelhas. Empurre para cima até quase estender os braços e desça controlando até os cotovelos ficarem um pouco abaixo dos ombros.',
  },
  {
    id: 'elevacao-lateral', name: 'Elevação lateral', category: 'ombros', equipment: 'Halteres', animation: 'elevacao-lateral',
    primary: ['deltoides'], secondary: ['trapezio'],
    execution: 'Em pé, halteres ao lado do corpo e cotovelos levemente flexionados. Eleve os braços lateralmente até a linha dos ombros e desça devagar.',
    tips: 'Imagine afastar os halteres do corpo, não subir com o trapézio.',
  },
  {
    id: 'elevacao-frontal', name: 'Elevação frontal', category: 'ombros', equipment: 'Halteres ou anilha', animation: 'elevacao-frontal',
    primary: ['deltoides'], secondary: ['peitoral', 'trapezio'],
    execution: 'Em pé, eleve a carga à frente do corpo com os braços estendidos até a altura dos ombros e desça controlando, sem balançar o tronco.',
  },
  {
    id: 'encolhimento', name: 'Encolhimento de ombros', category: 'ombros', equipment: 'Halteres ou barra', animation: 'encolhimento',
    primary: ['trapezio'], secondary: ['antebraco'],
    execution: 'Em pé com a carga ao lado do corpo, eleve os ombros em direção às orelhas, segure 1 segundo e desça devagar. Os braços permanecem estendidos.',
  },
  // BRAÇOS
  {
    id: 'rosca-direta', name: 'Rosca direta', category: 'bracos', equipment: 'Barra', animation: 'rosca-direta',
    primary: ['biceps'], secondary: ['antebraco'],
    execution: 'Em pé, cotovelos junto ao tronco e pegada supinada. Flexione os cotovelos trazendo a barra até a altura dos ombros e desça até estender os braços.',
    tips: 'Não balance o corpo; os cotovelos ficam parados.',
  },
  {
    id: 'rosca-martelo', name: 'Rosca martelo', category: 'bracos', equipment: 'Halteres', animation: 'rosca-martelo',
    primary: ['biceps', 'antebraco'], secondary: [],
    execution: 'Halteres com pegada neutra (palmas voltadas para o corpo). Flexione os cotovelos sem girar os punhos e desça controlando.',
    tips: 'Trabalha bastante o braquiorradial (antebraço) e o braquial.',
  },
  {
    id: 'triceps-pulley', name: 'Tríceps no pulley', category: 'bracos', equipment: 'Polia alta (barra ou corda)', animation: 'triceps-pulley',
    primary: ['triceps'], secondary: ['antebraco'],
    execution: 'De frente para a polia, cotovelos colados ao tronco. Estenda os cotovelos empurrando a barra/corda para baixo e volte até cerca de 90°.',
    tips: 'Só o antebraço se move; ombros parados.',
  },
  {
    id: 'triceps-testa', name: 'Tríceps testa', category: 'bracos', equipment: 'Barra W + banco', animation: 'triceps-testa',
    primary: ['triceps'], secondary: [],
    execution: 'Deitado, braços apontando para o teto. Flexione apenas os cotovelos levando a barra em direção à testa e estenda novamente.',
  },
  {
    id: 'triceps-frances', name: 'Tríceps francês', category: 'bracos', equipment: 'Halter', animation: 'triceps-frances',
    primary: ['triceps'], secondary: [],
    execution: 'Segurando um halter com as duas mãos acima da cabeça, flexione os cotovelos levando o peso atrás da nuca e estenda de volta.',
    tips: 'Mantenha os cotovelos apontando para cima e o abdômen firme.',
  },
  // PERNAS
  {
    id: 'agachamento', name: 'Agachamento livre', category: 'pernas', equipment: 'Barra', animation: 'agachamento',
    primary: ['quadriceps', 'gluteos'], secondary: ['posteriores', 'lombar', 'abdomen', 'adutores'],
    execution: 'Barra apoiada no trapézio, pés na largura dos ombros. Desça empurrando o quadril para trás e flexionando os joelhos até pelo menos a coxa paralela ao chão; suba empurrando o chão.',
    tips: 'Joelhos na direção das pontas dos pés e coluna neutra.',
  },
  {
    id: 'leg-press', name: 'Leg press 45°', category: 'pernas', equipment: 'Máquina leg press', animation: 'leg-press',
    primary: ['quadriceps', 'gluteos'], secondary: ['posteriores', 'adutores'],
    execution: 'Costas e quadril apoiados, pés na plataforma na largura dos ombros. Desça a plataforma flexionando os joelhos até ~90° e empurre sem travar os joelhos no final.',
    tips: 'Pés mais altos = mais glúteo/posterior; mais baixos = mais quadríceps.',
  },
  {
    id: 'cadeira-extensora', name: 'Cadeira extensora', category: 'pernas', equipment: 'Máquina extensora', animation: 'cadeira-extensora',
    primary: ['quadriceps'], secondary: [],
    execution: 'Sentado com as costas apoiadas e o rolo acima do tornozelo, estenda os joelhos até as pernas ficarem retas, segure um instante e desça controlando.',
  },
  {
    id: 'mesa-flexora', name: 'Mesa flexora', category: 'pernas', equipment: 'Máquina flexora', animation: 'mesa-flexora',
    primary: ['posteriores'], secondary: ['panturrilhas', 'gluteos'],
    execution: 'Deitado de bruços com o rolo atrás dos tornozelos, flexione os joelhos trazendo os calcanhares em direção ao glúteo e retorne devagar.',
    tips: 'Quadril colado no banco durante toda a execução.',
  },
  {
    id: 'stiff', name: 'Stiff', category: 'pernas', equipment: 'Barra ou halteres', animation: 'stiff',
    primary: ['posteriores', 'gluteos'], secondary: ['lombar'],
    execution: 'Em pé, joelhos levemente flexionados e fixos. Incline o tronco levando o quadril para trás e a carga rente às pernas até alongar os posteriores; volte contraindo o glúteo.',
  },
  {
    id: 'elevacao-pelvica', name: 'Elevação pélvica', category: 'pernas', equipment: 'Barra + banco', animation: 'elevacao-pelvica',
    primary: ['gluteos'], secondary: ['posteriores', 'quadriceps', 'abdomen'],
    execution: 'Parte alta das costas apoiada no banco e barra sobre o quadril. Eleve o quadril até alinhar tronco e coxas, contraia o glúteo no topo e desça controlando.',
  },
  {
    id: 'afundo', name: 'Afundo / passada', category: 'pernas', equipment: 'Halteres', animation: 'afundo',
    primary: ['quadriceps', 'gluteos'], secondary: ['posteriores', 'adutores', 'panturrilhas'],
    execution: 'Dê um passo à frente e desça o quadril até o joelho de trás quase tocar o chão, com o joelho da frente a ~90°. Suba empurrando com a perna da frente.',
  },
  {
    id: 'panturrilha', name: 'Panturrilha em pé', category: 'pernas', equipment: 'Máquina ou halteres', animation: 'panturrilha',
    primary: ['panturrilhas'], secondary: [],
    execution: 'Em pé, suba na ponta dos pés o mais alto possível, segure 1 segundo e desça até alongar a panturrilha.',
  },
  {
    id: 'cadeira-abdutora', name: 'Cadeira abdutora', category: 'pernas', equipment: 'Máquina abdutora', animation: 'cadeira-abdutora',
    primary: ['abdutores', 'gluteos'], secondary: [],
    execution: 'Sentado com as costas apoiadas, afaste as pernas contra a resistência e retorne devagar sem deixar as placas baterem.',
  },
  {
    id: 'cadeira-adutora', name: 'Cadeira adutora', category: 'pernas', equipment: 'Máquina adutora', animation: 'cadeira-adutora',
    primary: ['adutores'], secondary: [],
    execution: 'Sentado com as pernas afastadas, feche as pernas contra a resistência e retorne controlando.',
  },
  // CORE
  {
    id: 'abdominal', name: 'Abdominal supra (crunch)', category: 'core', equipment: 'Colchonete', animation: 'abdominal',
    primary: ['abdomen'], secondary: ['obliquos'],
    execution: 'Deitado com os joelhos flexionados, eleve o tronco enrolando a coluna até tirar as escápulas do chão, expire na subida e desça devagar.',
    tips: 'Não puxe o pescoço com as mãos.',
  },
  {
    id: 'abdominal-infra', name: 'Abdominal infra (elevação de pernas)', category: 'core', equipment: 'Colchonete', animation: 'abdominal-infra',
    primary: ['abdomen'], secondary: ['obliquos'],
    execution: 'Deitado com as mãos ao lado do corpo, eleve as pernas estendidas até a vertical e desça devagar sem encostar no chão.',
    tips: 'Lombar colada no chão o tempo todo.',
  },
  {
    id: 'prancha', name: 'Prancha isométrica', category: 'core', equipment: 'Colchonete', animation: 'prancha',
    primary: ['abdomen'], secondary: ['obliquos', 'lombar', 'gluteos', 'deltoides'],
    execution: 'Apoiado nos antebraços e pontas dos pés, mantenha o corpo alinhado da cabeça aos calcanhares, contraindo abdômen e glúteos pelo tempo indicado.',
  },
  // CARDIO
  {
    id: 'esteira', name: 'Corrida na esteira', category: 'cardio', equipment: 'Esteira', animation: 'esteira',
    primary: ['cardio', 'quadriceps', 'panturrilhas'], secondary: ['gluteos', 'posteriores'],
    execution: 'Postura ereta com leve inclinação do tronco, passada curta e aterrissagem sob o corpo. Mantenha um ritmo em que ainda consiga falar frases curtas (zona moderada).',
  },
  {
    id: 'caminhada', name: 'Caminhada', category: 'cardio', equipment: 'Esteira ou rua', animation: 'caminhada',
    primary: ['cardio'], secondary: ['quadriceps', 'gluteos', 'panturrilhas'],
    execution: 'Passos firmes, braços acompanhando o movimento e respiração ritmada. Use inclinação na esteira para aumentar a intensidade.',
  },
  {
    id: 'bicicleta', name: 'Bicicleta ergométrica', category: 'cardio', equipment: 'Bike', animation: 'bicicleta',
    primary: ['cardio', 'quadriceps'], secondary: ['gluteos', 'panturrilhas', 'posteriores'],
    execution: 'Banco na altura do quadril, joelho quase estendido na parte baixa da pedalada. Mantenha cadência constante e ajuste a carga para a zona desejada.',
  },
  {
    id: 'eliptico', name: 'Elíptico (transport)', category: 'cardio', equipment: 'Elíptico', animation: 'eliptico',
    primary: ['cardio'], secondary: ['quadriceps', 'gluteos', 'posteriores', 'deltoides'],
    execution: 'Movimento contínuo de pernas e braços, tronco ereto e pés apoiados na plataforma inteira. Baixo impacto nas articulações.',
  },
]
