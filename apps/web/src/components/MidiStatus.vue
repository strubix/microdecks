<script setup lang="ts">
import { ref } from 'vue'

import MidiMonitor from '@/components/MidiMonitor.vue'
import { useMidiController } from '@/composables/useMidiController'

const { connected, devices } = useMidiController()
const monitorOpen = ref(false)
</script>

<template>
  <div class="midi-status">
    <span class="dot" :class="{ active: connected }"></span>
    <span v-if="connected" class="devices">
      <span v-for="device in devices" :key="device.id" class="device">{{ device.name }}</span>
    </span>
    <span v-else>No MIDI device</span>
    <button
      type="button"
      class="monitor-toggle"
      :class="{ active: monitorOpen }"
      :aria-pressed="monitorOpen"
      @click="monitorOpen = !monitorOpen"
    >
      MIDI monitor
    </button>
    <MidiMonitor v-if="monitorOpen" />
  </div>
</template>

<style scoped>
.midi-status {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 12px;
  font-size: 12px;
  color: var(--text-secondary);
  background: var(--bg-primary);
  border-top: 1px solid var(--border);
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #555;
}

.dot.active {
  background: #4caf50;
}

.devices {
  display: flex;
  gap: 12px;
}

.monitor-toggle {
  margin-left: auto;
  padding: 2px 10px;
  font-size: 12px;
}

.monitor-toggle.active {
  border-color: var(--accent);
  color: var(--accent);
}
</style>
