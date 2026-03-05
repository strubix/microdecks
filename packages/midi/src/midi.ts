import type { MidiControlMapping, MidiDeviceMapping } from '@microdecks/core'

import { eventBus, midiToNormalized } from '@microdecks/core'

let midiAccess: MIDIAccess | null = null
let activeInput: MIDIInput | null = null
let activeMapping: MidiDeviceMapping | null = null

export async function initMIDI(): Promise<MIDIAccess> {
  midiAccess = await navigator.requestMIDIAccess({ sysex: false })
  return midiAccess
}

export function listDevices(): MIDIInput[] {
  if (!midiAccess) {
    return []
  }
  return Array.from(midiAccess.inputs.values())
}

export function connectDevice(input: MIDIInput): void {
  if (activeInput) {
    activeInput.onmidimessage = null
  }

  activeInput = input
  activeInput.onmidimessage = handleMidiMessage
  eventBus.emit('midi:connected', input.name ?? 'Unknown device')
}

export function bindMapping(mapping: MidiDeviceMapping): void {
  activeMapping = mapping
  eventBus.emit('midi:mapping-loaded', mapping.name)
}

export function autoDetectAndConnect(mapping: MidiDeviceMapping): boolean {
  const devices = listDevices()
  const vendorLower = mapping.vendor.toLowerCase()
  const match = devices.find((d) => d.name?.toLowerCase().includes(vendorLower))

  if (match) {
    connectDevice(match)
    bindMapping(mapping)
    return true
  }

  return false
}

function findControl(
  controls: readonly MidiControlMapping[],
  channel: number,
  messageType: number,
  data1: number,
): MidiControlMapping | undefined {
  const isCC = messageType === 0xb0
  const isNote = messageType === 0x90 || messageType === 0x80

  return controls.find((c) => {
    if (c.channel !== channel) {
      return false
    }
    if (isCC && c.type === 'cc' && c.cc === data1) {
      return true
    }
    if (isNote && c.type === 'note' && c.note === data1) {
      return true
    }
    return false
  })
}

function handleMidiMessage(event: MIDIMessageEvent): void {
  if (!activeMapping || !event.data) {
    return
  }

  const [status, data1, data2] = event.data
  const channel = status & 0x0f
  const messageType = status & 0xf0

  const control = findControl(activeMapping.controls, channel, messageType, data1)

  if (!control) {
    return
  }

  if (messageType === 0xb0) {
    eventBus.emit('midi:cc', {
      action: control.action,
      value: midiToNormalized(data2),
      deckId: control.deckId,
    })
  }

  if (messageType === 0x90 && data2 > 0) {
    eventBus.emit('midi:note-on', {
      action: control.action,
      deckId: control.deckId,
    })
  }
}

export function disconnect(): void {
  if (activeInput) {
    activeInput.onmidimessage = null
    activeInput = null
  }
  activeMapping = null
}
