// WCAG 2.2 contrast ratio between two opaque hex colors (#rgb or #rrggbb). Used by theme/contrast.test.ts to hold the
// design system's contrast rules (docs/design/design-system.md).

function channels(hex: string): [number, number, number] {
  const match = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex)

  if (!match) throw new Error(`contrastRatio takes opaque hex colors, got ${hex}`)

  const digits = (match[1] as string).length === 3 ? [...(match[1] as string)].map((d) => d + d).join('') : (match[1] as string)

  return [0, 2, 4].map((i) => parseInt(digits.slice(i, i + 2), 16) / 255) as [number, number, number]
}

function luminance(hex: string): number {
  const [r, g, b] = channels(hex).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)) as [number, number, number]

  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrastRatio(foreground: string, background: string): number {
  const [light, dark] = [luminance(foreground), luminance(background)].sort((a, b) => b - a) as [number, number]

  return (light + 0.05) / (dark + 0.05)
}
