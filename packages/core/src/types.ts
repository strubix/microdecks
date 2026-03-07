export enum DeckId {
  A = 'A',
  B = 'B',
}

export enum TransportState {
  Stopped = 'stopped',
  Playing = 'playing',
  Paused = 'paused',
}

export enum EQBand {
  Hi = 'hi',
  Mid = 'mid',
  Low = 'low',
}

export enum MidiAction {
  TransportPlay = 'transport:play',
  MixerCrossfader = 'mixer:crossfader',
  MixerVolume = 'mixer:volume',
  EqHi = 'eq:hi',
  EqMid = 'eq:mid',
  EqLow = 'eq:low',
  BrowserScroll = 'browser:scroll',
  BrowserLoad = 'browser:load',
}

export enum AppEvent {
  MidiConnected = 'midi:connected',
  MidiMappingLoaded = 'midi:mapping-loaded',
  MidiCC = 'midi:cc',
  MidiNoteOn = 'midi:note-on',
}

export enum MidiMappingType {
  CC = 'cc',
  Note = 'note',
}

export enum MidiMessageType {
  NoteOff = 0x80,
  NoteOn = 0x90,
  CC = 0xb0,
}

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

export interface MidiCCMapping {
  type: MidiMappingType.CC
  channel: number
  cc: number
  action: MidiAction
  deckId?: DeckId
}

export interface MidiNoteMapping {
  type: MidiMappingType.Note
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
  [AppEvent.MidiConnected]: string
  [AppEvent.MidiMappingLoaded]: string
  [AppEvent.MidiCC]: MidiCCEvent
  [AppEvent.MidiNoteOn]: MidiNoteOnEvent
}
