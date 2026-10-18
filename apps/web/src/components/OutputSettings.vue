<script setup lang="ts">
import type { AudioOutputDevice } from '@/composables/useAudioOutputs'
import type { DeckId } from '@microdecks/core'

import { useAudioEngine } from '@/composables/useAudioEngine'
import { useAudioOutputs } from '@/composables/useAudioOutputs'
import { DeckId as DeckIdEnum, MixerMode } from '@microdecks/core'
import { computed } from 'vue'

const { mixerMode, outputStatus, outputSelectionSupported } = useAudioEngine()
const {
  devices,
  defaultLabel,
  labelsHidden,
  idsHidden,
  permissionError,
  preferences,
  isMissing,
  selectMixerMode,
  selectMainOutput,
  selectDeckOutput,
  revealDeviceNames,
} = useAudioOutputs()

const DECK_IDS = [DeckIdEnum.A, DeckIdEnum.B]

const isExternal = computed(() => mixerMode.value === MixerMode.External)

function optionsFor(sinkId: string): AudioOutputDevice[] {
  if (sinkId === '' || devices.value.some((d) => d.id === sinkId)) {
    return devices.value
  }
  const label = idsHidden.value ? 'Saved device' : 'Saved device (not connected)'
  return [...devices.value, { id: sinkId, label }]
}

const warnings = computed(() => {
  const list: string[] = []
  if (!outputSelectionSupported) {
    list.push('Output selection needs Chrome 110 or later, audio uses the default device')
  }
  if (permissionError.value) {
    list.push(permissionError.value)
  }
  const slots: { name: string; sinkId: string; deckIds: DeckId[] }[] = isExternal.value
    ? DECK_IDS.map((id) => ({ name: `Deck ${id}`, sinkId: preferences.decks[id], deckIds: [id] }))
    : [{ name: 'Main', sinkId: preferences.main, deckIds: DECK_IDS }]
  for (const slot of slots) {
    if (isMissing(slot.sinkId)) {
      list.push(`${slot.name}: saved device not connected, using the default output`)
    }
    const error = slot.deckIds.map((id) => outputStatus[id].error).find(Boolean)
    if (error) {
      list.push(`${slot.name}: ${error}, using the default output`)
    }
  }
  if (isExternal.value && preferences.decks[DeckIdEnum.A] === preferences.decks[DeckIdEnum.B]) {
    list.push('Both decks play to the same output')
  }
  return list
})

function selectValue(event: Event): string {
  return (event.target as HTMLSelectElement).value
}
</script>

<template>
  <div class="output-settings">
    <span class="section-label">Output</span>
    <div class="mode-toggle" role="group" aria-label="Mixer mode">
      <button
        :class="{ active: !isExternal }"
        :aria-pressed="!isExternal"
        title="EQ, volume and crossfader in the app, both decks on one output"
        @click="selectMixerMode(MixerMode.Internal)"
      >
        Internal mixer
      </button>
      <button
        :class="{ active: isExternal }"
        :aria-pressed="isExternal"
        title="Each deck on its own output, mixing on the hardware mixer"
        @click="selectMixerMode(MixerMode.External)"
      >
        External mixer
      </button>
    </div>

    <template v-if="isExternal">
      <label v-for="deckId in DECK_IDS" :key="deckId" class="output-field">
        <span>Deck {{ deckId }}</span>
        <select
          :value="preferences.decks[deckId]"
          :disabled="!outputSelectionSupported"
          @change="selectDeckOutput(deckId, selectValue($event))"
        >
          <option value="">{{ defaultLabel }}</option>
          <option v-for="device in optionsFor(preferences.decks[deckId])" :key="device.id" :value="device.id">
            {{ device.label }}
          </option>
        </select>
      </label>
    </template>
    <label v-else class="output-field">
      <span>Main</span>
      <select
        :value="preferences.main"
        :disabled="!outputSelectionSupported"
        @change="selectMainOutput(selectValue($event))"
      >
        <option value="">{{ defaultLabel }}</option>
        <option v-for="device in optionsFor(preferences.main)" :key="device.id" :value="device.id">
          {{ device.label }}
        </option>
      </select>
    </label>

    <button v-if="labelsHidden" class="small" @click="revealDeviceNames">Show device names</button>

    <ul v-if="warnings.length > 0" class="warnings">
      <li v-for="warning in warnings" :key="warning">{{ warning }}</li>
    </ul>
  </div>
</template>

<style scoped>
.output-settings {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
  padding: 6px 12px;
  background: var(--bg-secondary);
  border-top: 1px solid var(--border);
  font-size: 12px;
}

.section-label {
  font-weight: 700;
  color: var(--accent);
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.mode-toggle {
  display: flex;
}

.mode-toggle button {
  padding: 4px 10px;
  font-size: 12px;
  border-radius: 0;
}

.mode-toggle button:first-child {
  border-radius: 4px 0 0 4px;
}

.mode-toggle button:last-child {
  border-radius: 0 4px 4px 0;
  border-left: none;
}

.mode-toggle button.active {
  background: var(--accent);
  border-color: var(--accent);
}

.output-field {
  display: flex;
  align-items: center;
  gap: 6px;
}

.output-field select {
  max-width: 240px;
}

.small {
  padding: 4px 10px;
  font-size: 12px;
}

.warnings {
  list-style: none;
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
  color: var(--warning);
}
</style>
