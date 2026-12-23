# Mount

![Mount desktop preview](docs/preview.png)

**Everyday tools, one home.** Mount is a lightweight desktop utility hub with 151 searchable entries across eight categories. The interface is built with plain HTML, CSS and JavaScript, then wrapped in Tauri 2 so the installed app uses the operating system webview rather than shipping a full browser runtime.

## What's included

- 151 catalog entries across Gaming, Discover, Productivity, Text & Writing, Developer, Calculators, Files & Media, and Everyday.
- Local tools: calculator, unit conversions, percentage/tip/discount/tax/loan calculators, text utilities, JSON formatting, Base64 and URL encoding, password and UUID generation, timestamps, color conversion, Lorem Ipsum, Pomodoro, stopwatch, notes, checklists, date math, timezone lookup, CSV/JSON conversion, SHA-256, regex testing, Markdown preview, image resizing, random picker and world clocks.
- Web shortcuts for weather, maps, research, shopping, jobs, news, documentation and other frequently searched topics. These open the user's browser; Mount does not proxy those websites.
- Local persistence for notes, favorites, recents and checklist tasks. Export/import is available in Settings.
- Reduced-motion support, keyboard search (`Ctrl+K`), dark/light themes and responsive layout.

## Gaming

- Open **Instant replay → Start replay** and choose a game window or screen. While sharing, press **Ctrl + Shift + F8** to save the latest footage to **Videos → Mount**, or click **Replay on → Save clip**. If another app owns the shortcut, use the button. Closing the panel leaves replay on. **Stop & clear** ends sharing and discards unsaved footage.
- Clips are video-only VP8 WebM files, up to 720p at 24 fps. The opt-in buffer keeps up to 30 seconds with a 12 MiB encoded-data limit. Clips start at a keyframe and can be shorter during startup or under the byte limit. A recent WebView2 with screen capture and WebCodecs is required. If unavailable, enable background recording in Windows Gaming settings and use Game Bar in supported games.
- **File compressor** in the desktop app creates a new ZIP from selected files. Choose a new name in the save dialog. It processes one input at a time and skips overwriting existing archives. Video files and compressed game assets may see little size reduction.
- Try Aim trainer, Reaction test, Click speed, Frame time, Team builder, Sensitivity converter or Crosshair maker. The crosshair exports a transparent PNG.

## Shortcuts and performance

Press **Ctrl + K** to search the whole catalog. Use **Local** for built-in tools or **Web** for external services. A website shortcut displays its domain and opens the HTTPS address in your default browser. Search queries are sent only when submitted. Favorites and recent tools use the same destinations.

The grid renders 12 tools per page. Tool modules load on demand, and closing a tool releases its timers and previews. After five seconds out of focus, Mount requests lower memory usage from supported Windows webviews unless replay is active. Actual memory use depends on the webview runtime, GPU, screen size and workload.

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

The GitHub Actions workflow in `.github/workflows/build-windows.yml` builds a Windows `.exe` on the `mount-1.1` branch, when run manually, or when a `v*` tag is pushed. It uploads the installer as an Actions artifact; tag builds also attach it to a GitHub Release.

## Design / runtime notes

- No frontend framework or animation library.
- No analytics, telemetry, sign-in or remote AI dependency.
- Core tools work locally. External discovery shortcuts require an internet connection and open in the default browser.
- User-created notes and checklists live in this app's local webview storage; they are not synced automatically. Use Settings → Export backup to move them between devices.
- The GitHub Actions workflow builds an unsigned installer. Windows SmartScreen may show an unfamiliar-app warning until the installer is code-signed.
