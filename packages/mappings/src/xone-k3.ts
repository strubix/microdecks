import type { MidiDeviceMapping } from '@microdecks/core'

import { DeckId, MidiAction, MidiMappingType } from '@microdecks/core'

export const xoneK3 = {
  name: 'Xone K3 V1',
  vendor: 'Allen & Heath',
  portMatch: 'xonek3',
  controls: [
    { type: MidiMappingType.CC, channel: 14, cc: 0, action: MidiAction.TransportPlay, deckId: DeckId.A },
    { type: MidiMappingType.Note, channel: 14, note: 25, action: MidiAction.TransportPlay, deckId: DeckId.B },

    { type: MidiMappingType.CC, channel: 14, cc: 4, action: MidiAction.EqHi, deckId: DeckId.A },
    { type: MidiMappingType.CC, channel: 14, cc: 8, action: MidiAction.EqMid, deckId: DeckId.A },
    { type: MidiMappingType.CC, channel: 14, cc: 12, action: MidiAction.EqLow, deckId: DeckId.A },

    { type: MidiMappingType.CC, channel: 14, cc: 5, action: MidiAction.EqHi, deckId: DeckId.B },
    { type: MidiMappingType.CC, channel: 14, cc: 9, action: MidiAction.EqMid, deckId: DeckId.B },
    { type: MidiMappingType.CC, channel: 14, cc: 13, action: MidiAction.EqLow, deckId: DeckId.B },

    { type: MidiMappingType.CC, channel: 14, cc: 16, action: MidiAction.MixerVolume, deckId: DeckId.A },
    { type: MidiMappingType.CC, channel: 14, cc: 17, action: MidiAction.MixerVolume, deckId: DeckId.B },
  ],
} as const satisfies MidiDeviceMapping
