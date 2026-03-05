import type { AppEventMap } from './types'

type EventCallback<T> = (payload: T) => void

// biome-ignore lint/suspicious/noExplicitAny: internal storage requires type erasure
type AnyCallback = EventCallback<any>

class TypedEventBus<TMap> {
  private listeners = new Map<keyof TMap, Set<AnyCallback>>()

  on<K extends keyof TMap>(event: K, callback: EventCallback<TMap[K]>): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set())
    }
    this.listeners.get(event)!.add(callback)
    return () => this.off(event, callback)
  }

  off<K extends keyof TMap>(event: K, callback: EventCallback<TMap[K]>): void {
    this.listeners.get(event)?.delete(callback)
  }

  emit<K extends keyof TMap>(event: K, payload: TMap[K]): void {
    const cbs = this.listeners.get(event)
    if (cbs) {
      for (const cb of cbs) {
        cb(payload)
      }
    }
  }
}

export const eventBus = new TypedEventBus<AppEventMap>()
