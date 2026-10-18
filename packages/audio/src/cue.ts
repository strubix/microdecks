export interface CueInput {
  isPlaying: boolean
  position: number
  cuePoint: number
}

export interface CueResult {
  cuePoint: number
  position: number
  pause: boolean
}

/** CDJ-like cue: paused sets the cue point here, playing jumps back to it and pauses */
export function resolveCue({ isPlaying, position, cuePoint }: CueInput): CueResult {
  if (isPlaying) {
    return { cuePoint, position: cuePoint, pause: true }
  }
  return { cuePoint: position, position, pause: false }
}
