export type DeployStep = {
  kind: 'backup' | 'copy-bundle' | 'copy-theme' | 'reload-themes' | 'save-dashboard' | 'set-resource' | 'save-automation' | 'remove-stale-automations' | 'check-automations'
  description: string
  target?: string
}

// Order matters: the new bundle and its resource version go live before the dashboards that need them.
// Automations (ADR-0010) follow: the repo saves only its own `nocturne_` ones and never touches the owner's.
export function planDeploy(p: { version: string; dashboards: string[]; automations: string[] }): DeployStep[] {
  return [
    { kind: 'backup', description: `copy /config/.storage/lovelace* and /config/automations.yaml to /config/.storage/backup-${p.version}/` },
    { kind: 'copy-bundle', description: 'copy dist/www/nocturne-ui.js to /config/www/', target: '/config/www/nocturne-ui.js' },
    { kind: 'copy-theme', description: 'copy dist/themes/nocturne-brass.yaml to /config/themes/', target: '/config/themes/nocturne-brass.yaml' },
    { kind: 'set-resource', description: 'point the lovelace resource at the new bundle version', target: `/local/nocturne-ui.js?v=${p.version}` },
    ...p.dashboards.map((path): DeployStep => ({ kind: 'save-dashboard', description: `lovelace/config/save for ${path}`, target: path })),
    ...p.automations.map((id): DeployStep => ({ kind: 'save-automation', description: `POST /api/config/automation/config/${id} (validates, writes, reloads it)`, target: id })),
    { kind: 'remove-stale-automations', description: 'DELETE live nocturne_* automations no longer in the repo; never any other automation' },
    { kind: 'check-automations', description: 'check HA loaded every saved automation (automation: !include automations.yaml)' },
    { kind: 'reload-themes', description: 'call frontend.reload_themes' },
  ]
}

export function assertApproved(env: Record<string, string | undefined>): void {
  if (env.HA_MANUAL_APPROVED !== '1') {
    throw new Error('Refusing to touch Home Assistant without manual approval: switch Claude Code to manual approval and set HA_MANUAL_APPROVED=1')
  }
}
