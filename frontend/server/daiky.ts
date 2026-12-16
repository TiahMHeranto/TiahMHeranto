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

  const endpoint = env.DAIKY_CHAT_URL?.trim()
  const key = env.DAIKY_CHAT_KEY?.trim()
  if (!endpoint || !key) {
    return { status: 503, body: { error: 'Daiky is not configured on the server.' } }
  }

  const url = URL.canParse(endpoint) ? new URL(endpoint) : null
  if (!url || !['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
    console.error('[daiky] Invalid DAIKY_CHAT_URL')
    return { status: 503, body: { error: 'The configured Daiky URL is invalid.' } }
  }

  let response: Response
  let raw: string
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ question }),
      redirect: 'manual',
      signal: AbortSignal.timeout(25_000),
    })
    raw = response.ok ? await response.text() : ''
  } catch (error) {
    if (error instanceof Error && error.name === 'TimeoutError') {
      console.error('[daiky] Upstream request timed out')
      return { status: 504, body: { error: 'The Daiky chat service timed out.' } }
    }

    const cause = error instanceof Error ? error.cause : null
    const code = cause && typeof cause === 'object' && 'code' in cause ? cause.code : null
    const networkCode = typeof code === 'string' && /^[A-Z][A-Z0-9_]{1,50}$/.test(code)
      ? code
      : 'UNKNOWN'
    console.error('[daiky] Upstream connection failed', { code: networkCode })
    return { status: 502, body: { error: 'Daiky could not connect to the chat service.' } }
  }

  if (!response.ok) {
    console.error('[daiky] Upstream HTTP status', { status: response.status })
    const error = response.status >= 300 && response.status < 400
      ? 'Daiky redirected the request. Configure the final chat endpoint URL.'
      : `The Daiky service returned HTTP ${response.status}.`
    return { status: 502, body: { error } }
  }

  const contentType = response.headers.get('content-type') ?? ''
  let answer: unknown = raw
  try {
    if (contentType.includes('json')) {
      const payload: unknown = JSON.parse(raw)
      answer = payload
      if (payload && typeof payload === 'object') {
        const fields = payload as Record<string, unknown>
        answer = fields.answer ?? fields.response ?? fields.text
      }
    }
  } catch {
    console.error('[daiky] Upstream returned malformed JSON')
    return { status: 502, body: { error: 'Daiky returned malformed JSON.' } }
  }
  if (contentType.includes('text/html') || typeof answer !== 'string' || !answer.trim()) {
    console.error('[daiky] Upstream returned an invalid reply')
    return { status: 502, body: { error: 'Daiky returned an invalid reply.' } }
  }

  return { status: 200, body: { text: answer.trim() } }
}
