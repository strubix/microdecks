import { describe, expect, test } from 'bun:test'

import { resolveCue } from './cue'

describe('resolveCue', () => {
  test('paused: sets the cue point at the current position', () => {
    expect(resolveCue({ isPlaying: false, position: 12.5, cuePoint: 3 })).toEqual({
      cuePoint: 12.5,
      position: 12.5,
      pause: false,
    })
  })

  test('playing: jumps back to the cue point and pauses', () => {
    expect(resolveCue({ isPlaying: true, position: 40, cuePoint: 3 })).toEqual({
      cuePoint: 3,
      position: 3,
      pause: true,
    })
  })

  test('play, cue, cue again keeps the cue point', () => {
    const first = resolveCue({ isPlaying: true, position: 40, cuePoint: 8 })
    const second = resolveCue({
      isPlaying: false,
      position: first.position,
      cuePoint: first.cuePoint,
    })
    expect(second.cuePoint).toBe(8)
    expect(second.position).toBe(8)
  })

  test('fresh track cues at the start', () => {
    expect(resolveCue({ isPlaying: true, position: 5, cuePoint: 0 }).position).toBe(0)
  })
})
