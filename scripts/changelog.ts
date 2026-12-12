// CHANGELOG.md rules of the write-changelog skill: `validate` checks a file, `stamp` turns `## [Unreleased]` into the deploy
// version after a deploy (scripts/deploy.ts). CLI: tsx scripts/changelog.ts validate [file] | stamp <version> [file]
import { readFileSync, writeFileSync } from 'node:fs'

export const CATEGORIES = ['Setup required', 'Contract changes', 'Added', 'Changed', 'Fixed', 'Removed', 'Dependencies'] as const

const DETAILED: Record<string, string[]> = {
  'Setup required': ['Where', 'Do', 'When'],
  'Contract changes': ['Before', 'After', 'Affects', 'Migration'],
}

const UNRELEASED = '## [Unreleased]'
const RELEASED = /^## \[(\d{14})\] - (\d{4}-\d{2}-\d{2})$/
const CODE_WORDS = /\b(refactor\w*|clean(ed)? up|various fixes|minor fixes)\b/i

type Entry = { line: number; head: string; children: string[] }

export function validateChangelog(text: string, today: string): string[] {
  const errors: string[] = []
  const lines = text.split('\n')
  const seen = new Set<string>()
  let sections = 0
  let category: string | undefined
  let categoryIndex = -1
  let entries: Entry[] = []

  const closeCategory = (line: number) => {
    if (category === undefined) return
    if (entries.length === 0) errors.push(`line ${line}: category "${category}" is empty; leave empty categories out`)
    entries.forEach((entry) => errors.push(...checkEntry(category as string, entry)))
    category = undefined
    entries = []
  }

  lines.forEach((raw, i) => {
    const n = i + 1
    const line = raw.trimEnd()

    if (line.startsWith('## ')) {
      closeCategory(n)
      categoryIndex = -1
      sections++

      if (line === UNRELEASED) {
        if (sections !== 1) errors.push(`line ${n}: ${UNRELEASED} must be the first section`)
        if (seen.has('Unreleased')) errors.push(`line ${n}: ${UNRELEASED} appears twice`)
        seen.add('Unreleased')

        return
      }

      const match = RELEASED.exec(line)

      if (!match) {
        errors.push(`line ${n}: heading must be "${UNRELEASED}" or "## [YYYYMMDDHHMMSS] - YYYY-MM-DD" (the deploy version), got "${line}"`)

        return
      }

      const [, version, date] = match as unknown as [string, string, string]
      const versionDate = `${version.slice(0, 4)}-${version.slice(4, 6)}-${version.slice(6, 8)}`

      if (versionDate !== date) errors.push(`line ${n}: the date ${date} does not match the deploy version ${version}`)
      if (date > today) errors.push(`line ${n}: the date ${date} is in the future`)
      if (seen.has(version)) errors.push(`line ${n}: version ${version} appears twice`)
      seen.add(version)

      return
    }

    if (line.startsWith('### ')) {
      closeCategory(n)
      const name = line.slice(4)
      const index = (CATEGORIES as readonly string[]).indexOf(name)

      if (sections === 0) errors.push(`line ${n}: category "${name}" outside a section`)
      if (index < 0) errors.push(`line ${n}: unknown category "${name}"; use one of: ${CATEGORIES.join(', ')}`)
      else if (index <= categoryIndex) errors.push(`line ${n}: category "${name}" is out of order; the order is ${CATEGORIES.join(', ')}`)
      categoryIndex = Math.max(categoryIndex, index)
      category = name

      return
    }

    if (category === undefined || line === '') return

    if (line.startsWith('- ')) entries.push({ line: n, head: line, children: [] })
    else if (/^\s+- /.test(line) && entries.length > 0) (entries[entries.length - 1] as Entry).children.push(line.trim())
    else errors.push(`line ${n}: inside "${category}" every line is an entry ("- ...") or one of its fields ("  - Field: ...")`)
  })

  closeCategory(lines.length)

  return errors
}

function checkEntry(category: string, entry: Entry): string[] {
  const errors: string[] = []
  const at = `line ${entry.line} (${category})`
  const fields = DETAILED[category]
  const all = [entry.head, ...entry.children].join(' ')

  if (CODE_WORDS.test(all)) errors.push(`${at}: say what changed on the dashboards, not "${(CODE_WORDS.exec(all) as RegExpExecArray)[0]}"`)

  if (fields) {
    if (!/^- \*\*.+\*\*/.test(entry.head)) errors.push(`${at}: start with the bold name of what it is about`)
    const missing = fields.filter((field) => !entry.children.some((child) => child.startsWith(`- ${field}: `)))

    if (missing.length > 0) errors.push(`${at}: missing field(s) ${missing.join(', ')} (write "none" when one does not apply)`)
    if (category === 'Contract changes' && !/\((breaking|compatible)\)/.test(entry.head)) errors.push(`${at}: mark it (breaking) or (compatible)`)

    return errors
  }

  if (entry.children.length > 0) errors.push(`${at}: a short entry is one line`)
  if (category !== 'Dependencies' && !/^- \*\*[^*]+\*\*: \S/.test(entry.head)) {
    errors.push(`${at}: start with where on the dashboards it is, in bold ("- **Bedroom, torchere**: ...")`)
  }

  return errors
}

export function stampUnreleased(text: string, version: string): string {
  if (!/^\d{14}$/.test(version)) throw new Error(`a deploy version is 14 digits (YYYYMMDDHHMMSS), got ${version}`)

  const date = `${version.slice(0, 4)}-${version.slice(4, 6)}-${version.slice(6, 8)}`

  return text.replace(/^## \[Unreleased\]$/m, `## [${version}] - ${date}`)
}

if (process.argv[1]?.endsWith('changelog.ts')) {
  const [command, ...args] = process.argv.slice(2)

  if (command === 'validate') {
    const file = args[0] ?? 'CHANGELOG.md'
    const errors = validateChangelog(readFileSync(file, 'utf8'), new Date().toISOString().slice(0, 10))

    errors.forEach((error) => console.log(`${file}: ${error}`))
    console.log(errors.length === 0 ? `ok   ${file} follows the write-changelog rules` : `FAIL ${file}: ${errors.length} problem(s)`)
    process.exit(errors.length === 0 ? 0 : 1)
  } else if (command === 'stamp' && args[0]) {
    const file = args[1] ?? 'CHANGELOG.md'

    writeFileSync(file, stampUnreleased(readFileSync(file, 'utf8'), args[0]))
  } else {
    console.error('usage: tsx scripts/changelog.ts validate [file] | stamp <version> [file]')
    process.exit(2)
  }
}
