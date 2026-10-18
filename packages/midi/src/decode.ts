import type {
  MidiCCEvent,
  MidiControlMapping,
  MidiDeviceMapping,
  MidiNoteOnEvent,
} from '@microdecks/core'

import {
  MidiAction,
  MidiMappingType,
  MidiMessageType,
  MidiValueMode,
  midiToNormalized,
} from '@microdecks/core'

export interface ParsedStatus {
  channel: number
  messageType: number
}

export type DecodedMessage =
  | { kind: 'cc'; event: MidiCCEvent }
  | { kind: 'press'; event: MidiNoteOnEvent }

/** Actions that fire once per press, even when the control sends CC */
export const BUTTON_ACTIONS: ReadonlySet<MidiAction> = new Set([
  MidiAction.TransportPlay,
  MidiAction.TransportCue,
  MidiAction.BrowserLoad,
])

export function normalizePortName(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, '')
}

export function matchMapping<T extends MidiDeviceMapping>(
  mappings: readonly T[],
  portName: string,
): T | undefined {
  const normalized = normalizePortName(portName)
  return mappings.find((m) => normalized.includes(m.portMatch))
}

export function parseStatus(status: number): ParsedStatus {
  return { channel: status & 0x0f, messageType: status & 0xf0 }
}

export function isNoteMessage(messageType: number): boolean {
  return messageType === MidiMessageType.NoteOn || messageType === MidiMessageType.NoteOff
}

/** NoteOn with a velocity above 0, NoteOn with velocity 0 is a release */
export function isNotePress(messageType: number, velocity: number): boolean {
  return messageType === MidiMessageType.NoteOn && velocity > 0
}

export function relativeDelta(value: number, mode: MidiValueMode): number {
  if (mode === MidiValueMode.RelativeTwosComplement) {
    return value < 64 ? value : value - 128
  }
  if (mode === MidiValueMode.RelativeOffset64) {
    return value - 64
  }
  return 0
}

export function findControl(
  controls: readonly MidiControlMapping[],
  channel: number,
  messageType: number,
  data1: number,
): MidiControlMapping | undefined {
  const isCC = messageType === MidiMessageType.CC
  const isNote = isNoteMessage(messageType)

  return controls.find((c) => {
    if (c.channel !== channel) {
      return false
    }
    if (c.type === MidiMappingType.CC) {
      return isCC && c.cc === data1
    }
    return isNote && c.note === data1
  })
}

export function decodeMessage(
  controls: readonly MidiControlMapping[],
  status: number,
  data1: number,
  data2: number,
): DecodedMessage | null {
  const { channel, messageType } = parseStatus(status)
  const control = findControl(controls, channel, messageType, data1)
  if (!control) {
    return null
  }

  const press = { action: control.action, deckId: control.deckId }

  if (control.type === MidiMappingType.Note) {
    return isNotePress(messageType, data2) ? { kind: 'press', event: press } : null
  }

  if (BUTTON_ACTIONS.has(control.action)) {
    return data2 > 0 ? { kind: 'press', event: press } : null
  }

  const event: MidiCCEvent = { ...press, value: midiToNormalized(data2) }
  const mode = control.valueMode ?? MidiValueMode.Absolute
  if (mode !== MidiValueMode.Absolute) {
    event.delta = relativeDelta(data2, mode)
    if (event.delta === 0) {
      return null
    }
  }
  return { kind: 'cc', event }
}
