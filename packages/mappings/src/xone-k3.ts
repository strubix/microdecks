import type { MidiDeviceMapping } from '@microdecks/core'

export const xoneK3 = {
  name: 'Xone K3 V1',
  vendor: 'Allen & Heath',
  controls: [
    { type: 'note', channel: 0, note: 36, action: 'transport:play', deckId: 'A' },
    { type: 'note', channel: 0, note: 37, action: 'transport:play', deckId: 'B' },

    { type: 'cc', channel: 0, cc: 4, action: 'mixer:crossfader' },

    { type: 'cc', channel: 0, cc: 16, action: 'eq:hi', deckId: 'A' },
    { type: 'cc', channel: 0, cc: 17, action: 'eq:mid', deckId: 'A' },
    { type: 'cc', channel: 0, cc: 18, action: 'eq:low', deckId: 'A' },

    { type: 'cc', channel: 0, cc: 20, action: 'eq:hi', deckId: 'B' },
    { type: 'cc', channel: 0, cc: 21, action: 'eq:mid', deckId: 'B' },
    { type: 'cc', channel: 0, cc: 22, action: 'eq:low', deckId: 'B' },

    { type: 'cc', channel: 0, cc: 8, action: 'mixer:volume', deckId: 'A' },
    { type: 'cc', channel: 0, cc: 9, action: 'mixer:volume', deckId: 'B' },

    { type: 'cc', channel: 0, cc: 1, action: 'browser:scroll' },
    { type: 'note', channel: 0, note: 40, action: 'browser:load', deckId: 'A' },
    { type: 'note', channel: 0, note: 41, action: 'browser:load', deckId: 'B' },
  ],
} as const satisfies MidiDeviceMapping
