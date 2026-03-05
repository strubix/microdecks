export type DeckId = 'A' | 'B'

export type TransportState = 'stopped' | 'playing' | 'paused'

export type EQBand = 'hi' | 'mid' | 'low'

export type EQState = Record<EQBand, number>

export interface DeckState {
  id: DeckId
  transport: TransportState
  volume: number
  eq: EQState
  trackName: string | null
}

export interface MixerState {
  crossfader: number
  deckA: DeckState
  deckB: DeckState
}

export interface AudioFileEntry {
  name: string
  handle: FileSystemFileHandle
}

export type MidiAction =
  | 'transport:play'
  | 'mixer:crossfader'
  | 'mixer:volume'
  | 'eq:hi'
  | 'eq:mid'
  | 'eq:low'
  | 'browser:scroll'
  | 'browser:load'

export interface MidiCCMapping {
  type: 'cc'
  channel: number
  cc: number
  action: MidiAction
  deckId?: DeckId
}

export interface MidiNoteMapping {
  type: 'note'
  channel: number
  note: number
  action: MidiAction
  deckId?: DeckId
}

export type MidiControlMapping = MidiCCMapping | MidiNoteMapping

export interface MidiDeviceMapping {
  name: string
  vendor: string
  controls: MidiControlMapping[]
}

export interface MidiCCEvent {
  action: MidiAction
  value: number
  deckId: DeckId | undefined
}

export interface MidiNoteOnEvent {
  action: MidiAction
  deckId: DeckId | undefined
}

export interface AppEventMap {
  'midi:connected': string
  'midi:mapping-loaded': string
  'midi:cc': MidiCCEvent
  'midi:note-on': MidiNoteOnEvent
}
