import { describe, expect, test } from 'bun:test'

import { DeckId, MixerMode, createDefaultEQ } from '@microdecks/core'
import { crossfaderGains, resolveDeckMix, resolveDeckSink } from './mixer'

const routing = { main: 'main-id', decks: { [DeckId.A]: 'a-id', [DeckId.B]: 'b-id' } }

describe('crossfaderGains', () => {
  test('hard left plays only deck A', () => {
    const gains = crossfaderGains(0)
    expect(gains[DeckId.A]).toBeCloseTo(1)
    expect(gains[DeckId.B]).toBeCloseTo(0)
  })

  test('hard right plays only deck B', () => {
    const gains = crossfaderGains(1)
    expect(gains[DeckId.A]).toBeCloseTo(0)
    expect(gains[DeckId.B]).toBeCloseTo(1)
  })

  test('center is equal power (-3 dB each)', () => {
    const gains = crossfaderGains(0.5)
    expect(gains[DeckId.A]).toBeCloseTo(Math.SQRT1_2)
    expect(gains[DeckId.B]).toBeCloseTo(Math.SQRT1_2)
  })

  test('keeps constant power across the travel', () => {
    for (const v of [0, 0.1, 0.33, 0.5, 0.8, 1]) {
      const gains = crossfaderGains(v)
      expect(gains[DeckId.A] ** 2 + gains[DeckId.B] ** 2).toBeCloseTo(1)
    }
  })

  test('clamps out of range values', () => {
    expect(crossfaderGains(-1)).toEqual(crossfaderGains(0))
    expect(crossfaderGains(2)).toEqual(crossfaderGains(1))
  })
})

describe('resolveDeckMix', () => {
  const eq = { hi: 0.1, mid: 0.9, low: 0 }

  test('internal mode applies volume, EQ and crossfader', () => {
    const mix = resolveDeckMix(MixerMode.Internal, DeckId.B, { volume: 0.6, eq, crossfader: 0 })
    expect(mix.volume).toBe(0.6)
    expect(mix.eq).toEqual(eq)
    expect(mix.eq).not.toBe(eq)
    expect(mix.crossfader).toBeCloseTo(0)
  })

  test('internal mode clamps volume', () => {
    const mix = resolveDeckMix(MixerMode.Internal, DeckId.A, { volume: 3, eq, crossfader: 0 })
    expect(mix.volume).toBe(1)
  })

  test('external mode is flat with unity gains', () => {
    for (const deckId of [DeckId.A, DeckId.B]) {
      const mix = resolveDeckMix(MixerMode.External, deckId, { volume: 0.2, eq, crossfader: 0 })
      expect(mix).toEqual({ volume: 1, crossfader: 1, eq: createDefaultEQ() })
    }
  })
})

describe('resolveDeckSink', () => {
  test('internal mode sends both decks to the main output', () => {
    expect(resolveDeckSink(MixerMode.Internal, DeckId.A, routing)).toBe('main-id')
    expect(resolveDeckSink(MixerMode.Internal, DeckId.B, routing)).toBe('main-id')
  })

  test('external mode sends each deck to its own output', () => {
    expect(resolveDeckSink(MixerMode.External, DeckId.A, routing)).toBe('a-id')
    expect(resolveDeckSink(MixerMode.External, DeckId.B, routing)).toBe('b-id')
  })
})
