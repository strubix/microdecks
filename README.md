# microdecks

A minimal browser-based DJ application built with WebAudio and WebMIDI APIs.

## Features (V1)

- 2 decks (A & B) with play/pause and CDJ-style cue
- 3-band EQ per deck (hi, mid, low)
- Crossfader with equal-power curve
- Volume controls per deck
- File browser using File System Access API (mp3, wav, aiff, flac)
- Several MIDI controllers at once, hot-pluggable (Xone:K3, Xone:96, Traktor Kontrol X1 MK3)
- Per-deck audio outputs and an external mixer mode (mix on a hardware mixer such as the Xone:96)
- Built-in MIDI monitor to inspect incoming messages

## Requirements

- Chrome / Chromium (required for WebMIDI and File System Access API)
- [Bun](https://bun.sh) 1.3+ (package manager, script runner and test runner; Node.js is not required)

## Getting started

```bash
git clone <repo-url> microdecks
cd microdecks
bun install
bun dev
```

Open `http://localhost:5173` in Chrome.

## Scripts

| Command         | What it does                                  |
| --------------- | --------------------------------------------- |
| `bun dev`       | Start the Vite dev server (runs on Bun)       |
| `bun run build` | Type-check and build every workspace          |
| `bun test`      | Run the unit tests (`packages/*/src/*.test.ts`) |
| `bun run check` | Lint and format with Biome                    |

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

1. Plug in one or more supported controllers
2. Open microdecks in Chrome
3. Each controller is matched by its MIDI port name and mapped; devices can be plugged in or out at any time

The **MIDI monitor** (status bar) lists the last incoming messages and every detected port. Tick
"Listen to unmapped ports" to see messages from a device that no mapping recognizes yet.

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

### Xone:96 mapping

The Xone:96 mixes in hardware, so it is used together with the external mixer mode (see below).
Its faders are mirrored in the UI. MIDI must be enabled with the MIDI 1 / MIDI 2 buttons; the default
MIDI channel is 16.

| Control           | Message   | Action                  |
| ----------------- | --------- | ----------------------- |
| Channel fader 1   | CC 0      | Volume A (display only) |
| Channel fader 2   | CC 1      | Volume B (display only) |
| Crossfader        | CC 5      | Crossfader (display)    |

### Traktor Kontrol X1 MK3 mapping

Switch the X1 to MIDI mode with **SHIFT + MODE** (it stays in MIDI mode until unplugged). The left
side controls deck A (MIDI channel 1), the right side deck B (channel 2).

| Control                 | Message     | Action                       |
| ----------------------- | ----------- | ---------------------------- |
| PLAY                    | Note 10     | Play / pause                 |
| CUE                     | Note 8      | Cue                          |
| Knobs 1-3               | CC 16-18    | EQ hi / mid / low            |
| Knob 4                  | CC 19       | Volume                       |
| Browse encoder (turn)   | CC 20       | Browse tracks                |
| Browse encoder (push)   | Note 20     | Load to the deck of that side |

## Audio outputs and external mixer mode

The output settings let you pick how the decks reach your speakers:

- **Internal**: microdecks mixes (EQ, volume, crossfader) and both decks play to one output.
- **External**: each deck plays to its own output with a flat signal, and a hardware mixer does the
  mixing. With a Xone:96, send deck A to the USB channel feeding mixer channel 1 and deck B to the
  one feeding channel 2, and set both channel sources to USB.

Chrome only shows output device names once a media permission has been granted: use
"Show device names" in the output settings.

## Limitations

- Chrome / Chromium only
- No waveform display yet (placeholder)
- The two decks run on separate audio clocks (needed for per-deck outputs), to be handled when sync lands
- No MIDI LED feedback yet
- No BPM detection or sync
- No effects

## Who's behind it

microdecks is built by **[Klamath Studio](https://klamathstudio.com/en/work)**, a web development studio based in Lyon, France.

## License

MIT © Klamath Studio. See [LICENSE](LICENSE).
