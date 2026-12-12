import { readFileSync } from 'node:fs'
import { defineConfig } from 'vitest/config'

const svgAsText = {
  name: 'svg-as-text',
  transform(_code: string, id: string) {
    if (!id.endsWith('.svg')) return null

    return { code: `export default ${JSON.stringify(readFileSync(id, 'utf8'))}`, map: null }
  },
}

export default defineConfig({
  plugins: [svgAsText],
  test: { include: ['**/*.test.ts'], exclude: ['node_modules', 'dist', 'apm_modules', '.claude', '.apm'] },
})
