import type { MidiControlMapping, MidiDeviceMapping } from '@microdecks/core'

import { AppEvent, MidiAction, MidiMappingType, MidiMessageType, eventBus, midiToNormalized } from '@microdecks/core'

let midiAccess: MIDIAccess | null = null
let activeInput: MIDIInput | null = null
let activeMapping: MidiDeviceMapping | null = null

const BUTTON_ACTIONS = new Set<MidiAction>([
  MidiAction.TransportPlay,
  MidiAction.BrowserLoad,
])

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
  eventBus.emit(AppEvent.MidiConnected, input.name ?? 'Unknown device')
}

export function bindMapping(mapping: MidiDeviceMapping): void {
  activeMapping = mapping
  eventBus.emit(AppEvent.MidiMappingLoaded, mapping.name)
}

export function autoDetectAndConnect(mapping: MidiDeviceMapping): boolean {
  const devices = listDevices()
  console.log('[MIDI] Devices found:', devices.map((d) => `"${d.name}" (manufacturer: "${d.manufacturer}")`).join(', ') || 'none')

  const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '')
  const vendorNorm = normalize(mapping.vendor)
  const match = devices.find((d) => {
    const dName = normalize(d.name ?? '')
    const dManufacturer = normalize(d.manufacturer ?? '')
    return dName.includes(vendorNorm) || dManufacturer.includes(vendorNorm)
  })

  if (match) {
    console.log(`[MIDI] ${mapping.name} connected via "${match.name}"`)
    connectDevice(match)
    bindMapping(mapping)
    return true
  }

  console.warn(`[MIDI] No device found for vendor "${mapping.vendor}"`)
  return false
}

function findControl(
  controls: readonly MidiControlMapping[],
  channel: number,
  messageType: MidiMessageType,
  data1: number,
): MidiControlMapping | undefined {
  const isCC = messageType === MidiMessageType.CC
  const isNote = messageType === MidiMessageType.NoteOn || messageType === MidiMessageType.NoteOff

  return controls.find((c) => {
    if (c.channel !== channel) {
      return false
    }
    if (isCC && c.type === MidiMappingType.CC && c.cc === data1) {
      return true
    }

    return isNote && c.type === MidiMappingType.Note && c.note === data1;
  })
}

function handleMidiMessage(event: MIDIMessageEvent): void {
  if (!activeMapping || !event.data) {
    return
  }

  const [status, data1, data2] = event.data
  const channel = status & 0x0f
  const messageType = (status & 0xf0) as MidiMessageType
  console.log(`[MIDI] ch:${channel} type:0x${messageType.toString(16)} data1:${data1} data2:${data2}`)

  const control = findControl(activeMapping.controls, channel, messageType, data1)

  if (!control) {
    return
  }

  if (messageType === MidiMessageType.CC && control.type === MidiMappingType.CC) {
    if (BUTTON_ACTIONS.has(control.action) && data2 > 0) {
      eventBus.emit(AppEvent.MidiNoteOn, {
        action: control.action,
        deckId: control.deckId,
      })
    } else if (!BUTTON_ACTIONS.has(control.action)) {
      eventBus.emit(AppEvent.MidiCC, {
        action: control.action,
        value: midiToNormalized(data2),
        deckId: control.deckId,
      })
    }
  }

  if ((messageType === MidiMessageType.NoteOn || messageType === MidiMessageType.NoteOff) && control.type === MidiMappingType.Note) {
    eventBus.emit(AppEvent.MidiNoteOn, {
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
