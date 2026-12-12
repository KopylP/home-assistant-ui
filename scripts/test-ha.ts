// What the throwaway test HA (docker/ha-config/configuration.yaml) defines, and the entities a config uses.
// Shared by the sync tests of dashboards and automations: a config may only use what the test HA can show (pitfall R3).
import { readFileSync } from 'node:fs'
import { parse } from 'yaml'

// Keys whose value is a service ("light.turn_on"), not an entity.
const SERVICE_KEYS = new Set(['action', 'perform_action', 'service'])
const ENTITY_ID = /\b(?:switch|light|media_player|sensor|binary_sensor|input_boolean|input_select|input_number|input_text|input_button|script|scene|fan|cover|climate|lock|vacuum|camera|button|select|number|person|device_tracker|weather|sun|zone)\.[a-z0-9_]+\b/g

function services(value: unknown, out = new Set<string>()): Set<string> {
  if (Array.isArray(value)) value.forEach((item) => services(item, out))
  else if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) {
      if (SERVICE_KEYS.has(key) && typeof child === 'string' && child.includes('.')) out.add(child)
      else services(child, out)
    }
  }

  return out
}

export function entitiesOf(config: unknown): string[] {
  const used = new Set(JSON.stringify(config).match(ENTITY_ID) ?? [])

  services(config).forEach((service) => used.delete(service))

  return [...used].sort()
}

// Home Assistant names a YAML-defined entity after the slug of its name; helpers after their key.
export const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')

export function testHaEntities(): Set<string> {
  // The includes load themes and automations, not entities: each tag resolves to its path.
  const includes = ['!include_dir_merge_named', '!include'].map((tag) => ({ tag, resolve: (path: string) => path }))
  const config = parse(readFileSync('docker/ha-config/configuration.yaml', 'utf8'), { customTags: includes }) as Record<string, any>
  const ids = new Set<string>()

  for (const domain of ['input_boolean', 'input_select', 'input_number', 'input_text', 'input_button']) {
    Object.keys(config[domain] ?? {}).forEach((key) => ids.add(`${domain}.${key}`))
  }

  for (const block of config.template ?? []) {
    for (const [domain, items] of Object.entries(block as Record<string, { name: string }[]>)) {
      items.forEach((item) => ids.add(`${domain}.${slug(item.name)}`))
    }
  }

  for (const domain of ['light', 'switch', 'media_player', 'sensor']) {
    for (const item of (config[domain] ?? []) as { name?: string }[]) if (item.name) ids.add(`${domain}.${slug(item.name)}`)
  }

  // default_config brings these without any YAML.
  ids.add('sun.sun')

  return ids
}
