import { describe, expect, test } from 'bun:test'

import { decodeAiff, isAiff } from './aiff'

// 44100 Hz as an IEEE 754 80-bit extended float
const RATE_44100 = [0x40, 0x0e, 0xac, 0x44, 0, 0, 0, 0, 0, 0]

function buildAiff(samples: number[][], options: { declaredFrames?: number } = {}): ArrayBuffer {
  const channels = samples.length
  const frames = samples[0].length
  const pcmBytes = frames * channels * 2
  const size = 12 + 26 + 16 + pcmBytes
  const view = new DataView(new ArrayBuffer(size))
  const writeId = (offset: number, id: string) => {
    for (let i = 0; i < 4; i++) {
      view.setUint8(offset + i, id.charCodeAt(i))
    }
  }

  writeId(0, 'FORM')
  view.setUint32(4, size - 8)
  writeId(8, 'AIFF')

  writeId(12, 'COMM')
  view.setInt32(16, 18)
  view.setInt16(20, channels)
  view.setUint32(22, options.declaredFrames ?? frames)
  view.setInt16(26, 16)
  RATE_44100.forEach((byte, i) => view.setUint8(28 + i, byte))

  writeId(38, 'SSND')
  view.setInt32(42, 8 + pcmBytes)
  view.setUint32(46, 0)
  view.setUint32(50, 0)
  for (let i = 0; i < frames; i++) {
    for (let ch = 0; ch < channels; ch++) {
      view.setInt16(54 + (i * channels + ch) * 2, samples[ch][i])
    }
  }

  return view.buffer
}

function fakeContext(): AudioContext {
  return {
    createBuffer(channels: number, length: number, sampleRate: number) {
      const data = Array.from({ length: channels }, () => new Float32Array(length))
      return {
        numberOfChannels: channels,
        length,
        sampleRate,
        getChannelData: (ch: number) => data[ch],
      }
    },
  } as unknown as AudioContext
}

describe('aiff', () => {
  test('detects the FORM/AIFF header', () => {
    expect(isAiff(buildAiff([[0]]))).toBe(true)
    expect(isAiff(new ArrayBuffer(12))).toBe(false)
  })

  test('decodes 16-bit stereo PCM', () => {
    const buffer = decodeAiff(
      fakeContext(),
      buildAiff([
        [16384, -32768],
        [0, 32767],
      ]),
    )

    expect(buffer.sampleRate).toBe(44100)
    expect(buffer.numberOfChannels).toBe(2)
    expect(Array.from(buffer.getChannelData(0))).toEqual([0.5, -1])
    expect(buffer.getChannelData(1)[1]).toBeCloseTo(1, 4)
  })

  test('clamps frame count to the SSND payload of truncated files', () => {
    const buffer = decodeAiff(fakeContext(), buildAiff([[1, 2, 3]], { declaredFrames: 1000 }))

    expect(buffer.length).toBe(3)
  })
})
