import { tokens } from '../tokens/index'

export type FadeProgress = { animating: boolean; delayMs: number }

export function fadeProgress(changedAt: number | undefined, now: number): FadeProgress {
  if (changedAt === undefined) return { animating: false, delayMs: 0 }

  const elapsed = now - changedAt

  if (elapsed >= tokens.motion.fadeMs) return { animating: false, delayMs: 0 }

  return { animating: true, delayMs: elapsed }
}
