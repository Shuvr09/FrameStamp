import { readFileSync } from 'node:fs'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig(({ mode }) => ({
  cacheDir: mode === 'e2e' ? 'node_modules/.vite-e2e' : undefined,
  build: { license: { fileName: 'licenses/dependencies.md' } },
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'framestamp-license',
      generateBundle() {
        this.emitFile({
          type: 'asset',
          fileName: 'licenses/FrameStamp.txt',
          source: readFileSync(new URL('./LICENSE', import.meta.url), 'utf8'),
        })
      },
    },
  ],
}))
