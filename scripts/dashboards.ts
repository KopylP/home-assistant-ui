// Dashboards this repo manages: build key (dist/dashboards/<key>.json), the url_path HA expects in
// lovelace/config/save (null is the default dashboard) and the file under /config/.storage.
export const DASHBOARDS: Record<string, { urlPath: string | null; storage: string }> = {
  'bedroom-room': { urlPath: 'bedroom-room', storage: 'lovelace.bedroom' },
  lovelace: { urlPath: null, storage: 'lovelace.lovelace' },
}
