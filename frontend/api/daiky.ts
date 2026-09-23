const MODEL = 'gemma-4-31b-it'

function apiKey(): string {
  return (
    process.env.GEMINI_API_KEY ||
    process.env.Gemini_key ||
    process.env['Gemini-key'] ||
    process.env.GEMINI_KEY ||
    ''
  ).trim()
}

function userText(body: unknown): string {
  const payload = typeof body === 'string' ? JSON.parse(body) : body
  const messages =
    payload && typeof payload === 'object' && 'messages' in payload ? payload.messages : null
  if (!Array.isArray(messages)) return ''

  return messages
    .map((message) => {
      if (!message || typeof message !== 'object' || !('content' in message)) return ''
      const content = message.content
      return typeof content === 'string' ? content.trim() : ''
    })
    .filter(Boolean)
    .join('\n')
}

export default async function handler(
  req: { method?: string; body?: unknown },
  res: { status: (code: number) => { json: (body: unknown) => void } },
) {
  try {
    if (req.method !== 'POST') {
      res.status(405).json({ error: 'Method not allowed' })
      return
    }

    const key = apiKey()
    if (!key) {
      res.status(500).json({ error: 'Gemini key is missing on the server.' })
      return
    }

    const text = userText(req.body)
    if (!text) {
      res.status(400).json({ error: 'Send a message first.' })
      return
    }

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': key,
        },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text }] }],
        }),
      },
    )

    const data = (await response.json()) as {
      error?: { message?: string }
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>
    }

    if (!response.ok) {
      res.status(response.status).json({ error: data.error?.message || 'Gemma request failed.' })
      return
    }

    const reply = data.candidates?.[0]?.content?.parts?.map((part) => part.text || '').join('').trim()
    res.status(200).json({ text: reply || 'Gemma returned an empty reply.' })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Daiky could not reach Gemma.'
    res.status(500).json({ error: message })
  }
}
