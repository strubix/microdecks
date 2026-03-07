import type { DeckId, EQState } from '@microdecks/core'
import type { EQNodes } from './eq'

import { EQBand } from '@microdecks/core'
import { createEQ, setEQGain } from './eq'

export interface AudioDeck {
  id: DeckId
  source: AudioBufferSourceNode | null
  buffer: AudioBuffer | null
  eq: EQNodes
  gain: GainNode
  isPlaying: boolean
  startedAt: number
  pausedAt: number
}

export function createDeck(ctx: AudioContext, id: DeckId): AudioDeck {
  const eq = createEQ(ctx)
  const gain = ctx.createGain()
  gain.gain.value = 0.8

  eq.hi.connect(gain)

  return {
    id,
    source: null,
    buffer: null,
    eq,
    gain,
    isPlaying: false,
    startedAt: 0,
    pausedAt: 0,
  }
}

export function loadBuffer(deck: AudioDeck, buffer: AudioBuffer): void {
  if (deck.isPlaying) {
    stopDeck(deck)
  }
  deck.buffer = buffer
  deck.pausedAt = 0
  deck.startedAt = 0
}

export function playDeck(ctx: AudioContext, deck: AudioDeck): void {
  if (!deck.buffer || deck.isPlaying) {
    return
  }

  const source = ctx.createBufferSource()
  source.buffer = deck.buffer
  source.connect(deck.eq.low)

  const offset = deck.pausedAt
  source.start(0, offset)

  deck.source = source
  deck.isPlaying = true
  deck.startedAt = ctx.currentTime - offset

  source.onended = () => {
    if (deck.isPlaying) {
      deck.isPlaying = false
      deck.pausedAt = 0
    }
  }
}

export function pauseDeck(ctx: AudioContext, deck: AudioDeck): void {
  if (!deck.isPlaying || !deck.source) {
    return
  }

  deck.pausedAt = ctx.currentTime - deck.startedAt
  deck.source.onended = null
  deck.source.stop()
  deck.source.disconnect()
  deck.source = null
  deck.isPlaying = false
}

export function stopDeck(deck: AudioDeck): void {
  if (deck.source) {
    deck.source.onended = null
    deck.source.stop()
    deck.source.disconnect()
    deck.source = null
  }
  deck.isPlaying = false
  deck.pausedAt = 0
  deck.startedAt = 0
}

export function setDeckVolume(deck: AudioDeck, volume: number): void {
  deck.gain.gain.value = volume
}

export function setDeckEQ(deck: AudioDeck, eq: EQState): void {
  setEQGain(deck.eq, EQBand.Hi, eq[EQBand.Hi])
  setEQGain(deck.eq, EQBand.Mid, eq[EQBand.Mid])
  setEQGain(deck.eq, EQBand.Low, eq[EQBand.Low])
}
