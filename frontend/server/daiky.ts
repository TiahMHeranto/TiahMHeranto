export async function handleDaikyRequest(
  body: unknown,
  env: NodeJS.ProcessEnv = process.env,
) {
  let payload: unknown = body
  if (typeof body === 'string') {
    try {
      payload = JSON.parse(body)
    } catch {
      return { status: 400, body: { error: 'Invalid JSON.' } }
    }
  }

  const value =
    payload && typeof payload === 'object' && 'question' in payload ? payload.question : null
  const question = typeof value === 'string' ? value.trim() : ''
  if (!question) {
    return { status: 400, body: { error: 'Send a message first.' } }
  }

  const url = env.DAIKY_CHAT_URL?.trim()
  const key = env.DAIKY_CHAT_KEY?.trim()
  if (!url || !key) {
    return { status: 503, body: { error: 'Daiky is not configured on the server.' } }
  }

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ question }),
      redirect: 'error',
      signal: AbortSignal.timeout(25_000),
    })

    if (!response.ok) {
      return { status: 502, body: { error: 'The Daiky service rejected the request.' } }
    }

    const raw = await response.text()
    const payload: unknown = response.headers.get('content-type')?.includes('json')
      ? JSON.parse(raw)
      : raw

    let answer = payload
    if (payload && typeof payload === 'object') {
      const fields = payload as Record<string, unknown>
      answer = fields.answer ?? fields.response ?? fields.text
    }
    if (typeof answer !== 'string' || !answer.trim()) {
      return { status: 502, body: { error: 'Daiky returned an invalid reply.' } }
    }

    return { status: 200, body: { text: answer.trim() } }
  } catch {
    return { status: 502, body: { error: 'Daiky could not reach the chat service.' } }
  }
}
