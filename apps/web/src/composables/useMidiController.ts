import type { DeckId, EQBand, MidiAction } from '@microdecks/core'

import { eventBus } from '@microdecks/core'
import { xoneK3 } from '@microdecks/mappings'
import { autoDetectAndConnect, initMIDI } from '@microdecks/midi'
import { ref } from 'vue'

import { useAudioEngine } from './useAudioEngine'
import { useBrowser } from './useBrowser'

const connected = ref<boolean>(false)
const deviceName = ref<string | null>(null)

const EQ_ACTIONS = new Map<MidiAction, EQBand>([
  ['eq:hi', 'hi'],
  ['eq:mid', 'mid'],
  ['eq:low', 'low'],
])

export function useMidiController() {
  const { togglePlay, updateVolume, updateCrossfader, updateEQ, deckA, deckB, loadFile } =
    useAudioEngine()
  const { getFile, selectedIndex, scrollSelection, files } = useBrowser()

  function getDeckEQ(deckId: DeckId) {
    return deckId === 'A' ? deckA.eq : deckB.eq
  }

  async function setupMidi(): Promise<void> {
    try {
      await initMIDI()
      const found = autoDetectAndConnect(xoneK3)
      if (found) {
        connected.value = true
      }
    } catch {
      console.warn('WebMIDI not available')
    }
  }

  function bindEvents(): void {
    eventBus.on('midi:connected', (name) => {
      deviceName.value = name
      connected.value = true
    })

    eventBus.on('midi:note-on', ({ action, deckId }) => {
      if (action === 'transport:play' && deckId) {
        togglePlay(deckId)
      }

      if (action === 'browser:load' && deckId && files.value.length > 0) {
        getFile(selectedIndex.value).then((file) => loadFile(deckId, file))
      }
    })

    eventBus.on('midi:cc', ({ action, value, deckId }) => {
      if (action === 'mixer:crossfader') {
        updateCrossfader(value)
      }

      if (action === 'mixer:volume' && deckId) {
        updateVolume(deckId, value)
      }

      const eqBand = EQ_ACTIONS.get(action)
      if (eqBand && deckId) {
        const currentEQ = getDeckEQ(deckId)
        updateEQ(deckId, { ...currentEQ, [eqBand]: value })
      }

      if (action === 'browser:scroll') {
        scrollSelection(value > 0.5 ? 1 : -1)
      }
    })
  }

  return {
    connected,
    deviceName,
    setupMidi,
    bindEvents,
  }
}
