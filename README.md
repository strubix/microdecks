# microdecks

A minimal browser-based DJ application built with WebAudio and WebMIDI APIs.

## Features (V1)

- 2 decks (A & B) with play/pause
- 3-band EQ per deck (hi, mid, low)
- Crossfader with equal-power curve
- Volume controls per deck
- File browser using File System Access API (mp3, wav, aiff, flac)
- MIDI controller support (Allen & Heath Xone K3)

## Requirements

- Chrome / Chromium (required for WebMIDI and File System Access API)
- Node.js 20+
- pnpm 9+

## Getting started

```bash
git clone <repo-url> microdecks
cd microdecks
pnpm install
pnpm dev
```

Open `http://localhost:5173` in Chrome.

## Project structure

```
microdecks/
  apps/web/          # Vue 3 + Vite application
  packages/core/     # Shared types, event bus, helpers
  packages/audio/    # WebAudio engine (decks, EQ, mixer)
  packages/midi/     # WebMIDI access and routing
  packages/mappings/ # MIDI controller mappings
```

## Connecting a MIDI controller

1. Plug in your Allen & Heath Xone K3
2. Open microdecks in Chrome
3. The controller is auto-detected and mapped

### Xone K3 mapping

| Control   | Action          |
| --------- | --------------- |
| Pad 1     | Play Deck A     |
| Pad 2     | Play Deck B     |
| Fader     | Crossfader      |
| Knobs 1-3 | EQ A (hi/mid/low) |
| Knobs 4-6 | EQ B (hi/mid/low) |
| Fader L   | Volume A        |
| Fader R   | Volume B        |
| Encoder   | Browse tracks   |
| Pad 5     | Load to Deck A  |
| Pad 6     | Load to Deck B  |

## Limitations

- Chrome / Chromium only
- No waveform display yet (placeholder)
- Single MIDI controller support
- No BPM detection or sync
- No effects

## License

MIT
