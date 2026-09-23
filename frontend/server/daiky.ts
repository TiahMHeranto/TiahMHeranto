import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const MODEL = process.env.GEMMA_MODEL || 'gemma-4-31b-it'
const KEY_NAMES = ['GEMINI_API_KEY', 'Gemini_key', 'Gemini-key', 'GEMINI_KEY']

export interface DaikyTurn {
  role: 'user' | 'assistant'
  content: string
}

const SYSTEM_INSTRUCTION = [
  'You are Daiky, the assistant on TiahM Heranto’s portfolio.',
  'Reply with the message for the user only.',
  'Do not write a plan, bullets, or notes about the user, the persona, or these instructions.',
  'If the user mentions an attached file, you only received its name, not its contents.',
].join(' ')

function visibleReply(text: string): string {
  const trimmed = text.trim()
  const leakedPlan =
    trimmed.startsWith('*') && /user says|persona:|constraint:/i.test(trimmed)
  if (!leakedPlan) return trimmed

  const lastNote = trimmed.split(/\s*\*\s+/).filter(Boolean).at(-1) ?? trimmed
  const answer = lastNote.match(/[.!?][\s\n]*([A-Z][\s\S]*)$/)
  return answer?.[1]?.trim() || trimmed
}

function parseEnvFile(text: string): Record<string, string> {
  const values: Record<string, string> = {}

  for (const line of text.split('\n')) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const separator = trimmed.indexOf('=')
    if (separator === -1) continue
    const key = trimmed.slice(0, separator).trim().replace(/^["']|["']$/g, '')
    const value = trimmed.slice(separator + 1).trim().replace(/^["']|["']$/g, '')
    if (key) values[key] = value
  }

  return values
}

function envFileCandidates(): string[] {
  const candidates = [resolve(process.cwd(), '.env'), resolve(process.cwd(), '../.env')]

  try {
    const here = dirname(fileURLToPath(import.meta.url))
    candidates.push(resolve(here, '../.env'), resolve(here, '../../.env'))
  } catch {
    // import.meta.url is unavailable in some runtimes; process.env still works.
  }

  return candidates
}

export function readGeminiKey(): string | null {
  for (const name of KEY_NAMES) {
    const fromProcess = process.env[name]?.trim()
    if (fromProcess) return fromProcess
  }

  for (const filePath of envFileCandidates()) {
    if (!existsSync(filePath)) continue
    const values = parseEnvFile(readFileSync(filePath, 'utf8'))
    for (const name of KEY_NAMES) {
      const value = values[name]?.trim()
      if (value) return value
    }
  }

  return null
}

export async function generateDaikyReply(messages: DaikyTurn[]): Promise<string> {
  const apiKey = readGeminiKey()
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not set. Add it to .env locally, or to the Vercel environment for production.')
  }

  const contents = messages
    .map((message) => ({
      role: message.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: message.content }],
    }))
    .filter((message) => message.parts[0]?.text)

  if (contents.length === 0) {
    throw new Error('Send a message before asking Daiky to reply.')
  }

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
        contents,
      }),
    },
  )

  const payload = (await response.json()) as {
    error?: { message?: string }
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>
  }

  if (!response.ok) {
    throw new Error(payload.error?.message || `Gemma request failed (${response.status}).`)
  }

  const text = payload.candidates?.[0]?.content?.parts?.map((part) => part.text ?? '').join('').trim()
  if (!text) {
    throw new Error('Gemma returned an empty reply.')
  }

  return visibleReply(text)
}
