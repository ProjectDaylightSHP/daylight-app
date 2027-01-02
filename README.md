# Daylight 2.3.0

Daylight is a local-first personal growth PWA. Habits, goals, XP, journal entries, profile details, exercise logs, meals and recipes are stored in IndexedDB on this device. GitHub Pages serves only the app code.

## Update
Replace the seven files in the repository root and allow GitHub Pages to deploy. Open the app online once so the updated assets are cached for offline use. Existing Daylight data is retained by the normal update.

## Features
- Recurring habits, streaks, goals, XP and journal calendar.
- Editable profile with optional compressed profile picture and wallpaper.
- Exercise log and everyday movement ideas.
- Local nutrition diary, ingredient-based recipe builder and indicative nutrition summaries.
- Weekly activity calendar and statistics.
- Export and restore JSON backup.
- Delete Everything removes Daylight databases, recognised caches and Daylight local-storage keys for this website origin, and unregisters the matching Daylight service worker.

Nutrition values are estimates from a compact built-in reference list. Unlisted foods are not silently assigned invented values. The calorie estimate uses a standard resting-energy equation when age, height, weight and sex are supplied; otherwise a general reference is shown. Nutritional targets are informational and should be adjusted for individual needs.
