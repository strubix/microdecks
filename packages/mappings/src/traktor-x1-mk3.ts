import type { MidiDeviceMapping } from '@microdecks/core'

import { DeckId, MidiAction, MidiMappingType, MidiValueMode } from '@microdecks/core'

// Fixed MIDI mode (SHIFT + MODE): left side on channel 1, right side on channel 2, same numbers.
// Knobs 1-4 top to bottom are CC 16-19, the browse and loop encoders are CC 20 and 21
// (64-offset, 63/65 per detent) and their pushes are notes 20 and 21. Bottom buttons are notes
// 2-11: hotcues 1-4 = 2-5, nudge -/+ = 6/7, CUE = 8, REV = 9, PLAY = 10, SYNC = 11.
// Source: https://community.algoriddim.com/t/ni-traktor-x1-mk3/21516 (djay mappings in posts
// 10, 21 and 37, three authors agree), https://cdm.link/2023/08/traktor-x1-mk3-hands-on/
export const traktorX1Mk3 = {
  name: 'Traktor Kontrol X1 MK3',
  vendor: 'Native Instruments',
  portMatch: 'x1mk3',
  controls: [
    {
      type: MidiMappingType.Note,
      channel: 0,
      note: 10,
      action: MidiAction.TransportPlay,
      deckId: DeckId.A,
    },
    {
      type: MidiMappingType.Note,
      channel: 0,
      note: 8,
      action: MidiAction.TransportCue,
      deckId: DeckId.A,
    },
    {
      type: MidiMappingType.Note,
      channel: 1,
      note: 10,
      action: MidiAction.TransportPlay,
      deckId: DeckId.B,
    },
    {
      type: MidiMappingType.Note,
      channel: 1,
      note: 8,
      action: MidiAction.TransportCue,
      deckId: DeckId.B,
    },

    { type: MidiMappingType.CC, channel: 0, cc: 16, action: MidiAction.EqHi, deckId: DeckId.A },
    { type: MidiMappingType.CC, channel: 0, cc: 17, action: MidiAction.EqMid, deckId: DeckId.A },
    { type: MidiMappingType.CC, channel: 0, cc: 18, action: MidiAction.EqLow, deckId: DeckId.A },
    {
      type: MidiMappingType.CC,
      channel: 0,
      cc: 19,
      action: MidiAction.MixerVolume,
      deckId: DeckId.A,
    },

    { type: MidiMappingType.CC, channel: 1, cc: 16, action: MidiAction.EqHi, deckId: DeckId.B },
    { type: MidiMappingType.CC, channel: 1, cc: 17, action: MidiAction.EqMid, deckId: DeckId.B },
    { type: MidiMappingType.CC, channel: 1, cc: 18, action: MidiAction.EqLow, deckId: DeckId.B },
    {
      type: MidiMappingType.CC,
      channel: 1,
      cc: 19,
      action: MidiAction.MixerVolume,
      deckId: DeckId.B,
    },

    {
      type: MidiMappingType.CC,
      channel: 0,
      cc: 20,
      action: MidiAction.BrowserScroll,
      valueMode: MidiValueMode.RelativeOffset64,
    },
    {
      type: MidiMappingType.CC,
      channel: 1,
      cc: 20,
      action: MidiAction.BrowserScroll,
      valueMode: MidiValueMode.RelativeOffset64,
    },
    {
      type: MidiMappingType.Note,
      channel: 0,
      note: 20,
      action: MidiAction.BrowserLoad,
      deckId: DeckId.A,
    },
    {
      type: MidiMappingType.Note,
      channel: 1,
      note: 20,
      action: MidiAction.BrowserLoad,
      deckId: DeckId.B,
    },
  ],
} as const satisfies MidiDeviceMapping
