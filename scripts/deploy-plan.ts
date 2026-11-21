export type DeployStep = {
  kind: 'backup' | 'copy-bundle' | 'copy-theme' | 'reload-themes' | 'save-dashboard' | 'set-resource'
  description: string
  target?: string
}

// Order matters: the new bundle and its resource version go live before the dashboards that need them.
export function planDeploy(p: { version: string; dashboards: string[] }): DeployStep[] {
  return [
    { kind: 'backup', description: `copy /config/.storage/lovelace* to /config/.storage/backup-${p.version}/` },
    { kind: 'copy-bundle', description: 'copy dist/www/nocturne-ui.js to /config/www/', target: '/config/www/nocturne-ui.js' },
    { kind: 'copy-theme', description: 'copy dist/themes/nocturne-brass.yaml to /config/themes/', target: '/config/themes/nocturne-brass.yaml' },
    { kind: 'set-resource', description: 'point the lovelace resource at the new bundle version', target: `/local/nocturne-ui.js?v=${p.version}` },
    ...p.dashboards.map((path): DeployStep => ({ kind: 'save-dashboard', description: `lovelace/config/save for ${path}`, target: path })),
    { kind: 'reload-themes', description: 'call frontend.reload_themes' },
  ]
}

export function assertApproved(env: Record<string, string | undefined>): void {
  if (env.HA_MANUAL_APPROVED !== '1') {
    throw new Error('Refusing to touch Home Assistant without manual approval: switch Claude Code to manual approval and set HA_MANUAL_APPROVED=1')
  }
}
