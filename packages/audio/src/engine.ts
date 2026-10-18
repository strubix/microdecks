import type { EQState } from '@microdecks/core'
import type { AudioDeck } from './deck'
import type { OutputRouting } from './mixer'
import type { SinkStatus } from './sink'

import { DeckId, MixerMode, clamp } from '@microdecks/core'
import { decodeAiff, isAiff } from './aiff'
import {
  applyDeckMix,
  createDeck,
  cueDeck,
  loadBuffer,
  pauseDeck,
  playDeck,
  stopDeck,
} from './deck'
import { createDefaultRouting, resolveDeckMix, resolveDeckSink } from './mixer'
import { describeSinkError, setContextSink } from './sink'

export interface AudioEngine {
  deckA: AudioDeck
  deckB: AudioDeck
  mode: MixerMode
  crossfaderValue: number
  routing: OutputRouting
  onSinkStatus: ((deckId: DeckId, status: SinkStatus) => void) | null
}

export interface AudioEngineOptions {
  onSinkStatus?: (deckId: DeckId, status: SinkStatus) => void
}

// Each deck owns its AudioContext so it can play to its own device through setSinkId.
// The two contexts run on independent clocks: future beat sync must not compare their
// currentTime values directly and will have to compensate for drift.
export function createAudioEngine(options: AudioEngineOptions = {}): AudioEngine {
  const engine: AudioEngine = {
    deckA: createDeck(DeckId.A),
    deckB: createDeck(DeckId.B),
    mode: MixerMode.Internal,
    crossfaderValue: 0.5,
    routing: createDefaultRouting(),
    onSinkStatus: options.onSinkStatus ?? null,
  }

  for (const deck of getDecks(engine)) {
    applyMix(engine, deck)
    // Fired by Chrome when the output device fails (e.g. unplugged)
    deck.ctx.addEventListener('error', () => {
      updateSink(engine, deck, { ...deck.sink, error: 'Output device error' })
      void syncDeckSink(engine, deck)
    })
  }

  return engine
}

function getDeck(engine: AudioEngine, deckId: DeckId): AudioDeck {
  return deckId === DeckId.A ? engine.deckA : engine.deckB
}

function getDecks(engine: AudioEngine): AudioDeck[] {
  return [engine.deckA, engine.deckB]
}

function applyMix(engine: AudioEngine, deck: AudioDeck): void {
  const mix = resolveDeckMix(engine.mode, deck.id, {
    volume: deck.volume,
    eq: deck.eqLevels,
    crossfader: engine.crossfaderValue,
  })
  applyDeckMix(deck, mix)
}

function updateSink(engine: AudioEngine, deck: AudioDeck, status: SinkStatus): void {
  deck.sink = status
  engine.onSinkStatus?.(deck.id, { ...status })
}

function syncDeckSink(engine: AudioEngine, deck: AudioDeck): Promise<void> {
  // Queued per deck so rapid changes apply in order; the target is read when the job runs
  deck.sinkQueue = deck.sinkQueue.then(async () => {
    const target = resolveDeckSink(engine.mode, deck.id, engine.routing)
    if (deck.sink.requested === target && deck.sink.active === target && !deck.sink.error) {
      return
    }
    try {
      await setContextSink(deck.ctx, target)
      updateSink(engine, deck, { requested: target, active: target, error: null })
    } catch (err) {
      if (target !== '') {
        await setContextSink(deck.ctx, '').catch(() => undefined)
      }
      updateSink(engine, deck, { requested: target, active: '', error: describeSinkError(err) })
    }
  })
  return deck.sinkQueue
}

/** Re-applies the routing, retrying devices that previously failed */
export async function refreshOutputs(engine: AudioEngine): Promise<void> {
  await Promise.all(getDecks(engine).map((deck) => syncDeckSink(engine, deck)))
}

export async function setMixerMode(engine: AudioEngine, mode: MixerMode): Promise<void> {
  engine.mode = mode
  for (const deck of getDecks(engine)) {
    applyMix(engine, deck)
  }
  await refreshOutputs(engine)
}

export async function setDeckOutput(
  engine: AudioEngine,
  deckId: DeckId,
  sinkId: string,
): Promise<void> {
  engine.routing.decks[deckId] = sinkId
  await refreshOutputs(engine)
}

export async function setMainOutput(engine: AudioEngine, sinkId: string): Promise<void> {
  engine.routing.main = sinkId
  await refreshOutputs(engine)
}

export async function setOutputRouting(engine: AudioEngine, routing: OutputRouting): Promise<void> {
  engine.routing = { main: routing.main, decks: { ...routing.decks } }
  await refreshOutputs(engine)
}

export function getOutputStatus(engine: AudioEngine, deckId: DeckId): SinkStatus {
  return { ...getDeck(engine, deckId).sink }
}

export async function loadTrack(engine: AudioEngine, deckId: DeckId, file: File): Promise<void> {
  const deck = getDeck(engine, deckId)
  if (deck.ctx.state === 'suspended') {
    await deck.ctx.resume()
  }

  const arrayBuffer = await file.arrayBuffer()
  const audioBuffer = isAiff(arrayBuffer)
    ? decodeAiff(deck.ctx, arrayBuffer)
    : await deck.ctx.decodeAudioData(arrayBuffer)
  loadBuffer(deck, audioBuffer)
}

export function play(engine: AudioEngine, deckId: DeckId): void {
  const deck = getDeck(engine, deckId)
  if (deck.ctx.state === 'suspended') {
    void deck.ctx.resume()
  }
  playDeck(deck)
}

export function pause(engine: AudioEngine, deckId: DeckId): void {
  pauseDeck(getDeck(engine, deckId))
}

export function stop(engine: AudioEngine, deckId: DeckId): void {
  stopDeck(getDeck(engine, deckId))
}

export function cue(engine: AudioEngine, deckId: DeckId): void {
  cueDeck(getDeck(engine, deckId))
}

export function isDeckPlaying(engine: AudioEngine, deckId: DeckId): boolean {
  return getDeck(engine, deckId).isPlaying
}

export function setVolume(engine: AudioEngine, deckId: DeckId, volume: number): void {
  const deck = getDeck(engine, deckId)
  deck.volume = clamp(volume, 0, 1)
  applyMix(engine, deck)
}

export function setCrossfader(engine: AudioEngine, value: number): void {
  engine.crossfaderValue = clamp(value, 0, 1)
  for (const deck of getDecks(engine)) {
    applyMix(engine, deck)
  }
}

export function setEQ(engine: AudioEngine, deckId: DeckId, eq: EQState): void {
  const deck = getDeck(engine, deckId)
  deck.eqLevels = { ...eq }
  applyMix(engine, deck)
}
