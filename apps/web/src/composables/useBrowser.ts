import type { AudioFileEntry } from '@microdecks/core'

import { isAudioFile } from '@microdecks/core'
import { ref } from 'vue'

const files = ref<AudioFileEntry[]>([])
const selectedIndex = ref(0)

export function useBrowser() {
  async function openFolder() {
    const dirHandle = await window.showDirectoryPicker()
    const entries: AudioFileEntry[] = []

    for await (const entry of dirHandle.values()) {
      if (entry.kind === 'file' && isAudioFile(entry.name)) {
        entries.push({ name: entry.name, handle: entry })
      }
    }

    entries.sort((a, b) => a.name.localeCompare(b.name))
    files.value = entries
    selectedIndex.value = 0
  }

  async function getFile(index: number): Promise<File> {
    const entry = files.value[index]
    return entry.handle.getFile()
  }

  function scrollSelection(delta: number) {
    const next = selectedIndex.value + delta
    if (next >= 0 && next < files.value.length) {
      selectedIndex.value = next
    }
  }

  return {
    files,
    selectedIndex,
    openFolder,
    getFile,
    scrollSelection,
  }
}
