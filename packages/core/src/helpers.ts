import type { DeckState, EQState } from './types'

import { DeckId, EQBand, TransportState } from './types'

const AUDIO_EXTENSIONS = new Set(['mp3', 'wav', 'aiff', 'flac'])

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

export function midiToNormalized(value: number): number {
  return clamp(value / 127, 0, 1)
}

export function isAudioFile(filename: string): boolean {
  const ext = filename.split('.').pop()?.toLowerCase() ?? ''
  return AUDIO_EXTENSIONS.has(ext)
}

export function createDefaultEQ(): EQState {
  return { [EQBand.Hi]: 0.5, [EQBand.Mid]: 0.5, [EQBand.Low]: 0.5 }
}

export function createDefaultDeckState(id: DeckId): DeckState {
  return {
    id,
    transport: TransportState.Stopped,
    volume: 0.8,
    eq: createDefaultEQ(),
    trackName: null,
  }
}
