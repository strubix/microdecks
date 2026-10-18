import type { MidiControlMapping, MidiDeviceMapping } from '@microdecks/core'

import { describe, expect, test } from 'bun:test'
import { DeckId, MidiAction, MidiMappingType, MidiValueMode } from '@microdecks/core'

import {
  decodeMessage,
  findControl,
  isNotePress,
  matchMapping,
  normalizePortName,
  parseStatus,
  relativeDelta,
} from './decode'

const CH = 14
const CC = 0xb0 | CH
const NOTE_ON = 0x90 | CH
const NOTE_OFF = 0x80 | CH

const controls: MidiControlMapping[] = [
  {
    type: MidiMappingType.CC,
    channel: CH,
    cc: 0,
    action: MidiAction.TransportPlay,
    deckId: DeckId.A,
  },
  {
    type: MidiMappingType.Note,
    channel: CH,
    note: 25,
    action: MidiAction.TransportPlay,
    deckId: DeckId.B,
  },
  {
    type: MidiMappingType.CC,
    channel: CH,
    cc: 16,
    action: MidiAction.MixerVolume,
    deckId: DeckId.A,
  },
  {
    type: MidiMappingType.CC,
    channel: CH,
    cc: 20,
    action: MidiAction.BrowserScroll,
    valueMode: MidiValueMode.RelativeTwosComplement,
  },
  {
    type: MidiMappingType.CC,
    channel: CH,
    cc: 21,
    action: MidiAction.BrowserScroll,
    valueMode: MidiValueMode.RelativeOffset64,
  },
]

const mapping = (name: string, portMatch: string): MidiDeviceMapping => ({
  name,
  vendor: 'Allen & Heath',
  portMatch,
  controls: [],
})

describe('port matching', () => {
  test('normalizes port names', () => {
    expect(normalizePortName('XONE:K3')).toBe('xonek3')
    expect(normalizePortName('2- Traktor Kontrol X1 MK3 MIDI')).toBe('2traktorkontrolx1mk3midi')
  })

  test('matches on port name, not vendor', () => {
    const mappings = [mapping('K3', 'xonek3'), mapping('96', 'xone96')]
    expect(matchMapping(mappings, 'XONE:96 MIDI 1')?.name).toBe('96')
    expect(matchMapping(mappings, 'XONE:K3')?.name).toBe('K3')
    expect(matchMapping(mappings, 'Allen & Heath Xone:23C')).toBeUndefined()
  })
})

describe('parseStatus', () => {
  test('splits channel and message type', () => {
    expect(parseStatus(0xbf)).toEqual({ channel: 15, messageType: 0xb0 })
    expect(parseStatus(0x90)).toEqual({ channel: 0, messageType: 0x90 })
  })
})

describe('findControl', () => {
  test('ignores other channels and message kinds', () => {
    expect(findControl(controls, CH, 0xb0, 16)?.action).toBe(MidiAction.MixerVolume)
    expect(findControl(controls, CH - 1, 0xb0, 16)).toBeUndefined()
    expect(findControl(controls, CH, 0x90, 16)).toBeUndefined()
    expect(findControl(controls, CH, 0xb0, 25)).toBeUndefined()
    expect(findControl(controls, CH, 0x80, 25)?.deckId).toBe(DeckId.B)
  })
})

describe('press and release', () => {
  test('only NoteOn with velocity is a press', () => {
    expect(isNotePress(0x90, 127)).toBe(true)
    expect(isNotePress(0x90, 0)).toBe(false)
    expect(isNotePress(0x80, 64)).toBe(false)
  })

  test('note control fires once per press and release cycle', () => {
    const events = [
      decodeMessage(controls, NOTE_ON, 25, 127),
      decodeMessage(controls, NOTE_OFF, 25, 0),
      decodeMessage(controls, NOTE_ON, 25, 127),
      decodeMessage(controls, NOTE_ON, 25, 0),
    ].filter((d) => d !== null)
    expect(events).toEqual([
      { kind: 'press', event: { action: MidiAction.TransportPlay, deckId: DeckId.B } },
      { kind: 'press', event: { action: MidiAction.TransportPlay, deckId: DeckId.B } },
    ])
  })

  test('CC button fires on value above 0 only', () => {
    expect(decodeMessage(controls, CC, 0, 127)).toEqual({
      kind: 'press',
      event: { action: MidiAction.TransportPlay, deckId: DeckId.A },
    })
    expect(decodeMessage(controls, CC, 0, 0)).toBeNull()
  })
})

describe('continuous controls', () => {
  test('absolute CC emits a normalized value without delta', () => {
    expect(decodeMessage(controls, CC, 16, 127)).toEqual({
      kind: 'cc',
      event: { action: MidiAction.MixerVolume, deckId: DeckId.A, value: 1 },
    })
  })

  test('unmapped message decodes to null', () => {
    expect(decodeMessage(controls, CC, 99, 10)).toBeNull()
  })
})

describe('relative encoders', () => {
  test('twos complement', () => {
    expect(relativeDelta(1, MidiValueMode.RelativeTwosComplement)).toBe(1)
    expect(relativeDelta(63, MidiValueMode.RelativeTwosComplement)).toBe(63)
    expect(relativeDelta(127, MidiValueMode.RelativeTwosComplement)).toBe(-1)
    expect(relativeDelta(65, MidiValueMode.RelativeTwosComplement)).toBe(-63)
  })

  test('offset 64', () => {
    expect(relativeDelta(64, MidiValueMode.RelativeOffset64)).toBe(0)
    expect(relativeDelta(66, MidiValueMode.RelativeOffset64)).toBe(2)
    expect(relativeDelta(63, MidiValueMode.RelativeOffset64)).toBe(-1)
  })

  test('decoded CC carries the delta', () => {
    expect(decodeMessage(controls, CC, 20, 127)?.event).toMatchObject({ delta: -1 })
    expect(decodeMessage(controls, CC, 21, 65)?.event).toMatchObject({ delta: 1 })
  })

  test('zero step is dropped', () => {
    expect(decodeMessage(controls, CC, 20, 0)).toBeNull()
    expect(decodeMessage(controls, CC, 21, 64)).toBeNull()
  })
})
