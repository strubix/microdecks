import type { DeckId, DeckState, EQState } from './types'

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
  return { hi: 0.5, mid: 0.5, low: 0.5 }
}

export function createDefaultDeckState(id: DeckId): DeckState {
  return {
    id,
    transport: 'stopped',
    volume: 0.8,
    eq: createDefaultEQ(),
    trackName: null,
  }
}
