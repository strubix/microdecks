import type { MidiDeviceMapping } from '@microdecks/core'

import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { AppEvent, DeckId, MidiAction, MidiMappingType, eventBus } from '@microdecks/core'

import { attachMIDIAccess, disposeMIDI, listInputs, setListenUnmapped } from './midi'

interface FakeInput {
  id: string
  name: string
  type: 'input'
  state: 'connected' | 'disconnected'
  onmidimessage: ((event: { data: Uint8Array; timeStamp: number }) => void) | null
  closed: number
  close: () => Promise<void>
}

interface FakeAccess {
  inputs: Map<string, FakeInput>
  onstatechange: ((event: { port: FakeInput }) => void) | null
}

const xone96: MidiDeviceMapping = {
  name: 'Xone:96',
  vendor: 'Allen & Heath',
  portMatch: 'xone96',
  controls: [
    {
      type: MidiMappingType.CC,
      channel: 15,
      cc: 0,
      action: MidiAction.MixerVolume,
      deckId: DeckId.A,
    },
  ],
}

const k3: MidiDeviceMapping = {
  name: 'K3',
  vendor: 'Allen & Heath',
  portMatch: 'xonek3',
  controls: [],
}

function fakeInput(id: string, name: string): FakeInput {
  const input: FakeInput = {
    id,
    name,
    type: 'input',
    state: 'connected',
    onmidimessage: null,
    closed: 0,
    close: async () => {
      input.closed++
    },
  }
  return input
}

function send(input: FakeInput, bytes: number[], timeStamp: number): void {
  input.onmidimessage?.({ data: new Uint8Array(bytes), timeStamp })
}

let access: FakeAccess
const log: string[] = []
const offs: (() => void)[] = []

beforeEach(() => {
  log.length = 0
  access = { inputs: new Map(), onstatechange: null }
  offs.push(
    eventBus.on(AppEvent.MidiConnected, (name) => log.push(`connected ${name}`)),
    eventBus.on(AppEvent.MidiDisconnected, (name) => log.push(`disconnected ${name}`)),
    eventBus.on(AppEvent.MidiCC, ({ value }) => log.push(`cc ${value}`)),
    eventBus.on(AppEvent.MidiNoteOn, ({ action }) => log.push(`press ${action}`)),
    eventBus.on(AppEvent.MidiRawMessage, ({ device }) => log.push(`raw ${device}`)),
  )
})

afterEach(() => {
  disposeMIDI()
  for (const off of offs.splice(0)) {
    off()
  }
})

function attach(): void {
  attachMIDIAccess(access as unknown as MIDIAccess, [k3, xone96])
}

describe('multi-device binding', () => {
  test('binds every matching input and ignores the others', () => {
    access.inputs.set('a', fakeInput('a', 'XONE:K3'))
    access.inputs.set('b', fakeInput('b', 'XONE:96 MIDI 1'))
    access.inputs.set('c', fakeInput('c', 'Some Synth'))
    attach()

    expect(log).toEqual(['connected XONE:K3', 'connected XONE:96 MIDI 1'])
    expect(listInputs().map((i) => i.mappingName)).toEqual(['K3', 'Xone:96', null])
    expect(access.inputs.get('c')?.onmidimessage).toBeNull()
  })

  test('hotplug binds new ports and reports removals', () => {
    attach()
    const input = fakeInput('a', 'XONE:96')
    access.inputs.set('a', input)
    access.onstatechange?.({ port: input })
    access.onstatechange?.({ port: input })
    expect(log).toEqual(['connected XONE:96'])

    input.state = 'disconnected'
    access.onstatechange?.({ port: input })
    expect(log).toEqual(['connected XONE:96', 'disconnected XONE:96'])
    expect(input.onmidimessage).toBeNull()
  })
})

describe('Xone:96 with two USB ports', () => {
  test('decodes from one port only, raw messages from both', () => {
    const port1 = fakeInput('p1', 'XONE:96 1')
    const port2 = fakeInput('p2', 'XONE:96 2')
    access.inputs.set('p1', port1)
    access.inputs.set('p2', port2)
    attach()
    log.length = 0

    send(port1, [0xbf, 0, 127], 0)
    send(port2, [0xbf, 0, 127], 1)
    expect(log).toEqual(['raw XONE:96 1', 'cc 1', 'raw XONE:96 2'])
  })

  test('the other port takes over after a silence or a disconnect', () => {
    const port1 = fakeInput('p1', 'XONE:96 1')
    const port2 = fakeInput('p2', 'XONE:96 2')
    access.inputs.set('p1', port1)
    access.inputs.set('p2', port2)
    attach()

    send(port1, [0xbf, 0, 0], 0)
    log.length = 0
    send(port2, [0xbf, 0, 127], 5000)
    expect(log).toEqual(['raw XONE:96 2', 'cc 1'])

    port2.state = 'disconnected'
    access.onstatechange?.({ port: port2 })
    log.length = 0
    send(port1, [0xbf, 0, 127], 5001)
    expect(log).toEqual(['raw XONE:96 1', 'cc 1'])
  })
})

describe('listen to unmapped ports', () => {
  test('off by default, raw only when on, released when off', () => {
    const k3Port = fakeInput('k', 'XONE:K3')
    const x1 = fakeInput('x', 'Traktor X1 MIDI')
    access.inputs.set('k', k3Port)
    access.inputs.set('x', x1)
    attach()
    expect(x1.onmidimessage).toBeNull()

    setListenUnmapped(true)
    expect(listInputs().map((i) => i.listening)).toEqual([false, true])
    log.length = 0
    send(x1, [0xbf, 0, 127], 0)
    send(x1, [0x9f, 0, 127], 1)
    expect(log).toEqual(['raw Traktor X1 MIDI', 'raw Traktor X1 MIDI'])

    const hotplugged = fakeInput('y', 'Other Synth')
    access.inputs.set('y', hotplugged)
    access.onstatechange?.({ port: hotplugged })
    expect(hotplugged.onmidimessage).not.toBeNull()

    setListenUnmapped(false)
    expect(x1.onmidimessage).toBeNull()
    expect(x1.closed).toBe(1)
    expect(hotplugged.onmidimessage).toBeNull()
    expect(k3Port.onmidimessage).not.toBeNull()
    expect(k3Port.closed).toBe(0)
    expect(listInputs().some((i) => i.listening)).toBe(false)
  })
})
