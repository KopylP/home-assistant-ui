import { AUTOMATIONS } from '../automations/index'
import { buildDashboards } from '../dashboards/bedroom'
import { buildTheme, renderThemeYaml } from '../theme/build-theme'
import { tokens } from '../tokens/index'

export function buildArtifacts(): Record<string, string> {
  const files: Record<string, string> = {
    'themes/nocturne-brass.yaml': renderThemeYaml('nocturne-brass', buildTheme(tokens)),
    // The automations this repo owns (ADR-0010), in HA's config API format.
    'automations.json': JSON.stringify(AUTOMATIONS, null, 2),
  }

  for (const [path, dashboard] of Object.entries(buildDashboards())) {
    files[`dashboards/${path}.json`] = JSON.stringify(dashboard, null, 2)
  }

  return files
}
