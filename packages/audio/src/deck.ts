import type { DeckId, EQState } from '@microdecks/core'
import type { EQNodes } from './eq'
import type { DeckMix } from './mixer'
import type { SinkStatus } from './sink'

import { EQBand, clamp, createDefaultEQ } from '@microdecks/core'
import { resolveCue } from './cue'
import { createEQ, setEQGain } from './eq'
import { createDefaultSinkStatus } from './sink'

export interface AudioDeck {
  id: DeckId
  ctx: AudioContext
  source: AudioBufferSourceNode | null
  buffer: AudioBuffer | null
  eq: EQNodes
  gain: GainNode
  crossfaderGain: GainNode
  /** Last requested volume and EQ, applied to the nodes according to the mixer mode */
  volume: number
  eqLevels: EQState
  isPlaying: boolean
  startedAt: number
  pausedAt: number
  cuePoint: number
  sink: SinkStatus
  sinkQueue: Promise<void>
}

export function createDeck(id: DeckId): AudioDeck {
  const ctx = new AudioContext()
  const eq = createEQ(ctx)
  const gain = ctx.createGain()
  const crossfaderGain = ctx.createGain()

  eq.hi.connect(gain)
  gain.connect(crossfaderGain)
  crossfaderGain.connect(ctx.destination)

  return {
    id,
    ctx,
    source: null,
    buffer: null,
    eq,
    gain,
    crossfaderGain,
    volume: 0.8,
    eqLevels: createDefaultEQ(),
    isPlaying: false,
    startedAt: 0,
    pausedAt: 0,
    cuePoint: 0,
    sink: createDefaultSinkStatus(),
    sinkQueue: Promise.resolve(),
  }
}

export function loadBuffer(deck: AudioDeck, buffer: AudioBuffer): void {
  if (deck.isPlaying) {
    stopDeck(deck)
  }
  deck.buffer = buffer
  deck.pausedAt = 0
  deck.startedAt = 0
  deck.cuePoint = 0
}

export function playDeck(deck: AudioDeck): void {
  if (!deck.buffer || deck.isPlaying) {
    return
  }

  const { ctx } = deck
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

export function pauseDeck(deck: AudioDeck): void {
  if (!deck.isPlaying || !deck.source) {
    return
  }

  deck.pausedAt = deck.ctx.currentTime - deck.startedAt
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

export function getDeckPosition(deck: AudioDeck): number {
  if (!deck.buffer) {
    return 0
  }
  const position = deck.isPlaying ? deck.ctx.currentTime - deck.startedAt : deck.pausedAt
  return clamp(position, 0, deck.buffer.duration)
}

export function cueDeck(deck: AudioDeck): void {
  if (!deck.buffer) {
    return
  }
  const next = resolveCue({
    isPlaying: deck.isPlaying,
    position: getDeckPosition(deck),
    cuePoint: deck.cuePoint,
  })
  if (next.pause) {
    pauseDeck(deck)
  }
  deck.cuePoint = next.cuePoint
  deck.pausedAt = next.position
}

export function applyDeckMix(deck: AudioDeck, mix: DeckMix): void {
  deck.gain.gain.value = mix.volume
  deck.crossfaderGain.gain.value = mix.crossfader
  setEQGain(deck.eq, EQBand.Hi, mix.eq[EQBand.Hi])
  setEQGain(deck.eq, EQBand.Mid, mix.eq[EQBand.Mid])
  setEQGain(deck.eq, EQBand.Low, mix.eq[EQBand.Low])
}
