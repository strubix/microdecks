<script setup lang="ts">
import BrowserPanel from '@/components/BrowserPanel.vue'
import DeckPanel from '@/components/DeckPanel.vue'
import MidiStatus from '@/components/MidiStatus.vue'
import MixerPanel from '@/components/MixerPanel.vue'
import { DeckId } from '@microdecks/core'
import { useAudioEngine } from '@/composables/useAudioEngine'
import { useMidiController } from '@/composables/useMidiController'
import { onMounted } from 'vue'

const { deckA, deckB } = useAudioEngine()
const { setupMidi, bindEvents } = useMidiController()

onMounted(() => {
  bindEvents()
  setupMidi()
})
</script>

<template>
  <div class="app-layout">
    <BrowserPanel />
    <div class="decks-row">
      <DeckPanel :deck-id="DeckId.A" :deck="deckA" />
      <MixerPanel />
      <DeckPanel :deck-id="DeckId.B" :deck="deckB" />
    </div>
    <MidiStatus />
  </div>
</template>

<style scoped>
.app-layout {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.decks-row {
  flex: 1;
  display: flex;
  min-height: 0;
}
</style>
