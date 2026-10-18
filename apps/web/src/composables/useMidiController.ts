import type { EQBand } from '@microdecks/core'
import type { MidiInputInfo } from '@microdecks/midi'

import { AppEvent, DeckId, EQBand as EQBandEnum, MidiAction, eventBus } from '@microdecks/core'
import { allMappings } from '@microdecks/mappings'
import { initMIDI, listInputs, onInputsChanged, setListenUnmapped } from '@microdecks/midi'
import { computed, shallowRef } from 'vue'

import { useAudioEngine } from './useAudioEngine'
import { useBrowser } from './useBrowser'

const inputs = shallowRef<MidiInputInfo[]>([])
const devices = computed(() => inputs.value.filter((input) => input.mappingName !== null))
const connected = computed(() => devices.value.length > 0)
let inputsSubscribed = false

const EQ_ACTIONS = new Map<MidiAction, EQBand>([
  [MidiAction.EqHi, EQBandEnum.Hi],
  [MidiAction.EqMid, EQBandEnum.Mid],
  [MidiAction.EqLow, EQBandEnum.Low],
])

export function useMidiController() {
  const { togglePlay, cue, updateVolume, updateCrossfader, updateEQ, deckA, deckB, loadFile } =
    useAudioEngine()
  const { getFile, selectedIndex, scrollSelection, files } = useBrowser()

  function getDeckEQ(deckId: DeckId) {
    return deckId === DeckId.A ? deckA.eq : deckB.eq
  }

  async function setupMidi(): Promise<void> {
    if (!inputsSubscribed) {
      inputsSubscribed = true
      onInputsChanged(() => {
        inputs.value = listInputs()
      })
    }
    try {
      await initMIDI(allMappings)
    } catch {
      console.warn('WebMIDI not available')
    }
  }

  function bindEvents(): void {
    eventBus.on(AppEvent.MidiNoteOn, ({ action, deckId }) => {
      if (action === MidiAction.TransportPlay && deckId) {
        togglePlay(deckId)
      }

      if (action === MidiAction.TransportCue && deckId) {
        cue(deckId)
      }

      if (action === MidiAction.BrowserLoad && deckId && files.value.length > 0) {
        getFile(selectedIndex.value).then((file) => loadFile(deckId, file))
      }
    })

    eventBus.on(AppEvent.MidiCC, ({ action, value, deckId, delta }) => {
      if (action === MidiAction.MixerCrossfader) {
        updateCrossfader(value)
      }

      if (action === MidiAction.MixerVolume && deckId) {
        updateVolume(deckId, value)
      }

      const eqBand = EQ_ACTIONS.get(action)
      if (eqBand && deckId) {
        const currentEQ = getDeckEQ(deckId)
        updateEQ(deckId, { ...currentEQ, [eqBand]: value })
      }

      if (action === MidiAction.BrowserScroll) {
        scrollSelection(delta ?? (value > 0.5 ? 1 : -1))
      }
    })
  }

  return {
    inputs,
    devices,
    connected,
    setListenUnmapped,
    setupMidi,
    bindEvents,
  }
}
