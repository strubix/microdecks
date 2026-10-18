import type { EQState } from '@microdecks/core'

import { DeckId, MixerMode, clamp, createDefaultEQ } from '@microdecks/core'

export interface DeckMixInput {
  volume: number
  eq: EQState
  crossfader: number
}

export interface DeckMix {
  volume: number
  crossfader: number
  eq: EQState
}

/** Sink IDs per output slot, '' is the default device */
export interface OutputRouting {
  main: string
  decks: Record<DeckId, string>
}

export function crossfaderGains(value: number): Record<DeckId, number> {
  const v = clamp(value, 0, 1)
  return {
    [DeckId.A]: Math.cos((v * Math.PI) / 2),
    [DeckId.B]: Math.sin((v * Math.PI) / 2),
  }
}

export function resolveDeckMix(mode: MixerMode, deckId: DeckId, input: DeckMixInput): DeckMix {
  if (mode === MixerMode.External) {
    return { volume: 1, crossfader: 1, eq: createDefaultEQ() }
  }
  return {
    volume: clamp(input.volume, 0, 1),
    crossfader: crossfaderGains(input.crossfader)[deckId],
    eq: { ...input.eq },
  }
}

export function resolveDeckSink(mode: MixerMode, deckId: DeckId, routing: OutputRouting): string {
  return mode === MixerMode.External ? routing.decks[deckId] : routing.main
}

export function createDefaultRouting(): OutputRouting {
  return { main: '', decks: { [DeckId.A]: '', [DeckId.B]: '' } }
}
