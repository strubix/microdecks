<script setup lang="ts">
import type { DeckId } from '@microdecks/core'

import { DeckId as DeckIdEnum } from '@microdecks/core'
import { useAudioEngine } from '@/composables/useAudioEngine'
import { useBrowser } from '@/composables/useBrowser'

const { files, selectedIndex, openFolder, getFile } = useBrowser()
const { loadFile } = useAudioEngine()

async function loadToDeck(index: number, deckId: DeckId) {
  const file = await getFile(index)
  await loadFile(deckId, file)
}
</script>

<template>
  <div class="browser">
    <div class="browser-header">
      <span class="title">MICRODECKS</span>
      <button @click="openFolder">Open Folder</button>
    </div>
    <div class="file-list">
      <div
        v-for="(file, index) in files"
        :key="file.name"
        class="file-item"
        :class="{ selected: index === selectedIndex }"
        @click="selectedIndex = index"
      >
        <span class="file-name">{{ file.name }}</span>
        <div class="load-buttons">
          <button class="small" @click.stop="loadToDeck(index, DeckIdEnum.A)">A</button>
          <button class="small" @click.stop="loadToDeck(index, DeckIdEnum.B)">B</button>
        </div>
      </div>
      <div v-if="files.length === 0" class="empty">No folder selected</div>
    </div>
  </div>
</template>

<style scoped>
.browser {
  background: var(--bg-secondary);
  border-bottom: 1px solid var(--border);
  max-height: 200px;
  display: flex;
  flex-direction: column;
}

.browser-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  border-bottom: 1px solid var(--border);
}

.title {
  font-weight: 600;
  font-size: 14px;
}

.file-list {
  overflow-y: auto;
  flex: 1;
}

.file-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 12px;
  cursor: pointer;
  border-bottom: 1px solid var(--border);
}

.file-item:hover {
  background: var(--bg-surface);
}

.file-item.selected {
  background: var(--bg-surface);
  border-left: 3px solid var(--accent);
}

.file-name {
  font-size: 13px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.load-buttons {
  display: flex;
  gap: 4px;
  flex-shrink: 0;
}

.small {
  padding: 2px 8px;
  font-size: 11px;
  font-weight: 700;
}

.empty {
  padding: 24px;
  text-align: center;
  color: var(--text-secondary);
}
</style>
