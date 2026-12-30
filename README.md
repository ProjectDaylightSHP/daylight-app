# Daylight

A private, offline-first task planner designed for a personal iPhone Home Screen installation.

## Included
- Daily, weekly and monthly task views
- One-off, daily, weekday, weekly, monthly and selected-weekday recurrence
- Subtasks with per-occurrence completion
- Light and dark theme
- Local IndexedDB task storage
- JSON backup and restore
- Service-worker offline cache

## Publish with GitHub Pages
1. Upload all files in this folder to the root of the `daylight-app` repository.
2. In GitHub, open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select branch **main** and folder **/(root)**, then Save.
5. Wait for GitHub Pages to publish, then open the displayed HTTPS URL in Safari on your iPhone.
6. In Safari, use **Share → Add to Home Screen**. Enable **Open as Web App** if offered.
7. Open Daylight once while online and wait for it to load fully. Then test with Airplane Mode enabled.

## Privacy notes
Task content is stored in the browser's local IndexedDB database. This project contains no analytics, advertising, API keys, account credentials or app-specific data upload code. The service worker only caches same-origin app files.

The hosted site provider will still process normal web request metadata such as IP addresses when the site is visited. Public repository source is visible to everyone. Browser-local storage is not encrypted by this app, and iOS may manage or evict website storage. Export backups regularly and protect the iPhone with a passcode.

The optional Google Fonts import in `styles.css` contacts Google to load fonts. For a no-third-party-request setup, remove the first `@import` line; the app will use system fonts instead. Recommended for privacy: remove that line before publishing.
