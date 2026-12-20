import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'
import process from 'node:process'
import { Buffer } from 'node:buffer'
import seo from './scripts/seo/vitePluginSeo.js'
import netlifyRedirects from './scripts/netlify/vitePluginRedirects.js'

// Serves Bella's chat function (netlify/functions/chat.mjs) during `vite dev`
// with the same handler Netlify runs. GEMINI_API_KEY and API_ORIGIN come from
// .env.local; without the key the chat answers from Bella's own rules.
const chatDevServer = (env) => ({
  name: 'bella-chat-dev-server',
  configureServer(server) {
    server.middlewares.use('/.netlify/functions/chat', async (req, res) => {
      for (const key of ['GEMINI_API_KEY', 'GEMINI_MODEL', 'API_ORIGIN']) {
        if (env[key] && !process.env[key]) process.env[key] = env[key]
      }
      const chunks = []
      for await (const chunk of req) chunks.push(chunk)
      const { default: handler } = await server.ssrLoadModule('/netlify/functions/chat.mjs')
      const request = new Request(`http://${req.headers.host}${req.originalUrl}`, {
        method: req.method,
        headers: { 'content-type': 'application/json' },
        body: req.method === 'POST' ? Buffer.concat(chunks) : undefined,
      })
      const response = await handler(request)
      res.statusCode = response.status
      response.headers.forEach((value, key) => res.setHeader(key, value))
      res.end(await response.text())
    })
  },
})

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // The '' prefix also loads API_ORIGIN, which has no VITE_ prefix so it never
  // reaches the browser bundle. Real environment variables (Netlify's) win
  // over the .env files.
  const env = loadEnv(mode, import.meta.dirname, '')

  return {
    plugins: [react(), tailwindcss(), seo(env.API_ORIGIN), netlifyRedirects(env.API_ORIGIN), chatDevServer(env)],
    resolve: {
      alias: { '@': path.resolve(import.meta.dirname, 'src') },
    },
    server: {
      // Mirrors the Netlify proxy, so the client calls a relative /api in every
      // environment and the refresh cookie stays first-party. Local API by
      // default; put API_ORIGIN in .env.local to develop against the live one.
      proxy: {
        '/api': { target: env.API_ORIGIN || 'http://127.0.0.1:5002', changeOrigin: true },
      },
    },
  }
})
