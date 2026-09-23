import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { defineConfig, type ViteDevServer } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { generateDaikyReply, type DaikyTurn } from './server/daiky.ts'

const rootDir = path.dirname(fileURLToPath(import.meta.url))

function readRequestBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    req.on('data', (chunk: Buffer) => chunks.push(chunk))
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', reject)
  })
}

function daikyDevApi() {
  return {
    name: 'daiky-dev-api',
    configureServer(server: ViteDevServer) {
      server.middlewares.use(async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
        const url = req.url?.split('?')[0]
        if (url !== '/api/daiky' || req.method !== 'POST') {
          next()
          return
        }

        try {
          const raw = await readRequestBody(req)
          const payload = raw ? (JSON.parse(raw) as { messages?: DaikyTurn[] }) : {}
          const messages = Array.isArray(payload.messages) ? payload.messages : []
          const text = await generateDaikyReply(messages)
          res.statusCode = 200
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ text }))
        } catch (error) {
          const message = error instanceof Error ? error.message : 'Daiky could not reach Gemma.'
          res.statusCode = 500
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ error: message }))
        }
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [daikyDevApi(), react(), tailwindcss()],
  server: {
    fs: {
      allow: [rootDir, path.resolve(rootDir, '..')],
    },
  },
})
