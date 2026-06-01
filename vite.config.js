/* global process */
import { defineConfig, loadEnv } from 'vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import basicSsl from '@vitejs/plugin-basic-ssl'

export default defineConfig(({ mode }) => {
  // Load .env.local so we can read VITE_API_TARGET for the proxy target.
  // The proxy runs server-side (Node), so it can't use import.meta.env.
  const env = loadEnv(mode, process.cwd(), '')

  const backendTarget = env.VITE_API_TARGET || 'http://localhost:8080'
  console.log(`[vite] API proxy → ${backendTarget}`)

  return {
    plugins: [
      react(),
      babel({ presets: [reactCompilerPreset()] }),
      basicSsl()
    ],
    server: {
      host: true,
      https: true,
      proxy: {
        '/api': {
          target: backendTarget,
          changeOrigin: true,
          secure: false,
          // Log proxy errors so you can see exactly what's failing
          configure: (proxy) => {
            proxy.on('error', (err) => {
              console.error('[proxy error]', err.message)
            })
            proxy.on('proxyReq', (_, req) => {
              console.log('[proxy]', req.method, req.url, '→', backendTarget)
            })
          }
        }
      }
    }
  }
})