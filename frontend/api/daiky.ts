import { generateDaikyReply, type DaikyTurn } from '../server/daiky'

export const config = {
  runtime: 'nodejs',
  maxDuration: 60,
}

interface ApiRequest {
  method?: string
  body?: unknown
}

interface ApiResponse {
  status: (code: number) => ApiResponse
  json: (body: unknown) => void
}

function readMessages(body: unknown): DaikyTurn[] {
  const payload = typeof body === 'string' ? JSON.parse(body) : body
  const messages = payload && typeof payload === 'object' && 'messages' in payload ? payload.messages : null
  if (!Array.isArray(messages)) return []

  return messages.flatMap((message) => {
    if (!message || typeof message !== 'object') return []
    const role = 'role' in message ? message.role : null
    const content = 'content' in message ? message.content : null
    if ((role !== 'user' && role !== 'assistant') || typeof content !== 'string') return []
    const trimmed = content.trim()
    if (!trimmed) return []
    return [{ role, content: trimmed }]
  })
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  try {
    const messages = readMessages(req.body)
    const text = await generateDaikyReply(messages)
    res.status(200).json({ text })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Daiky could not reach Gemma.'
    res.status(500).json({ error: message })
  }
}
