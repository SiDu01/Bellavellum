# Bellavellum

Electron virtual tabletop for the DM. Installed on the DM's PC with a local data folder (USB stick was too slow); a portable build still exists. Plan and milestones: `PLAN.md`.

## Commands

- `npm run dev` – start with hot reload
- `npm run typecheck` / `npm test` / `npm run build`
- `npm run dist:setup` – installer `dist/Bellavellum-Setup.exe` (needs Inno Setup 6)
- `npm run dist:win` – portable `dist/Bellavellum.exe`
- `npm run dist:linux` – AppImage (Linux/WSL only)

## Learnings

- Windows removable drives have no recycle bin, so deletes go to `data/trash/`, never `shell.trashItem`.
- The AppImage cannot be built on Windows (electron-builder symlink EPERM); use WSL/Linux.
- Fog masks must be fully decoded before replacing the old one, otherwise players briefly see the uncovered map.
- Animated SVG feTurbulence costs ~50 % of a CPU core per area effect; the drifting pre-rendered noise tile costs ~25 %, static noise 0 %.
