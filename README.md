# Daylight 2.2.4 — Immediate refresh fix

Replacement static PWA files for the existing Daylight GitHub Pages repository.

- Retains the existing IndexedDB database (`daylight-2`, key `state-v2`).
- Retains Solo System category progression, wallpaper, habit time fields, local journal and backup/restore.
- Refreshes all data-driven sections after state changes and forces a WebKit layout commit so updates appear without switching tabs.
- Bumps the service-worker cache to v7.

Upload the seven files to the repository root, replacing the matching files, then wait for GitHub Pages deployment. Open the app online once to receive the new cached files. Export a JSON backup before updating.
