export function isAiff(buffer: ArrayBuffer): boolean {
  const view = new DataView(buffer)
  const form = String.fromCharCode(view.getUint8(0), view.getUint8(1), view.getUint8(2), view.getUint8(3))
  if (form !== 'FORM') {
    return false
  }
  const type = String.fromCharCode(view.getUint8(8), view.getUint8(9), view.getUint8(10), view.getUint8(11))
  return type === 'AIFF' || type === 'AIFC'
}

function readString(view: DataView, offset: number, length: number): string {
  let result = ''
  for (let i = 0; i < length; i++) {
    result += String.fromCharCode(view.getUint8(offset + i))
  }
  return result
}

function readExtended(view: DataView, offset: number): number {
  const exponent = view.getUint16(offset)
  const mantissa = view.getUint32(offset + 2)
  const mantissaLow = view.getUint32(offset + 6)

  const sign = exponent & 0x8000 ? -1 : 1
  const exp = (exponent & 0x7fff) - 16383

  const value = mantissa * 2 ** (exp - 31) + mantissaLow * 2 ** (exp - 63)
  return sign * value
}

export function decodeAiff(ctx: AudioContext, buffer: ArrayBuffer): AudioBuffer {
  const view = new DataView(buffer)

  let channels = 0
  let sampleRate = 0
  let bitsPerSample = 0
  let numFrames = 0
  let pcmOffset = 0
  let pcmLength = 0

  let offset = 12
  while (offset + 8 <= buffer.byteLength) {
    const chunkId = readString(view, offset, 4)
    const chunkSize = view.getInt32(offset + 4)

    if (chunkSize < 0 || offset + 8 + chunkSize > buffer.byteLength) {
      break
    }

    if (chunkId === 'COMM') {
      channels = view.getInt16(offset + 8)
      numFrames = view.getUint32(offset + 10)
      bitsPerSample = view.getInt16(offset + 14)
      sampleRate = readExtended(view, offset + 16)
    }

    if (chunkId === 'SSND') {
      const ssndOffset = view.getUint32(offset + 8)
      pcmOffset = offset + 16 + ssndOffset
      pcmLength = chunkSize - 8 - ssndOffset
    }

    offset += 8 + chunkSize
    if (chunkSize % 2 !== 0) {
      offset++
    }
  }

  if (channels === 0 || sampleRate === 0 || pcmOffset === 0) {
    throw new Error('Invalid AIFF file')
  }

  const bytesPerSample = bitsPerSample / 8
  // COMM may announce more frames than the SSND chunk actually holds (truncated files)
  const availableFrames = Math.floor(pcmLength / (bytesPerSample * channels))
  numFrames = Math.min(numFrames, availableFrames)
  const audioBuffer = ctx.createBuffer(channels, numFrames, sampleRate)

  for (let ch = 0; ch < channels; ch++) {
    const channelData = audioBuffer.getChannelData(ch)

    for (let i = 0; i < numFrames; i++) {
      const sampleOffset = pcmOffset + (i * channels + ch) * bytesPerSample

      if (sampleOffset + bytesPerSample > buffer.byteLength) {
        break
      }

      if (bitsPerSample === 16) {
        channelData[i] = view.getInt16(sampleOffset) / 32768
      } else if (bitsPerSample === 24) {
        const b0 = view.getUint8(sampleOffset)
        const b1 = view.getUint8(sampleOffset + 1)
        const b2 = view.getUint8(sampleOffset + 2)
        const val = (b0 << 24 | b1 << 16 | b2 << 8) >> 8
        channelData[i] = val / 8388608
      } else if (bitsPerSample === 32) {
        channelData[i] = view.getInt32(sampleOffset) / 2147483648
      }
    }
  }

  return audioBuffer
}
