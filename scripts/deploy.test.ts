import { describe, expect, test } from 'vitest'
import { buildArtifacts } from './artifacts'
import { assertApproved, planDeploy } from './deploy-plan'
import { summarizeDrift } from './drift'

describe('build artifacts', () => {
  test('produces the theme and the bedroom dashboard json', () => {
    const files = buildArtifacts()

    expect(Object.keys(files).sort()).toEqual(['automations.json', 'dashboards/bedroom-room.json', 'dashboards/lovelace.json', 'themes/nocturne-brass.yaml'])
    expect(JSON.parse(files['automations.json'] as string)).toEqual([])
    expect(files['themes/nocturne-brass.yaml']).toContain('nocturne-brass')
    expect(JSON.parse(files['dashboards/bedroom-room.json'] as string).views[0].title).toBe('Спальня')
  })
})

describe('planDeploy', () => {
  const plan = planDeploy({ version: 'v2', dashboards: ['bedroom-room'], automations: ['nocturne_a'] })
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

  test('backs up automations.yaml before saving the repo automations, after the dashboards', () => {
    expect(plan[0]?.description).toContain('/config/automations.yaml')
    expect(plan.filter((s) => s.kind === 'save-automation').map((s) => s.target)).toEqual(['nocturne_a'])
    expect(kinds.indexOf('save-dashboard')).toBeLessThan(kinds.indexOf('save-automation'))
  })

  test('removes only nocturne_ automations that left the repo, and checks HA loaded the rest', () => {
    const remove = plan.find((s) => s.kind === 'remove-stale-automations')

    expect(remove?.description).toMatch(/nocturne_/)
    expect(remove?.description).toMatch(/never/)
    expect(kinds.indexOf('remove-stale-automations')).toBeLessThan(kinds.indexOf('check-automations'))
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
