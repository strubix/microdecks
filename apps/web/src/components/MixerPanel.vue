<script setup lang="ts">
import type { DeckId, EQBand } from '@microdecks/core'

import { useAudioEngine } from '@/composables/useAudioEngine'

const { deckA, deckB, crossfader, updateVolume, updateCrossfader, updateEQ } = useAudioEngine()

function handleEQ(deckId: DeckId, band: EQBand, value: string): void {
  const deck = deckId === 'A' ? deckA : deckB
  const eq = { ...deck.eq, [band]: Number.parseFloat(value) }
  updateEQ(deckId, eq)
}
</script>

<template>
  <div class="mixer">
    <div class="mixer-header">Mixer</div>

    <div class="eq-section">
      <div class="eq-column">
        <label>EQ A</label>
        <div class="knob-group">
          <div class="knob-row">
            <label>Hi</label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              :value="deckA.eq.hi"
              @input="handleEQ('A', 'hi', ($event.target as HTMLInputElement).value)"
            />
          </div>
          <div class="knob-row">
            <label>Mid</label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              :value="deckA.eq.mid"
              @input="handleEQ('A', 'mid', ($event.target as HTMLInputElement).value)"
            />
          </div>
          <div class="knob-row">
            <label>Low</label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              :value="deckA.eq.low"
              @input="handleEQ('A', 'low', ($event.target as HTMLInputElement).value)"
            />
          </div>
        </div>
      </div>

      <div class="eq-column">
        <label>EQ B</label>
        <div class="knob-group">
          <div class="knob-row">
            <label>Hi</label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              :value="deckB.eq.hi"
              @input="handleEQ('B', 'hi', ($event.target as HTMLInputElement).value)"
            />
          </div>
          <div class="knob-row">
            <label>Mid</label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              :value="deckB.eq.mid"
              @input="handleEQ('B', 'mid', ($event.target as HTMLInputElement).value)"
            />
          </div>
          <div class="knob-row">
            <label>Low</label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              :value="deckB.eq.low"
              @input="handleEQ('B', 'low', ($event.target as HTMLInputElement).value)"
            />
          </div>
        </div>
      </div>
    </div>

    <div class="volumes">
      <div class="vol-row">
        <label>Vol A</label>
        <input
          type="range"
          min="0"
          max="1"
          step="0.01"
          :value="deckA.volume"
          @input="updateVolume('A', parseFloat(($event.target as HTMLInputElement).value))"
        />
      </div>
      <div class="vol-row">
        <label>Vol B</label>
        <input
          type="range"
          min="0"
          max="1"
          step="0.01"
          :value="deckB.volume"
          @input="updateVolume('B', parseFloat(($event.target as HTMLInputElement).value))"
        />
      </div>
    </div>

    <div class="crossfader-section">
      <label>Crossfader</label>
      <input
        type="range"
        min="0"
        max="1"
        step="0.01"
        :value="crossfader"
        @input="updateCrossfader(parseFloat(($event.target as HTMLInputElement).value))"
      />
      <div class="cf-labels">
        <span>A</span>
        <span>B</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.mixer {
  width: 200px;
  background: var(--bg-secondary);
  border-left: 1px solid var(--border);
  border-right: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  padding: 12px;
  gap: 12px;
}

.mixer-header {
  font-weight: 700;
  font-size: 16px;
  text-align: center;
  color: var(--accent);
}

.eq-section {
  display: flex;
  gap: 12px;
}

.eq-column {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.knob-group {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.knob-row {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.knob-row input[type='range'] {
  width: 100%;
}

.volumes {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.vol-row {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.vol-row input[type='range'] {
  width: 100%;
}

.crossfader-section {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-top: auto;
}

.crossfader-section input[type='range'] {
  width: 100%;
}

.cf-labels {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  color: var(--text-secondary);
}
</style>
