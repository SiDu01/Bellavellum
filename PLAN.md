# Bellavellum – Plan

A virtual tabletop for the DM: store maps, prepare scenes, and show them to the players
on a second monitor/TV during D&D or Pathfinder sessions. Installed on the DM's PC with the data
folder on a local disk; a portable build that runs from a USB stick still exists, but the stick
proved too slow for large maps.

## Decisions

| Topic | Decision | Why |
|---|---|---|
| App type | Electron desktop app | Same Chromium engine on every OS, so GIF/WebM/MP4/SVG/ICO render identically. Multi-window and display placement built in. |
| Language | TypeScript (strict) | |
| UI | React + Vite (via electron-vite) | Editor UI with lists, panels and properties. |
| Package manager | npm | |
| Player display | Second window, fullscreen on the external monitor/TV of the same PC | No network needed. |
| Storage | Plain files in a data folder: chosen in the installer (default `Documents\Bellavellum`), or `data/` next to the portable exe | Inspectable, backup = copy the folder. |
| Editing | Non-destructive: originals stay untouched, crop/rotate/position stored in the scene | No data loss, re-editable. |

## Data folder layout

```
<data folder>/                installed: chosen in the installer; portable: data/ next to the exe
  assets/
    maps/  props/  tokens/  effects/
  thumbs/                     generated previews, safe to delete
  display/                    smaller copies (max 4096 px) of large images for scenes, safe to delete
  trash/                      deleted assets (removable drives have no OS recycle bin)
  scenes/
    <scene-id>.json
    <scene-id>.fog.png
```

Installed (`npm run dist:setup`, Inno Setup): the installer writes the chosen folder to
`data-path.txt` next to the exe. Portable builds locate `data/` relative to their own executable
(on Windows via `PORTABLE_EXECUTABLE_DIR`, because the exe unpacks to a temp folder).

## Data model

- **Asset**: a file in `data/assets/<kind>/`, kind = map | prop | token | effect.
- **Scene** (JSON):
  - `layers[]`: ordered list; each references an asset with position, scale, rotation, crop,
    opacity, blend mode, visible flag. Maps, props and effects are all layers – that covers
    combining maps, adding props and overlaying effects with one mechanism.
    Each layer also carries its own `grids[]` (local grids on part of the map, optionally rotated)
    and `areas[]` (PF2e areas of effect), both in the layer's own px so they move with it.
  - `grid`: type (square/hex), cell size, offset, color, visible.
  - `tokens[]`: asset, position, size in cells, label.
  - `fog`: enabled flag; mask stored as `<scene-id>.fog.png`.
  - `view`: what the players see (center, zoom).

## Formats

| Format | Handling |
|---|---|
| PNG, JPG, WebP, SVG, ICO, GIF | Shown directly (`<img>`; GIF animates natively) |
| WebM, MP4 | `<video>` loop, muted. WebM can carry transparency; MP4 effects without alpha use blend mode `screen` (black background disappears) |
| PDF | On import: each page rendered to PNG with pdf.js, user picks the pages to keep |

## Rendering

- Scene = stacked DOM elements with CSS transforms (images, videos), plus one canvas for the grid
  and one for the fog.
- DM window: full editor, fog shown semi-transparent, hidden layers visible to the DM.
- Player window: same renderer, read-only, fog opaque, no UI. Receives state from the DM window
  via Electron IPC.
- DM can edit the next scene while the players still see the live one; "Go live" switches.

## Milestones

Each milestone ends with something usable and is tested on Windows (originally from a real USB stick).

1. **Skeleton** – Electron app starts from the stick, finds `data/`, opens the player window
   fullscreen on the second display. Windows portable build.
2. **Library** – drag & drop import of all formats above, PDF page import, thumbnails, sort into
   maps/props/tokens/effects, delete (to `data/trash/`).
3. **Scenes & layers** – create/save scenes, add maps/props/effects as layers, move/scale/rotate/
   crop, order, opacity, blend mode. Pan/zoom. Go live to the player window.
4. **Grid & tokens** – square/hex grid, calibrate to the map (drag over one cell), tokens snap to
   the grid.
5. **Fog of war** – cover all, reveal/hide with brush and rectangle, saved per scene.
6. **Linux build** – AppImage. (macOS deferred.)

## Out of scope (for now)

Networked players, dynamic lighting/line of sight, dice, character sheets, audio,
rules integration, cloud sync.

## Risks

- **macOS**: the build needs a Mac (or a CI runner with macOS). Without paid code signing,
  Gatekeeper blocks the first start; the user must right-click → Open once.
- **Linux**: AppImage needs the exFAT stick mounted with execute permission, and FUSE 2
  (`libfuse2`) on the target system; without it, start with `--appimage-extract-and-run`.
  Building the AppImage needs Linux/WSL (on Windows, electron-builder fails creating symlinks).
- **Size**: ~100–150 MB per OS build.
- **USB speed**: large maps and videos load too slowly from sticks, hence the installer with a local
  data folder. The portable build stays for occasional use.

## Settled

- Targets: Windows first, then Linux. macOS deferred.
- Installer with a local data folder is the main way to run it; a stick for the portable build is formatted exFAT.
