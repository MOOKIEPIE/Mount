# Mount

![Mount desktop preview](docs/preview.png)

**Everyday tools, one home.** Mount is a lightweight desktop utility hub with 142 searchable entries across seven categories. The interface is built with plain HTML, CSS and JavaScript, then wrapped in Tauri 2 so the installed app uses the operating system webview rather than shipping a full browser runtime.

## What's included

- 142 catalogued tools across Discover, Productivity, Text & Writing, Developer, Calculators, Files & Media, and Everyday.
- Local tools: calculator, unit conversions, percentage/tip/discount/tax/loan calculators, text utilities, JSON formatting, Base64 and URL encoding, password and UUID generation, timestamps, color conversion, Lorem Ipsum, Pomodoro, stopwatch, notes, checklists, date math, timezone lookup, CSV/JSON conversion, SHA-256, regex testing, Markdown preview, image resizing, random picker and world clocks.
- Web shortcuts for weather, maps, research, shopping, jobs, news, documentation and other frequently searched topics. These open the user's browser; Mount does not proxy those websites.
- Local persistence for notes, favorites, recents and checklist tasks. Export/import is available in Settings.
- Reduced-motion support, keyboard search (`Ctrl+K`), dark/light themes and responsive layout.

## Run locally

Requirements: Node.js 22+, Rust stable, and the platform prerequisites for Tauri 2.

```bash
npm install
npm test
npm run dev
```

For the desktop development window:

```bash
npm run tauri:dev
```

## Build the Windows installer

On Windows, install Node.js 22+, Rust stable, and the Visual Studio C++ Build Tools, then run:

```powershell
.\BUILD-WINDOWS.ps1
```

Or run the underlying commands directly:

```powershell
npm install
npm test
npm run tauri:build
```

The NSIS installer is written to:

`src-tauri/target/release/bundle/nsis/`

The GitHub Actions workflow in `.github/workflows/build-windows.yml` builds a Windows `.exe` when run manually or when a `v*` tag is pushed. It uploads the installer as an Actions artifact; tag builds also attach it to a GitHub Release.

## Design / runtime notes

- No frontend framework or animation library.
- No analytics, telemetry, sign-in or remote AI dependency.
- Core tools work locally. External discovery shortcuts require an internet connection and open in the default browser.
- User-created notes and checklists live in this app's local webview storage; they are not synced automatically. Use Settings → Export backup to move them between devices.
- The GitHub Actions workflow builds an unsigned installer. Windows SmartScreen may show an unfamiliar-app warning until the installer is code-signed.
