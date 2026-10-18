<script setup lang="ts">
import type { DeckId, EQBand } from '@microdecks/core'

import { useAudioEngine } from '@/composables/useAudioEngine'
import { DeckId as DeckIdEnum, EQBand as EQBandEnum, MixerMode } from '@microdecks/core'
import { computed } from 'vue'

const { deckA, deckB, crossfader, mixerMode, updateVolume, updateCrossfader, updateEQ } =
  useAudioEngine()

const isExternal = computed(() => mixerMode.value === MixerMode.External)

function percent(value: number): string {
  return `${Math.round(value * 100)}%`
}

function handleEQ(deckId: DeckId, band: EQBand, value: string): void {
  const deck = deckId === DeckIdEnum.A ? deckA : deckB
  const eq = { ...deck.eq, [band]: Number.parseFloat(value) }
  updateEQ(deckId, eq)
}
</script>

<template>
  <div class="mixer">
    <div class="mixer-header">Mixer</div>

    <div v-if="isExternal" class="hardware-banner">
      <strong>Mixing on hardware</strong>
      <span>EQ, volume and crossfader live on the external mixer. Faders below mirror it via MIDI.</span>
    </div>

    <div v-else class="eq-section">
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
              @input="handleEQ(DeckIdEnum.A, EQBandEnum.Hi, ($event.target as HTMLInputElement).value)"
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
              @input="handleEQ(DeckIdEnum.A, EQBandEnum.Mid, ($event.target as HTMLInputElement).value)"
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
              @input="handleEQ(DeckIdEnum.A, EQBandEnum.Low, ($event.target as HTMLInputElement).value)"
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
              @input="handleEQ(DeckIdEnum.B, EQBandEnum.Hi, ($event.target as HTMLInputElement).value)"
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
              @input="handleEQ(DeckIdEnum.B, EQBandEnum.Mid, ($event.target as HTMLInputElement).value)"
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
              @input="handleEQ(DeckIdEnum.B, EQBandEnum.Low, ($event.target as HTMLInputElement).value)"
            />
          </div>
        </div>
      </div>
    </div>

    <div v-if="isExternal" class="volumes">
      <div v-for="deck in [deckA, deckB]" :key="deck.id" class="vol-row">
        <label>Vol {{ deck.id }}</label>
        <div
          class="meter"
          role="meter"
          :aria-label="`Deck ${deck.id} volume on hardware`"
          aria-valuemin="0"
          aria-valuemax="1"
          :aria-valuenow="deck.volume"
        >
          <div class="meter-fill" :style="{ height: percent(deck.volume) }"></div>
        </div>
      </div>
    </div>
    <div v-else class="volumes">
      <div class="vol-row">
        <label>Vol A</label>
        <input
          class="vertical-fader"
          type="range"
          min="0"
          max="1"
          step="0.01"
          :value="deckA.volume"
          @input="updateVolume(DeckIdEnum.A, parseFloat(($event.target as HTMLInputElement).value))"
        />
      </div>
      <div class="vol-row">
        <label>Vol B</label>
        <input
          class="vertical-fader"
          type="range"
          min="0"
          max="1"
          step="0.01"
          :value="deckB.volume"
          @input="updateVolume(DeckIdEnum.B, parseFloat(($event.target as HTMLInputElement).value))"
        />
      </div>
    </div>

    <div class="crossfader-section">
      <label>Crossfader</label>
      <div
        v-if="isExternal"
        class="cf-indicator"
        role="meter"
        aria-label="Crossfader on hardware"
        aria-valuemin="0"
        aria-valuemax="1"
        :aria-valuenow="crossfader"
      >
        <div class="cf-marker" :style="{ left: percent(crossfader) }"></div>
      </div>
      <input
        v-else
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

.hardware-banner {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 8px;
  border: 1px dashed var(--accent);
  border-radius: 4px;
  font-size: 12px;
  color: var(--text-secondary);
  text-align: center;
}

.hardware-banner strong {
  color: var(--text-primary);
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.meter {
  position: relative;
  width: 8px;
  height: 120px;
  background: var(--bg-primary);
  border: 1px solid var(--border);
  border-radius: 4px;
  overflow: hidden;
}

.meter-fill {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  background: var(--accent);
}

.cf-indicator {
  position: relative;
  height: 6px;
  margin: 5px 8px;
  background: var(--bg-primary);
  border: 1px solid var(--border);
  border-radius: 3px;
}

.cf-marker {
  position: absolute;
  top: 50%;
  width: 4px;
  height: 16px;
  background: var(--accent);
  border-radius: 2px;
  transform: translate(-50%, -50%);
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
  flex-direction: row;
  justify-content: center;
  gap: 24px;
}

.vol-row {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.vertical-fader {
  writing-mode: vertical-lr;
  direction: rtl;
  height: 120px;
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
