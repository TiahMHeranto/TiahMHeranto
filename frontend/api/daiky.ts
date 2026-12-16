import { handleDaikyRequest } from '../server/daiky.js'

export default async function handler(
  req: { method?: string; body?: unknown },
  res: { status: (code: number) => { json: (body: unknown) => void } },
) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed.' })
    return
  }

  const result = await handleDaikyRequest(req.body)
  res.status(result.status).json(result.body)
}
