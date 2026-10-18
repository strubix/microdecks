import type { MidiDeviceMapping } from '@microdecks/core'

import { DeckId, MidiAction, MidiMappingType } from '@microdecks/core'

// Source: A&H "X96 MIDI Control Overview", default MIDI channel 16 (index 15).
// Convention: deck A plays on mixer channel 1 and deck B on channel 2, both sources set to USB.
// CUE buttons (notes 0x00-0x07) and filter buttons (notes 0x0a-0x11) keep their hardware function.
export const xone96 = {
  name: 'Xone:96',
  vendor: 'Allen & Heath',
  portMatch: 'xone96',
  controls: [
    {
      type: MidiMappingType.CC,
      channel: 15,
      cc: 0x00,
      action: MidiAction.MixerVolume,
      deckId: DeckId.A,
    },
    {
      type: MidiMappingType.CC,
      channel: 15,
      cc: 0x01,
      action: MidiAction.MixerVolume,
      deckId: DeckId.B,
    },
    { type: MidiMappingType.CC, channel: 15, cc: 0x05, action: MidiAction.MixerCrossfader },
  ],
} as const satisfies MidiDeviceMapping
