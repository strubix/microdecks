import type { MidiDeviceMapping } from '@microdecks/core'

import { AppEvent, eventBus } from '@microdecks/core'

import { decodeMessage, matchMapping } from './decode'

export interface MidiInputInfo {
  id: string
  name: string
  /** Name of the mapping bound to this input, null when no mapping matches */
  mappingName: string | null
  /** True for an unmapped input opened listen-only by the monitor */
  listening: boolean
}

interface Binding {
  input: MIDIInput
  name: string
  mapping: MidiDeviceMapping
}

let midiAccess: MIDIAccess | null = null
let mappings: readonly MidiDeviceMapping[] = []
const bindings = new Map<string, Binding>()
// A device exposing several matching ports (Xone:96 USB 1 and 2) is decoded from one port only:
// the last port that sent a message keeps the mapping, another port takes over after a silence
const CLAIM_TIMEOUT_MS = 2000
const claimedPorts = new Map<string, { id: string; at: number }>()
const inputsListeners = new Set<() => void>()
// Unmapped inputs opened listen-only (raw messages, no decoding), off by default
let listenUnmapped = false
const unmappedInputs = new Map<string, MIDIInput>()

export async function initMIDI(deviceMappings: readonly MidiDeviceMapping[]): Promise<void> {
  const access = await navigator.requestMIDIAccess({ sysex: false })
  attachMIDIAccess(access, deviceMappings)
}

export function attachMIDIAccess(
  access: MIDIAccess,
  deviceMappings: readonly MidiDeviceMapping[],
): void {
  disposeMIDI()
  midiAccess = access
  mappings = deviceMappings
  midiAccess.onstatechange = handleStateChange
  for (const input of midiAccess.inputs.values()) {
    if (input.state === 'connected') {
      bindInput(input)
    }
  }
  notifyInputsChanged()
}

export function disposeMIDI(): void {
  for (const id of [...bindings.keys()]) {
    unbindInput(id, false)
  }
  listenUnmapped = false
  for (const id of [...unmappedInputs.keys()]) {
    releaseUnmapped(id)
  }
  if (midiAccess) {
    midiAccess.onstatechange = null
    midiAccess = null
  }
  mappings = []
  notifyInputsChanged()
}

/** Called whenever a port appears, disappears or gets bound. Returns an unsubscribe function */
export function onInputsChanged(callback: () => void): () => void {
  inputsListeners.add(callback)
  return () => inputsListeners.delete(callback)
}

function notifyInputsChanged(): void {
  for (const callback of inputsListeners) {
    callback()
  }
}

export function listInputs(): MidiInputInfo[] {
  if (!midiAccess) {
    return []
  }
  return Array.from(midiAccess.inputs.values())
    .filter((input) => input.state === 'connected')
    .map((input) => ({
      id: input.id,
      name: input.name ?? 'Unknown device',
      mappingName: bindings.get(input.id)?.mapping.name ?? null,
      listening: unmappedInputs.has(input.id),
    }))
}

/** Opens (or releases) every unmapped input in listen-only mode */
export function setListenUnmapped(enabled: boolean): void {
  listenUnmapped = enabled
  if (midiAccess && enabled) {
    for (const input of midiAccess.inputs.values()) {
      if (input.state === 'connected') {
        listenToUnmapped(input)
      }
    }
  } else {
    for (const id of [...unmappedInputs.keys()]) {
      releaseUnmapped(id)
    }
  }
  notifyInputsChanged()
}

function listenToUnmapped(input: MIDIInput): void {
  if (bindings.has(input.id) || unmappedInputs.has(input.id)) {
    return
  }
  const device = input.name ?? 'Unknown device'
  unmappedInputs.set(input.id, input)
  input.onmidimessage = (event) => {
    if (event.data && event.data.length > 0) {
      const [status, data1 = 0, data2 = 0] = event.data
      eventBus.emit(AppEvent.MidiRawMessage, { device, status, data1, data2 })
    }
  }
}

function releaseUnmapped(id: string): void {
  const input = unmappedInputs.get(id)
  if (!input) {
    return
  }
  unmappedInputs.delete(id)
  input.onmidimessage = null
  // Assigning onmidimessage opened the port implicitly, close it so Windows frees it
  input.close().catch(() => {})
}

function bindInput(input: MIDIInput): void {
  if (bindings.has(input.id)) {
    return
  }
  const name = input.name ?? 'Unknown device'
  const mapping = matchMapping(mappings, name)
  if (!mapping) {
    return
  }

  const binding: Binding = { input, name, mapping }
  bindings.set(input.id, binding)
  input.onmidimessage = (event) => handleMessage(binding, event)
  eventBus.emit(AppEvent.MidiConnected, name)
  eventBus.emit(AppEvent.MidiMappingLoaded, mapping.name)
}

function unbindInput(id: string, notify: boolean): void {
  const binding = bindings.get(id)
  if (!binding) {
    return
  }
  binding.input.onmidimessage = null
  bindings.delete(id)
  if (claimedPorts.get(binding.mapping.name)?.id === id) {
    claimedPorts.delete(binding.mapping.name)
  }
  if (notify) {
    eventBus.emit(AppEvent.MidiDisconnected, binding.name)
  }
}

function handleStateChange(event: MIDIConnectionEvent): void {
  const port = event.port
  if (!port || port.type !== 'input') {
    return
  }
  if (port.state === 'connected') {
    bindInput(port as MIDIInput)
    if (listenUnmapped) {
      listenToUnmapped(port as MIDIInput)
    }
  } else {
    unbindInput(port.id, true)
    releaseUnmapped(port.id)
  }
  notifyInputsChanged()
}

function handleMessage(binding: Binding, event: MIDIMessageEvent): void {
  if (!event.data || event.data.length === 0) {
    return
  }
  const [status, data1 = 0, data2 = 0] = event.data
  eventBus.emit(AppEvent.MidiRawMessage, { device: binding.name, status, data1, data2 })

  const id = binding.input.id
  const claim = claimedPorts.get(binding.mapping.name)
  if (claim && claim.id !== id && event.timeStamp - claim.at < CLAIM_TIMEOUT_MS) {
    return
  }
  claimedPorts.set(binding.mapping.name, { id, at: event.timeStamp })

  const decoded = decodeMessage(binding.mapping.controls, status, data1, data2)
  if (decoded?.kind === 'cc') {
    eventBus.emit(AppEvent.MidiCC, decoded.event)
  } else if (decoded?.kind === 'press') {
    eventBus.emit(AppEvent.MidiNoteOn, decoded.event)
  }
}
