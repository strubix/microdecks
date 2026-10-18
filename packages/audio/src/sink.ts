// TS 5.9 DOM lib only types setSinkId on HTMLMediaElement, not on AudioContext (Chrome 110+)
declare global {
  interface AudioContext {
    setSinkId(sinkId: string): Promise<void>
  }
}

export interface SinkStatus {
  /** Device the deck should play to, '' is the default device */
  requested: string
  /** Device the deck actually plays to */
  active: string
  error: string | null
}

const SINK_TIMEOUT_MS = 5000

export function createDefaultSinkStatus(): SinkStatus {
  return { requested: '', active: '', error: null }
}

export function isOutputSelectionSupported(): boolean {
  return (
    typeof AudioContext !== 'undefined' && typeof AudioContext.prototype.setSinkId === 'function'
  )
}

export function describeSinkError(err: unknown): string {
  if (err instanceof Error) {
    if (err.name === 'NotFoundError') {
      return 'Device not found'
    }
    return err.message || err.name
  }
  return String(err)
}

export async function setContextSink(ctx: AudioContext, sinkId: string): Promise<void> {
  if (typeof ctx.setSinkId !== 'function') {
    throw new Error('Output selection needs Chrome 110 or later')
  }
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('Output switch timed out')), SINK_TIMEOUT_MS)
  })
  try {
    await Promise.race([ctx.setSinkId(sinkId), timeout])
  } finally {
    clearTimeout(timer)
  }
}
