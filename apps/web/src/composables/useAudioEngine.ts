import type { AudioEngine } from '@microdecks/audio'
import type { DeckId, DeckState, EQState } from '@microdecks/core'

import {
  createAudioEngine,
  loadTrack,
  pause,
  play,
  setCrossfader,
  setEQ,
  setVolume,
} from '@microdecks/audio'
import { createDefaultDeckState } from '@microdecks/core'
import { reactive, ref, shallowRef } from 'vue'

const engine = shallowRef<AudioEngine | null>(null)

const deckA: DeckState = reactive(createDefaultDeckState('A'))
const deckB: DeckState = reactive(createDefaultDeckState('B'))
const crossfader = ref<number>(0.5)

function getEngine(): AudioEngine {
  if (!engine.value) {
    engine.value = createAudioEngine()
  }
  return engine.value
}

function getDeckState(deckId: DeckId): DeckState {
  return deckId === 'A' ? deckA : deckB
}

export function useAudioEngine() {
  async function loadFile(deckId: DeckId, file: File): Promise<void> {
    const eng = getEngine()
    await loadTrack(eng, deckId, file)
    const deck = getDeckState(deckId)
    deck.trackName = file.name
    deck.transport = 'paused'
  }

  function togglePlay(deckId: DeckId): void {
    const eng = getEngine()
    const deck = getDeckState(deckId)

    if (deck.transport === 'playing') {
      pause(eng, deckId)
      deck.transport = 'paused'
    } else {
      play(eng, deckId)
      deck.transport = 'playing'
    }
  }

  function updateVolume(deckId: DeckId, value: number): void {
    const eng = getEngine()
    setVolume(eng, deckId, value)
    getDeckState(deckId).volume = value
  }

  function updateCrossfader(value: number): void {
    const eng = getEngine()
    setCrossfader(eng, value)
    crossfader.value = value
  }

  function updateEQ(deckId: DeckId, eq: EQState): void {
    const eng = getEngine()
    setEQ(eng, deckId, eq)
    getDeckState(deckId).eq = { ...eq }
  }

  return {
    deckA,
    deckB,
    crossfader,
    loadFile,
    togglePlay,
    updateVolume,
    updateCrossfader,
    updateEQ,
  }
}
