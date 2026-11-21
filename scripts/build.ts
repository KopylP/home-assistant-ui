import { createRequire } from 'node:module'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { build } from 'esbuild'

const common = { bundle: true, target: 'es2020', loader: { '.svg': 'text' } } as const

await build({ ...common, entryPoints: ['bundle/entry.ts'], outfile: 'dist/www/nocturne-ui.js', format: 'iife' })

// the generators import svg assets, which plain node cannot load: bundle them first
const generatorFile = resolve('dist/.generators.cjs')

await build({ ...common, entryPoints: ['scripts/artifacts.ts'], outfile: generatorFile, format: 'cjs', platform: 'node' })

const { buildArtifacts } = createRequire(import.meta.url)(generatorFile) as typeof import('./artifacts')

for (const [path, content] of Object.entries(buildArtifacts())) {
  const target = join('dist', path)

  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, content)
}

rmSync(generatorFile)
