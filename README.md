# CorpoMax

PWA de **checkup diário**: dieta, água, musculação e cardio — para mais de uma pessoa, sem banco de dados dedicado.

- **Início**: avatar em destaque com o peso atual, hidratação (meta e ritmo do dia), calorias/proteínas/carboidratos/gorduras/fibras consumidos até o momento, refeições do plano com lembretes e opção de refeição personalizada, treino sugerido e cardio.
- **Treino**: seleção da ficha (A, B, C…), lista de exercícios com **animações próprias** (avatar azul masculino/feminino com os músculos trabalhados em tons quentes), texto de execução, músculos, carga do dia, timer de descanso.
- **Diário**: histórico de 14 dias, médias da semana e evolução do peso.
- **Gestão**: perfil e metas, pessoas, dieta, fichas, base de alimentos, biblioteca de exercícios, conta/planilha/digital/IA/backup.

## Stack

React 19 · TypeScript · Vite · Tailwind CSS v4 · Motion · Zustand · vite-plugin-pwa · Funções serverless na Vercel.

Animações: um "rig" esquelético 2D em SVG com cinemática inversa (`src/components/rig`). Cada exercício é descrito por poses-chave em `animations.ts`; o renderer interpola as poses e acende os músculos conforme a fase de contração.

## Dados e privacidade

- Não há banco próprio. Os dados ficam **no aparelho** (localStorage, funciona offline) e são sincronizados com uma **planilha Google** criada na conta do usuário (`CorpoMax — dados`, abas `diario` e `state`).
- Nenhum dado pessoal (peso, dieta, fichas) fica neste repositório. Os dados de exemplo em `src/data/seed.ts` são genéricos.
- Para carregar seus dados sem expô-los: **Gestão › Conta e dados › Importar JSON** (veja o formato exportado em *Exportar JSON*).

## Login

- **Google** (Google Identity Services, OAuth no navegador) com lista de e-mails autorizados verificada no servidor (`/api/session`).
- **Digital / Face ID** via WebAuthn (passkey do aparelho) para desbloquear o app nas próximas aberturas.

## Configuração

### 1. Google Cloud
1. Crie um projeto em <https://console.cloud.google.com>.
2. Ative **Google Sheets API** e **Google Drive API**.
3. Configure a **tela de consentimento OAuth** (tipo Externo). Em modo *Testing*, adicione os e-mails que vão usar o app como usuários de teste.
4. Crie uma credencial **ID do cliente OAuth → Aplicativo da Web** com as origens JavaScript autorizadas:
   - `https://SEU-DOMINIO.vercel.app`
   - `http://localhost:5173` (desenvolvimento)

### 2. Variáveis de ambiente (Vercel → Settings → Environment Variables)

| Variável | Onde | Descrição |
|---|---|---|
| `VITE_GOOGLE_CLIENT_ID` | build + servidor | ID do cliente OAuth |
| `ALLOWED_EMAILS` | servidor | e-mails autorizados, separados por vírgula |
| `GEMINI_API_KEY` | servidor | chave do Google AI Studio (fotos/áudios de refeições) |
| `GEMINI_MODEL` | servidor | opcional, padrão `gemini-2.5-flash` |

### 3. Duas pessoas
Cada pessoa é um **perfil** dentro da mesma planilha. Para a segunda pessoa usar o próprio celular: inclua o e-mail dela em `ALLOWED_EMAILS`, compartilhe a planilha com ela como editora e, no app dela, cole o link em **Gestão › Conta e dados › Usar planilha compartilhada**.

## Desenvolvimento

```bash
npm install
npm run dev          # http://localhost:5173 (sem VITE_GOOGLE_CLIENT_ID roda em modo local)
npm run build
```

Galeria das animações: `/dev/animacoes`.

## IA (fotos e áudios)

`api/ai.ts` recebe foto (redimensionada no navegador), áudio gravado ou texto livre e pede ao Gemini uma lista de alimentos com gramas e macros. O app casa os nomes com a base de alimentos e cria os que não existirem. Sem `GEMINI_API_KEY` os botões aparecem como "em breve".

## Licença

MIT
