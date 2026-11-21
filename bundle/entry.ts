import { createRuntime, type Runtime } from './runtime'

declare global {
  interface Window {
    NocturneUI: Runtime
  }
}

const FALLBACK_BULBS = [
  'light.bedroom_chandelier_bulb_1',
  'light.bedroom_chandelier_bulb_2',
  'light.bedroom_chandelier_bulb_3',
]

function safeStorage(): { getItem(k: string): string | null; setItem(k: string, v: string): void } {
  try {
    return window.localStorage
  } catch {
    return { getItem: () => null, setItem: () => {} }
  }
}

window.NocturneUI = createRuntime({ storage: safeStorage(), fallback: FALLBACK_BULBS })
