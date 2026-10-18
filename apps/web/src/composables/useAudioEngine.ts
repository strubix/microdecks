import type { AudioEngine, OutputRouting, SinkStatus } from '@microdecks/audio'
import type { DeckState, EQState } from '@microdecks/core'

import {
  setDeckOutput as applyDeckOutput,
  setMainOutput as applyMainOutput,
  setMixerMode as applyMixerMode,
  setOutputRouting as applyOutputRouting,
  createAudioEngine,
  createDefaultSinkStatus,
  cue as cueDeck,
  isDeckPlaying,
  isOutputSelectionSupported,
  loadTrack,
  pause,
  play,
  setCrossfader,
  setEQ,
  setVolume,
} from '@microdecks/audio'
import { DeckId, MixerMode, TransportState, createDefaultDeckState } from '@microdecks/core'
import { reactive, ref, shallowRef } from 'vue'

const engine = shallowRef<AudioEngine | null>(null)

const deckA: DeckState = reactive(createDefaultDeckState(DeckId.A))
const deckB: DeckState = reactive(createDefaultDeckState(DeckId.B))
const crossfader = ref<number>(0.5)
const mixerMode = ref<MixerMode>(MixerMode.Internal)
const outputStatus = reactive<Record<DeckId, SinkStatus>>({
  [DeckId.A]: createDefaultSinkStatus(),
  [DeckId.B]: createDefaultSinkStatus(),
})
const outputSelectionSupported = isOutputSelectionSupported()

function getEngine(): AudioEngine {
  if (!engine.value) {
    engine.value = createAudioEngine({
      onSinkStatus: (deckId, status) => {
        outputStatus[deckId] = status
      },
    })
  }
  return engine.value
}

function getDeckState(deckId: DeckId): DeckState {
  return deckId === DeckId.A ? deckA : deckB
}

function isInternal(): boolean {
  return mixerMode.value === MixerMode.Internal
}

export function useAudioEngine() {
  async function loadFile(deckId: DeckId, file: File): Promise<void> {
    const eng = getEngine()
    await loadTrack(eng, deckId, file)
    const deck = getDeckState(deckId)
    deck.trackName = file.name
    deck.transport = TransportState.Paused
  }

  function togglePlay(deckId: DeckId): void {
    const eng = getEngine()
    const deck = getDeckState(deckId)

    if (deck.transport === TransportState.Playing) {
      pause(eng, deckId)
      deck.transport = TransportState.Paused
    } else {
      play(eng, deckId)
      deck.transport = TransportState.Playing
    }
  }

  function cue(deckId: DeckId): void {
    const eng = getEngine()
    const deck = getDeckState(deckId)
    if (!deck.trackName) {
      return
    }
    cueDeck(eng, deckId)
    deck.transport = isDeckPlaying(eng, deckId) ? TransportState.Playing : TransportState.Paused
  }

  // In External mode the hardware mixes: the UI mirrors the faders, the audio stays flat
  function updateVolume(deckId: DeckId, value: number): void {
    getDeckState(deckId).volume = value
    if (isInternal()) {
      setVolume(getEngine(), deckId, value)
    }
  }

  function updateCrossfader(value: number): void {
    crossfader.value = value
    if (isInternal()) {
      setCrossfader(getEngine(), value)
    }
  }

  function updateEQ(deckId: DeckId, eq: EQState): void {
    getDeckState(deckId).eq = { ...eq }
    if (isInternal()) {
      setEQ(getEngine(), deckId, eq)
    }
  }

  async function setMixerMode(mode: MixerMode): Promise<void> {
    const eng = getEngine()
    mixerMode.value = mode
    if (mode === MixerMode.Internal) {
      for (const deck of [deckA, deckB]) {
        setVolume(eng, deck.id, deck.volume)
        setEQ(eng, deck.id, deck.eq)
      }
      setCrossfader(eng, crossfader.value)
    }
    await applyMixerMode(eng, mode)
  }

  function setDeckOutput(deckId: DeckId, sinkId: string): Promise<void> {
    return applyDeckOutput(getEngine(), deckId, sinkId)
  }

  function setMainOutput(sinkId: string): Promise<void> {
    return applyMainOutput(getEngine(), sinkId)
  }

  function setOutputRouting(routing: OutputRouting): Promise<void> {
    return applyOutputRouting(getEngine(), routing)
  }

  return {
    deckA,
    deckB,
    crossfader,
    mixerMode,
    outputStatus,
    outputSelectionSupported,
    loadFile,
    togglePlay,
    cue,
    updateVolume,
    updateCrossfader,
    updateEQ,
    setMixerMode,
    setDeckOutput,
    setMainOutput,
    setOutputRouting,
  }
}
