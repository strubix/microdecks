<script setup lang="ts">
import type { MidiRawMessageEvent } from '@microdecks/core'

import { AppEvent, MidiMessageType, eventBus } from '@microdecks/core'
import { normalizePortName } from '@microdecks/midi'
import { onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'

import { useMidiController } from '@/composables/useMidiController'

interface MonitorRow extends MidiRawMessageEvent {
  key: number
}

const MAX_ROWS = 50
// Clock and active sensing would flood the list
const REALTIME_STATUS = 0xf8

const TYPE_LABELS: Record<number, string> = {
  [MidiMessageType.NoteOff]: 'NoteOff',
  [MidiMessageType.NoteOn]: 'NoteOn',
  [MidiMessageType.CC]: 'CC',
}

const { inputs, setListenUnmapped } = useMidiController()
const listenUnmapped = ref(false)
const rows = shallowRef<MonitorRow[]>([])
let pending: MonitorRow[] = []
let frame = 0
let nextKey = 0
let unsubscribe: (() => void) | null = null

function flush(): void {
  frame = 0
  rows.value = [...pending.reverse(), ...rows.value].slice(0, MAX_ROWS)
  pending = []
}

function onMessage(message: MidiRawMessageEvent): void {
  if (message.status >= REALTIME_STATUS) {
    return
  }
  pending.push({ ...message, key: nextKey++ })
  if (!frame) {
    frame = requestAnimationFrame(flush)
  }
}

function clear(): void {
  pending = []
  rows.value = []
}

function channelLabel(status: number): string {
  return status < 0xf0 ? String((status & 0x0f) + 1) : '-'
}

function typeLabel(status: number): string {
  if (status >= 0xf0) {
    return `0x${status.toString(16)}`
  }
  return TYPE_LABELS[status & 0xf0] ?? `0x${(status & 0xf0).toString(16)}`
}

function hex(value: number): string {
  return `0x${value.toString(16).padStart(2, '0')}`
}

watch(listenUnmapped, (enabled) => setListenUnmapped(enabled))

onMounted(() => {
  unsubscribe = eventBus.on(AppEvent.MidiRawMessage, onMessage)
})

onBeforeUnmount(() => {
  unsubscribe?.()
  if (listenUnmapped.value) {
    setListenUnmapped(false)
  }
  if (frame) {
    cancelAnimationFrame(frame)
  }
})
</script>

<template>
  <section class="midi-monitor">
    <header>
      <span class="title">MIDI monitor</span>
      <label class="listen">
        <input v-model="listenUnmapped" type="checkbox" />
        Listen to unmapped ports
      </label>
      <button type="button" class="small" @click="clear">Clear</button>
    </header>

    <ul class="ports">
      <li v-for="input in inputs" :key="input.id" :class="{ unmapped: !input.mappingName }">
        <span class="port-name">{{ input.name }}</span>
        <span class="mapping">
          {{ input.mappingName ?? (input.listening ? 'not mapped, listening' : 'not mapped') }}
        </span>
        <code class="normalized" title="portMatch must be a substring of this">
          {{ normalizePortName(input.name) }}
        </code>
      </li>
      <li v-if="inputs.length === 0" class="unmapped">No MIDI input detected</li>
    </ul>

    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Device</th>
            <th>Ch</th>
            <th>Type</th>
            <th>Data 1</th>
            <th>Hex</th>
            <th>Data 2</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in rows" :key="row.key">
            <td class="device" :title="row.device">{{ row.device }}</td>
            <td>{{ channelLabel(row.status) }}</td>
            <td>{{ typeLabel(row.status) }}</td>
            <td>{{ row.data1 }}</td>
            <td>{{ hex(row.data1) }}</td>
            <td>{{ row.data2 }}</td>
          </tr>
          <tr v-if="rows.length === 0">
            <td colspan="6" class="empty">Move a control on a mapped or listened port</td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<style scoped>
.midi-monitor {
  position: fixed;
  right: 12px;
  bottom: 32px;
  width: min(560px, calc(100vw - 24px));
  max-height: 60vh;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px 12px;
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 6px;
  box-shadow: 0 8px 24px rgb(0 0 0 / 40%);
  z-index: 10;
}

header {
  display: flex;
  align-items: center;
  gap: 12px;
}

.listen {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-left: auto;
  font-size: 12px;
  color: var(--text-secondary);
  cursor: pointer;
}

.title {
  font-size: 13px;
  font-weight: 600;
}

.small {
  padding: 2px 10px;
  font-size: 12px;
}

.ports {
  list-style: none;
  font-size: 12px;
  color: var(--text-primary);
}

.ports li {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 2px 8px;
}

.ports .port-name {
  overflow-wrap: anywhere;
}

.ports .mapping {
  color: var(--text-secondary);
}

.ports .normalized {
  font-size: 11px;
  color: var(--text-secondary);
}

.ports .unmapped {
  color: var(--text-secondary);
}

.table-wrap {
  overflow-y: auto;
  min-height: 0;
}

table {
  width: 100%;
  border-collapse: collapse;
  font-family: ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}

th {
  position: sticky;
  top: 0;
  text-align: left;
  font-weight: 600;
  color: var(--text-secondary);
  background: var(--bg-secondary);
}

th,
td {
  padding: 3px 8px;
  border-bottom: 1px solid var(--border);
  white-space: nowrap;
}

td.device {
  max-width: 180px;
  overflow: hidden;
  text-overflow: ellipsis;
}

td.empty {
  text-align: center;
  color: var(--text-secondary);
}
</style>
