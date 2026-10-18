import { describe, expect, test } from 'bun:test'

import { MidiMappingType } from '@microdecks/core'

import { traktorX1Mk3 } from './traktor-x1-mk3'

describe('traktorX1Mk3', () => {
  test('has no duplicate (type, channel, number) entries', () => {
    const keys = traktorX1Mk3.controls.map((control) =>
      control.type === MidiMappingType.CC
        ? `cc:${control.channel}:${control.cc}`
        : `note:${control.channel}:${control.note}`,
    )
    expect(new Set(keys).size).toBe(keys.length)
  })

  test('keeps the left side on channel 1 and the right side on channel 2', () => {
    for (const control of traktorX1Mk3.controls) {
      expect([0, 1]).toContain(control.channel)
      if ('deckId' in control) {
        expect(control.deckId).toBe(control.channel === 0 ? 'A' : 'B')
      }
    }
  })
})
