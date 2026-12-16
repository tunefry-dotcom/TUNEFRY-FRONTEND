import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  ssr: {
    // Bundle every dependency into dist/server/entry-server.js so the Vercel
    // SSR function needs nothing from node_modules at runtime.
    noExternal: true,
  },
})
