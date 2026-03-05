import type { EQBand } from '@microdecks/core'

export type EQNodes = Record<EQBand, BiquadFilterNode>

export function createEQ(ctx: AudioContext): EQNodes {
  const low = ctx.createBiquadFilter()
  low.type = 'lowshelf'
  low.frequency.value = 320
  low.gain.value = 0

  const mid = ctx.createBiquadFilter()
  mid.type = 'peaking'
  mid.frequency.value = 1000
  mid.Q.value = 0.5
  mid.gain.value = 0

  const hi = ctx.createBiquadFilter()
  hi.type = 'highshelf'
  hi.frequency.value = 3200
  hi.gain.value = 0

  low.connect(mid)
  mid.connect(hi)

  return { low, mid, hi }
}

export function setEQGain(eq: EQNodes, band: EQBand, normalized: number): void {
  const gain = (normalized - 0.5) * 24
  eq[band].gain.value = gain
}
