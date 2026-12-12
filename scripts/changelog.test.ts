import { describe, expect, test } from 'vitest'
import { stampUnreleased, validateChangelog } from './changelog'

const HEADER = '# Changelog\n\nWhat changed on the dashboards and what to do about it. Newest first.\n'
const TODAY = '2026-12-12'

const valid = `${HEADER}
## [Unreleased]

### Setup required
- **Hard refresh**: required on every device that shows the dashboards
  - Where: each browser and the Home Assistant app
  - Do: Cmd+Shift+R in a browser; close and reopen the app on a phone
  - When: after the deploy

### Contract changes
- **Bundle: \`window.NocturneUI.switchLabel\` takes the card** (breaking)
  - Before: \`switchLabel(hass, entity)\`
  - After: \`switchLabel(hass, card, entity)\`
  - Affects: a page opened before the deploy shows empty labels
  - Migration: hard refresh

### Changed
- **Bedroom, torchere**: the label says «Немає відповіді» when the plug does not answer in 6 s.

### Fixed
- **Bedroom, disco**: the title and the power button were hidden on phones.

## [20261205143000] - 2026-12-05

### Added
- **Overview**: the bedroom tab.
`

const errorsOf = (text: string) => validateChangelog(text, TODAY)

describe('validateChangelog', () => {
  test('accepts a file that follows the write-changelog skill', () => {
    expect(errorsOf(valid)).toEqual([])
  })

  test('accepts a file with only the header', () => {
    expect(errorsOf(HEADER)).toEqual([])
  })

  test('rejects a heading that is neither Unreleased nor a deploy version with its date', () => {
    expect(errorsOf(`${HEADER}\n## [v1.2.0] - 2026-12-01\n\n### Fixed\n- **Bedroom**: x.\n`).join()).toMatch(/heading/)
    expect(errorsOf(`${HEADER}\n## [20261201120000]\n\n### Fixed\n- **Bedroom**: x.\n`).join()).toMatch(/heading/)
  })

  test('rejects a deploy version whose date does not match its heading date', () => {
    expect(errorsOf(`${HEADER}\n## [20261201120000] - 2026-12-02\n\n### Fixed\n- **Bedroom**: x.\n`).join()).toMatch(/date/)
  })

  test('rejects Unreleased anywhere but first, and twice', () => {
    const late = `${HEADER}\n## [20261201120000] - 2026-12-01\n\n### Fixed\n- **A**: x.\n\n## [Unreleased]\n\n### Fixed\n- **B**: y.\n`

    expect(errorsOf(late).join()).toMatch(/Unreleased.*first/)
  })

  test('rejects a date in the future and a duplicate version', () => {
    expect(errorsOf(`${HEADER}\n## [20271201120000] - 2027-12-01\n\n### Fixed\n- **A**: x.\n`).join()).toMatch(/future/)
    const twice = `${HEADER}\n## [20261201120000] - 2026-12-01\n\n### Fixed\n- **A**: x.\n\n## [20261201120000] - 2026-12-01\n\n### Fixed\n- **A**: x.\n`

    expect(errorsOf(twice).join()).toMatch(/twice/)
  })

  test('rejects an unknown category, a wrong order and an empty category', () => {
    expect(errorsOf(`${HEADER}\n## [Unreleased]\n\n### Tweaks\n- **A**: x.\n`).join()).toMatch(/unknown category/)
    expect(errorsOf(`${HEADER}\n## [Unreleased]\n\n### Fixed\n- **A**: x.\n\n### Added\n- **B**: y.\n`).join()).toMatch(/order/)
    expect(errorsOf(`${HEADER}\n## [Unreleased]\n\n### Added\n\n### Fixed\n- **A**: x.\n`).join()).toMatch(/empty/)
  })

  test('a short entry names where on the dashboards it is, in bold, on one line', () => {
    expect(errorsOf(`${HEADER}\n## [Unreleased]\n\n### Fixed\n- The disco title was hidden.\n`).join()).toMatch(/where/)
    expect(errorsOf(`${HEADER}\n## [Unreleased]\n\n### Fixed\n- **Bedroom, disco**: hidden title.\n  - more detail\n`).join()).toMatch(/one line/)
  })

  test('Dependencies lines need no place', () => {
    expect(errorsOf(`${HEADER}\n## [Unreleased]\n\n### Dependencies\n- button-card 7.0.1 → 7.1.0 (vendored in HA www/).\n`)).toEqual([])
  })

  test('a detailed entry has every field of its template', () => {
    const setup = `${HEADER}\n## [Unreleased]\n\n### Setup required\n- **Dashboard \`kitchen\`**: required\n  - Where: Settings, Dashboards\n  - Do: create it\n`

    expect(errorsOf(setup).join()).toMatch(/When/)
    const contract = `${HEADER}\n## [Unreleased]\n\n### Contract changes\n- **Theme name** (breaking)\n  - Before: a\n  - After: b\n  - Affects: c\n`

    expect(errorsOf(contract).join()).toMatch(/Migration/)
  })

  test('a contract change says whether it is breaking or compatible', () => {
    const text = `${HEADER}\n## [Unreleased]\n\n### Contract changes\n- **Theme name**\n  - Before: a\n  - After: b\n  - Affects: c\n  - Migration: none\n`

    expect(errorsOf(text).join()).toMatch(/breaking/)
  })

  test('words that describe the code instead of the effect are rejected', () => {
    expect(errorsOf(`${HEADER}\n## [Unreleased]\n\n### Changed\n- **Bedroom**: refactored the chandelier.\n`).join()).toMatch(/refactor/)
  })
})

describe('stampUnreleased', () => {
  test('turns Unreleased into the deploy version and its date, keeping the entries', () => {
    const stamped = stampUnreleased(valid, '20261212154500')

    expect(stamped).toContain('## [20261212154500] - 2026-12-12')
    expect(stamped).not.toContain('[Unreleased]')
    expect(stamped).toContain('«Немає відповіді»')
    expect(validateChangelog(stamped, TODAY)).toEqual([])
  })

  test('changes nothing when there is no Unreleased section', () => {
    expect(stampUnreleased(HEADER, '20261212154500')).toBe(HEADER)
  })

  test('refuses a version that is not 14 digits', () => {
    expect(() => stampUnreleased(valid, 'v1')).toThrow(/14 digits/)
  })
})
