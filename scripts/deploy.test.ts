import { describe, expect, test } from 'vitest'
import { buildArtifacts } from './artifacts'
import { assertApproved, planDeploy } from './deploy-plan'
import { summarizeDrift } from './drift'

describe('build artifacts', () => {
  test('produces the theme and the bedroom dashboard json', () => {
    const files = buildArtifacts()

    expect(Object.keys(files).sort()).toEqual(['dashboards/bedroom-room.json', 'dashboards/lovelace.json', 'themes/nocturne-brass.yaml'])
    expect(files['themes/nocturne-brass.yaml']).toContain('nocturne-brass')
    expect(JSON.parse(files['dashboards/bedroom-room.json'] as string).views[0].title).toBe('Спальня')
  })
})

describe('planDeploy', () => {
  const plan = planDeploy({ version: 'v2', dashboards: ['bedroom-room'] })
  const kinds = plan.map((step) => step.kind)

  test('backs up lovelace storage first', () => {
    expect(kinds[0]).toBe('backup')
    expect(plan[0]?.description).toContain('.storage/lovelace')
  })

  test('copies the theme before reloading themes', () => {
    expect(kinds.indexOf('copy-theme')).toBeLessThan(kinds.indexOf('reload-themes'))
  })

  test('saves each dashboard and bumps the resource version query', () => {
    expect(kinds.indexOf('set-resource')).toBeLessThan(kinds.indexOf('save-dashboard'))
    expect(plan.filter((s) => s.kind === 'save-dashboard').map((s) => s.target)).toEqual(['bedroom-room'])
    expect(plan.find((s) => s.kind === 'set-resource')?.target).toBe('/local/nocturne-ui.js?v=v2')
  })

  test('never restarts Home Assistant', () => {
    expect(JSON.stringify(plan).toLowerCase()).not.toMatch(/restart|reboot/)
  })
})

describe('approval and drift', () => {
  test('a real deploy is refused without HA_MANUAL_APPROVED=1', () => {
    expect(() => assertApproved({})).toThrow(/manual approval/i)
    expect(() => assertApproved({ HA_MANUAL_APPROVED: '1' })).not.toThrow()
  })

  test('drift summary reports identical and differing dashboards', () => {
    const view = { sections: [{ cards: [{ type: 'tile' }] }] }

    expect(summarizeDrift({ views: [view] }, { views: [view] }).same).toBe(true)
    expect(summarizeDrift({ views: [view] }, { views: [{ sections: [] }] })).toMatchObject({ same: false, liveCards: 1, builtCards: 0 })
  })
})
