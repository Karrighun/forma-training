import fs from 'node:fs'
import path from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

function localJsonDbPlugin(): Plugin {
  const dataDir = path.resolve(process.cwd(), 'data')
  const dbFile = path.join(dataDir, 'db.json')

  const ensureDb = () => {
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true })
    }
    if (!fs.existsSync(dbFile)) {
      fs.writeFileSync(dbFile, JSON.stringify({ users: [] }, null, 2), 'utf-8')
    }
  }

  return {
    name: 'local-json-db',
    configureServer(server) {
      server.middlewares.use('/api/db', (req, res) => {
        ensureDb()
        res.setHeader('Content-Type', 'application/json; charset=utf-8')

        if (req.method === 'GET') {
          try {
            const raw = fs.readFileSync(dbFile, 'utf-8')
            res.statusCode = 200
            res.end(raw)
          } catch {
            res.statusCode = 200
            res.end(JSON.stringify({ users: [] }))
          }
          return
        }

        if (req.method === 'POST') {
          let body = ''
          req.on('data', (chunk) => {
            body += chunk
          })
          req.on('end', () => {
            try {
              const parsed = JSON.parse(body)
              fs.writeFileSync(dbFile, JSON.stringify(parsed, null, 2), 'utf-8')
              res.statusCode = 200
              res.end(JSON.stringify({ ok: true }))
            } catch {
              res.statusCode = 400
              res.end(JSON.stringify({ ok: false, error: 'Invalid JSON' }))
            }
          })
          return
        }

        res.statusCode = 405
        res.end(JSON.stringify({ error: 'Method not allowed' }))
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), localJsonDbPlugin()],
  server: {
    port: 5173,
  },
})
