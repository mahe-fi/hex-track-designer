import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Under WSL, file changes on a Windows drive (/mnt/c, /mnt/d…) don't reach the file watcher, so the dev server
    // would keep serving stale code. Poll there instead (see "WSL" in README.md).
    watch: { usePolling: process.cwd().startsWith('/mnt/') },
  },
})
