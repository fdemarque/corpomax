import type { VercelRequest, VercelResponse } from '@vercel/node'
import { authEmail } from './_auth.js'

// Interpretação de fotos de pratos e de áudios descrevendo refeições com Google Gemini.
// Configure GEMINI_API_KEY (e opcionalmente GEMINI_MODEL) nas variáveis da Vercel.

export const config = { maxDuration: 60 }

const SCHEMA = {
  type: 'OBJECT',
  properties: {
    transcript: { type: 'STRING', description: 'Transcrição do áudio ou descrição curta do prato' },
    items: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          name: { type: 'STRING', description: 'Nome do alimento em português (preferir nomes da lista conhecida)' },
          grams: { type: 'NUMBER', description: 'Quantidade estimada em gramas (ou ml para líquidos)' },
          kcal: { type: 'NUMBER' },
          protein: { type: 'NUMBER' },
          carbs: { type: 'NUMBER' },
          fat: { type: 'NUMBER' },
          fiber: { type: 'NUMBER' },
        },
        required: ['name', 'grams', 'kcal', 'protein', 'carbs', 'fat', 'fiber'],
      },
    },
  },
  required: ['items'],
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const key = process.env.GEMINI_API_KEY
  if (req.method === 'GET') return res.status(200).json({ enabled: !!key })
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método não suportado' })
  if (!key) return res.status(501).json({ error: 'IA ainda não configurada (defina GEMINI_API_KEY na Vercel).' })

  const a = await authEmail(req)
  if (a.status !== 200) return res.status(a.status).json({ error: a.error })

  const { kind, mimeType, data, text, foods } = (req.body ?? {}) as { kind: string; mimeType?: string; data?: string; text?: string; foods?: string[] }
  const known = (foods ?? []).slice(0, 300).join('; ')
  const instruction =
    `Você é um nutricionista. ${kind === 'photo' ? 'Identifique os alimentos da foto do prato' : kind === 'audio' ? 'Transcreva o áudio e identifique os alimentos e quantidades citados' : 'Identifique os alimentos e quantidades descritos no texto'}. ` +
    'Estime a quantidade de cada item em gramas (ou ml) e os macronutrientes TOTAIS da porção (kcal, proteína, carboidrato, gordura, fibra em gramas), usando valores da tabela TACO quando possível. ' +
    `Quando o alimento existir nesta lista, use exatamente o mesmo nome: ${known}. Responda apenas o JSON.`

  const parts: unknown[] = [{ text: instruction }]
  if (data && mimeType) parts.push({ inline_data: { mime_type: mimeType, data } })
  if (text) parts.push({ text })

  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash'
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      contents: [{ role: 'user', parts }],
      generationConfig: { responseMimeType: 'application/json', responseSchema: SCHEMA, temperature: 0.2 },
    }),
  })
  if (!r.ok) return res.status(502).json({ error: `Gemini ${r.status}: ${(await r.text()).slice(0, 300)}` })
  const j = (await r.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] }
  const out = j.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '{}'
  try {
    return res.status(200).json(JSON.parse(out))
  } catch {
    return res.status(502).json({ error: 'Resposta da IA em formato inesperado' })
  }
}
