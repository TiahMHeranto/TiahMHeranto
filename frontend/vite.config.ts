import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { defineConfig, loadEnv, type ViteDevServer } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { handleDaikyRequest } from './server/daiky.ts'

const rootDir = path.dirname(fileURLToPath(import.meta.url))

function readRequestBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    req.on('data', (chunk: Buffer) => chunks.push(chunk))
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', reject)
  })
}

function daikyDevApi(env: NodeJS.ProcessEnv) {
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
          const result = await handleDaikyRequest(await readRequestBody(req), env)
          res.statusCode = result.status
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify(result.body))
        } catch {
          res.statusCode = 400
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ error: 'Could not read the request.' }))
        }
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [daikyDevApi(loadEnv(mode, rootDir, 'DAIKY_CHAT_')), react(), tailwindcss()],
  server: {
    fs: {
      allow: [rootDir, path.resolve(rootDir, '..')],
    },
  },
}))
