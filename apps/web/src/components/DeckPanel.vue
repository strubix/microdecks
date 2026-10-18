<script setup lang="ts">
import type { DeckId, DeckState } from '@microdecks/core'

import { useAudioEngine } from '@/composables/useAudioEngine'
import { TransportState } from '@microdecks/core'
import { computed } from 'vue'

const { deckId, deck } = defineProps<{
  deckId: DeckId
  deck: DeckState
}>()

const { togglePlay, cue } = useAudioEngine()

const isPlaying = computed(() => deck.transport === TransportState.Playing)
const playLabel = computed(() => (isPlaying.value ? 'Pause' : 'Play'))
</script>

<template>
  <div class="deck">
    <div class="deck-header">
      <span class="deck-label">Deck {{ deckId }}</span>
    </div>
    <div class="track-info">
      {{ deck.trackName ?? 'No track loaded' }}
    </div>
    <div class="waveform-placeholder">
      <span v-if="isPlaying" class="playing-indicator">Playing</span>
    </div>
    <div class="controls">
      <button
        class="cue-btn"
        :disabled="!deck.trackName"
        title="Paused: set the cue point. Playing: back to the cue point"
        @click="cue(deckId)"
      >
        Cue
      </button>
      <button class="play-btn" :class="{ active: isPlaying }" @click="togglePlay(deckId)">
        {{ playLabel }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.deck {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 12px;
  background: var(--bg-secondary);
  gap: 8px;
}

.deck-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.deck-label {
  font-weight: 700;
  font-size: 16px;
  color: var(--accent);
}

.track-info {
  font-size: 13px;
  color: var(--text-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.waveform-placeholder {
  flex: 1;
  min-height: 80px;
  background: var(--bg-primary);
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--border);
}

.playing-indicator {
  color: var(--accent);
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 2px;
  animation: pulse 1s infinite;
}

@keyframes pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.4;
  }
}

.controls {
  display: flex;
  gap: 8px;
}

.cue-btn,
.play-btn {
  padding: 10px;
  font-weight: 700;
  font-size: 14px;
  text-transform: uppercase;
}

.cue-btn {
  flex: 1;
  border-color: var(--warning);
  color: var(--warning);
}

.play-btn {
  flex: 2;
}

.play-btn.active {
  background: var(--accent);
  border-color: var(--accent);
}
</style>
