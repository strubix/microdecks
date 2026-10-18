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
  TransportCue = 'transport:cue',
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
  MidiDisconnected = 'midi:disconnected',
  MidiMappingLoaded = 'midi:mapping-loaded',
  MidiCC = 'midi:cc',
  MidiNoteOn = 'midi:note-on',
  MidiRawMessage = 'midi:raw-message',
}

export enum MixerMode {
  /** EQ, volume and crossfader are applied in WebAudio, both decks share one output */
  Internal = 'internal',
  /** Each deck goes to its own output (e.g. a Xone:96 USB channel), mixing happens in hardware */
  External = 'external',
}

export enum MidiValueMode {
  Absolute = 'absolute',
  /** 1..63 = +n, 65..127 = -(128 - n) */
  RelativeTwosComplement = 'relative-twos-complement',
  /** 64 = 0, above = +, below = - */
  RelativeOffset64 = 'relative-offset-64',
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
  /** Defaults to MidiValueMode.Absolute */
  valueMode?: MidiValueMode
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
  /** Matched against the normalized MIDI port name (lowercase, alphanumerics only), e.g. 'xonek3' */
  portMatch: string
  controls: MidiControlMapping[]
}

export interface MidiCCEvent {
  action: MidiAction
  value: number
  deckId: DeckId | undefined
  /** Signed step count, only set for relative controls (encoders) */
  delta?: number
}

export interface MidiNoteOnEvent {
  action: MidiAction
  deckId: DeckId | undefined
}

export interface MidiRawMessageEvent {
  device: string
  status: number
  data1: number
  data2: number
}

export interface AppEventMap {
  [AppEvent.MidiConnected]: string
  [AppEvent.MidiDisconnected]: string
  [AppEvent.MidiMappingLoaded]: string
  [AppEvent.MidiCC]: MidiCCEvent
  [AppEvent.MidiNoteOn]: MidiNoteOnEvent
  [AppEvent.MidiRawMessage]: MidiRawMessageEvent
}
