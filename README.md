# Rony

A local AI desktop assistant built with Tauri, React, and TypeScript. The current UI provides chat and writing actions through Ollama, conversation history in localStorage, clipboard context, browser-dependent speech features, and file helper controls.

The configured model is `llama3.2` at `http://localhost:11434/api/chat`. The app uses a 620 x 900 transparent, frameless, resizable window. Ctrl+Alt+Space is intended to toggle visibility; the tray menu provides Quit Assistant.

Native plugin permissions still need verification/configuration: the current capability file lists core/window permissions only. File actions and global shortcuts should not yet be assumed functional. See the [source-linked project map](.github/skills/rony-graphical-memory/references/project-map.md) for integration gaps and validation status.

The earlier Iron Man toy remains under `src/ironman`, but is not mounted by the current app.

## Development

Requires Node.js/npm, Rust, Windows C++ build tools, and WebView2 for Windows desktop development. Model requests require Ollama with `llama3.2` available.

```powershell
npm install
npm run tauri dev
```

`npm run dev` starts Vite on port 1420. Native functionality requires the desktop app; the current App calls Tauri APIs directly.

## Build

```powershell
npm run build
npm run tauri -- build --debug --no-bundle
```

Debug executable: `src-tauri/target/debug/rony.exe`. For a release build, omit `--debug`.

## Agent memory

Start with [AGENTS.md](AGENTS.md). The [graphical memory skill](.github/skills/rony-graphical-memory/SKILL.md) explains how to read and maintain the Mermaid architecture and data-flow diagrams, source references, and verification evidence. This project memory is separate from user chat history.
