export const js = (body: string): string => `[[[ ${body} ]]]`

// Cards must never throw while HA renders: if the bundle failed to load or is an old cached version,
// every template falls back to a safe value instead of a TypeError.
export const guard = (expression: string, fallback = "''"): string =>
  js(`try { return ${expression}; } catch (e) { return ${fallback}; }`)

export const ui = (call: string, fallback = "''"): string => guard(`window.NocturneUI.${call}`, fallback)

export const act = (call: string): string => js(`try { window.NocturneUI.${call}; } catch (e) {}`)

export const q = (value: string): string => JSON.stringify(value)
