import type { EQState } from '@microdecks/core'
import type { AudioDeck } from './deck'

import { DeckId, clamp } from '@microdecks/core'
import { decodeAiff, isAiff } from './aiff'
import {
  createDeck,
  loadBuffer,
  pauseDeck,
  playDeck,
  setDeckEQ,
  setDeckVolume,
  stopDeck,
} from './deck'

export interface AudioEngine {
  ctx: AudioContext
  deckA: AudioDeck
  deckB: AudioDeck
  crossfaderValue: number
  crossfaderGainA: GainNode
  crossfaderGainB: GainNode
  master: GainNode
}

export function createAudioEngine(): AudioEngine {
  const ctx = new AudioContext()

  const deckA = createDeck(ctx, DeckId.A)
  const deckB = createDeck(ctx, DeckId.B)

  const crossfaderGainA = ctx.createGain()
  const crossfaderGainB = ctx.createGain()
  const master = ctx.createGain()

  deckA.gain.connect(crossfaderGainA)
  deckB.gain.connect(crossfaderGainB)

  crossfaderGainA.connect(master)
  crossfaderGainB.connect(master)

  master.connect(ctx.destination)

  return {
    ctx,
    deckA,
    deckB,
    crossfaderValue: 0.5,
    crossfaderGainA,
    crossfaderGainB,
    master,
  }
}

function getDeck(engine: AudioEngine, deckId: DeckId): AudioDeck {
  return deckId === 'A' ? engine.deckA : engine.deckB
}

export async function loadTrack(engine: AudioEngine, deckId: DeckId, file: File): Promise<void> {
  if (engine.ctx.state === 'suspended') {
    await engine.ctx.resume()
  }

  const arrayBuffer = await file.arrayBuffer()
  const audioBuffer = isAiff(arrayBuffer)
    ? decodeAiff(engine.ctx, arrayBuffer)
    : await engine.ctx.decodeAudioData(arrayBuffer)
  const deck = getDeck(engine, deckId)
  loadBuffer(deck, audioBuffer)
}

export function play(engine: AudioEngine, deckId: DeckId): void {
  const deck = getDeck(engine, deckId)
  playDeck(engine.ctx, deck)
}

export function pause(engine: AudioEngine, deckId: DeckId): void {
  const deck = getDeck(engine, deckId)
  pauseDeck(engine.ctx, deck)
}

export function stop(engine: AudioEngine, deckId: DeckId): void {
  const deck = getDeck(engine, deckId)
  stopDeck(deck)
}

export function setVolume(engine: AudioEngine, deckId: DeckId, volume: number): void {
  const deck = getDeck(engine, deckId)
  setDeckVolume(deck, clamp(volume, 0, 1))
}

export function setCrossfader(engine: AudioEngine, value: number): void {
  const v = clamp(value, 0, 1)
  engine.crossfaderValue = v
  engine.crossfaderGainA.gain.value = Math.cos((v * Math.PI) / 2)
  engine.crossfaderGainB.gain.value = Math.sin((v * Math.PI) / 2)
}

export function setEQ(engine: AudioEngine, deckId: DeckId, eq: EQState): void {
  const deck = getDeck(engine, deckId)
  setDeckEQ(deck, eq)
}
