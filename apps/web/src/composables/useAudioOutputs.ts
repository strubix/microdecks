import type { OutputRouting } from '@microdecks/audio'

import { createDefaultRouting } from '@microdecks/audio'
import { DeckId, MixerMode } from '@microdecks/core'
import { reactive, ref, watch } from 'vue'

import { useAudioEngine } from './useAudioEngine'

export interface AudioOutputDevice {
  id: string
  label: string
}

const MODE_KEY = 'microdecks:mixer-mode'
const ROUTING_KEY = 'microdecks:output-routing'
// Chrome aliases, the '' option already stands for the default device
const ALIAS_IDS = new Set(['default', 'communications'])

const devices = ref<AudioOutputDevice[]>([])
const defaultLabel = ref('System default')
const labelsHidden = ref(false)
/** Without media permission the browser may hide device IDs, so presence cannot be checked */
const idsHidden = ref(false)
const permissionError = ref<string | null>(null)
/** The user's saved choices, which may point to devices that are currently unplugged */
const preferences = reactive<OutputRouting>(createDefaultRouting())
let initialized = false

function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function writeStorage(key: string, value: string): void {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Storage unavailable (private mode, quota): settings just won't persist
  }
}

function loadMode(): MixerMode {
  const saved = readStorage(MODE_KEY)
  return saved === MixerMode.External ? MixerMode.External : MixerMode.Internal
}

function loadRouting(): OutputRouting {
  const routing = createDefaultRouting()
  try {
    const saved = JSON.parse(readStorage(ROUTING_KEY) ?? '{}')
    if (typeof saved.main === 'string') {
      routing.main = saved.main
    }
    for (const deckId of [DeckId.A, DeckId.B]) {
      if (typeof saved.decks?.[deckId] === 'string') {
        routing.decks[deckId] = saved.decks[deckId]
      }
    }
  } catch {
    // Corrupt value: keep the defaults
  }
  return routing
}

function saveRouting(): void {
  writeStorage(ROUTING_KEY, JSON.stringify(preferences))
}

function isMissing(sinkId: string): boolean {
  return sinkId !== '' && !idsHidden.value && !devices.value.some((d) => d.id === sinkId)
}

function effectiveSink(sinkId: string): string {
  return isMissing(sinkId) ? '' : sinkId
}

function describeError(err: unknown): string {
  if (err instanceof Error) {
    if (err.name === 'NotAllowedError') {
      return 'Permission denied, device names stay hidden'
    }
    if (err.name === 'NotFoundError') {
      return 'No audio input found to request the permission'
    }
    return err.message || err.name
  }
  return String(err)
}

export function useAudioOutputs() {
  const { mixerMode, setMixerMode, setOutputRouting } = useAudioEngine()

  async function refreshDevices(): Promise<void> {
    if (!navigator.mediaDevices?.enumerateDevices) {
      return
    }
    const outputs = (await navigator.mediaDevices.enumerateDevices()).filter(
      (d) => d.kind === 'audiooutput',
    )
    const systemDefault = outputs.find((d) => d.deviceId === 'default')
    defaultLabel.value = systemDefault?.label || 'System default'
    labelsHidden.value = outputs.length === 0 || outputs.some((d) => !d.label)
    idsHidden.value = outputs.some((d) => !d.deviceId)
    devices.value = outputs
      .filter((d) => d.deviceId && !ALIAS_IDS.has(d.deviceId))
      .map((d, i) => ({ id: d.deviceId, label: d.label || `Output ${i + 1}` }))
  }

  function applyRouting(): Promise<void> {
    return setOutputRouting({
      main: effectiveSink(preferences.main),
      decks: {
        [DeckId.A]: effectiveSink(preferences.decks[DeckId.A]),
        [DeckId.B]: effectiveSink(preferences.decks[DeckId.B]),
      },
    })
  }

  async function onDeviceChange(): Promise<void> {
    try {
      await refreshDevices()
      await applyRouting()
    } catch (err) {
      console.warn('Audio output refresh failed', err)
    }
  }

  async function initOutputs(): Promise<void> {
    if (initialized) {
      return
    }
    initialized = true
    Object.assign(preferences, loadRouting())
    watch(mixerMode, (mode) => writeStorage(MODE_KEY, mode))
    navigator.mediaDevices?.addEventListener('devicechange', onDeviceChange)
    try {
      await refreshDevices()
    } catch (err) {
      console.warn('Audio output enumeration failed', err)
    }
    // Mode first: the routing is still all default, so only one device switch happens
    await setMixerMode(loadMode())
    await applyRouting()
  }

  async function selectMixerMode(mode: MixerMode): Promise<void> {
    await setMixerMode(mode)
  }

  async function selectMainOutput(sinkId: string): Promise<void> {
    preferences.main = sinkId
    saveRouting()
    await applyRouting()
  }

  async function selectDeckOutput(deckId: DeckId, sinkId: string): Promise<void> {
    preferences.decks[deckId] = sinkId
    saveRouting()
    await applyRouting()
  }

  // Chrome only exposes device labels once a media permission is granted
  async function revealDeviceNames(): Promise<void> {
    permissionError.value = null
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      for (const track of stream.getTracks()) {
        track.stop()
      }
    } catch (err) {
      permissionError.value = describeError(err)
      return
    }
    await onDeviceChange()
  }

  return {
    devices,
    defaultLabel,
    labelsHidden,
    idsHidden,
    permissionError,
    preferences,
    isMissing,
    initOutputs,
    selectMixerMode,
    selectMainOutput,
    selectDeckOutput,
    revealDeviceNames,
  }
}
