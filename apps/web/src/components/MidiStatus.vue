<script setup lang="ts">
import { useMidiController } from '@/composables/useMidiController'

const { connected, deviceName } = useMidiController()
</script>

<template>
  <div class="midi-status">
    <span class="dot" :class="{ active: connected }"></span>
    <span v-if="connected">{{ deviceName }}</span>
    <span v-else>No MIDI device</span>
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
</style>
