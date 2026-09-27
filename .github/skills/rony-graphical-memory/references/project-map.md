# Rony project memory

Reviewed: 2026-09-27. Baseline established from all application source files, configuration, manifests, and existing project skills. No `.git` repository is present in this workspace, so exact historical changes and their authors are unknown. Generated build output is not evidence of current source behavior.

## Current identity

Rony is a Tauri 2 desktop application with a React 19 / TypeScript frontend built by Vite 8. The mounted interface is **Local AI Helper**, which sends requests directly to a local Ollama service. The earlier procedural Three.js Iron Man toy is still in source but not mounted. No backend model proxy, multi-provider routing, screen observation, automatic active-app detection, or browser extension is implemented in the inspected application sources.

## Runtime graph

Solid arrows describe active source connections, not proof of successful runtime execution. Dotted arrows denote disconnected code or missing integration.

```mermaid
flowchart TD
    HTML["index.html"] --> Main["src/main.tsx: React StrictMode"]
    Main --> App["src/App.tsx: Local AI Helper"]
    App --> CSS["src/overlay.css"]
    App --> Prompt["buildPrompt: mode + input + context + activeApp"]
    Prompt --> Ask["askOllama: fetch, non-streaming"]
    Ask --> Ollama["localhost:11434/api/chat | llama3.2"]
    Ollama --> Result["Result + assistant message"]
    Result --> App
    App --> History["localStorage: rony-local-assistant-history"]
    History --> App
    App --> Browser["Clipboard + Web Speech APIs"]
    App --> Native["Tauri window, fs, shortcut, opener APIs"]
    Rust["src-tauri/src/main.rs"] --> Lib["src-tauri/src/lib.rs"]
    Lib --> Plugins["fs + global-shortcut + opener plugins"]
    Lib --> Tray["Tray: Quit Assistant"]
    Native --> Plugins
    Caps["capabilities/default.json: core/window only"] -.-> Plugins
    App -.-> Viewer["IronManViewer.tsx: NOT mounted"]
    Viewer --> Model["buildIronMan.ts: procedural meshes"]
    Viewer --> Animator["animator.ts: idle / thinking / speaking"]
    Interactive["Interactive.tsx: NOT mounted"] --> Hit["hitTest.ts: invoke set_interactive"]
    Hit -.-> Missing["No Rust set_interactive command registered"]
```

| Area | Source and contract |
| --- | --- |
| Mounting | [index.html](../../../../index.html), [main.tsx](../../../../src/main.tsx): one App under StrictMode. |
| Assistant | [App.tsx](../../../../src/App.tsx): owns state, prompt construction, requests, history, visibility, clipboard, voice, and file actions. |
| Model | `askOllama` in App: hardcoded `llama3.2`, temperature 0.4, `stream: false`; sends system message plus the entire accumulated history. |
| Persistence | `loadHistory` and messages effect in App: JSON array under `rony-local-assistant-history`. Only checks that parsed data is an array. UI displays last six messages, but storage and requests retain all messages. |
| Native startup | [main.rs](../../../../src-tauri/src/main.rs) calls [lib.rs](../../../../src-tauri/src/lib.rs). Plugins initialize here; tray has a quit action only. |
| Window | [tauri.conf.json](../../../../src-tauri/tauri.conf.json): label `overlay`, 620 x 900, transparent, frameless, no shadow, always on top, resizable, taskbar entry enabled; CSP is null. |
| Permissions | [default.json](../../../../src-tauri/capabilities/default.json): targets `overlay`; core defaults plus dragging, show/hide, focus, always-on-top. No fs, global-shortcut, or opener permissions listed. |
| Styling | [overlay.css](../../../../src/overlay.css): dark translucent scrolling panel, 20px inset, maximum width 580px. [App.css](../../../../src/App.css) is leftover template styling and is not imported by the active app. |
| Retained character | [IronManViewer.tsx](../../../../src/ironman/IronManViewer.tsx), [buildIronMan.ts](../../../../src/ironman/buildIronMan.ts), [animator.ts](../../../../src/ironman/animator.ts): 64 x 80 default canvas, native left-drag, procedural geometry, 30 fps cap, hover greeting, resource cleanup. No live connection to assistant state. |
| Retained hit testing | [Interactive.tsx](../../../../src/components/Interactive.tsx) calls [hitTest.ts](../../../../src/hitTest.ts). Not mounted; its claimed Rust polling loop is absent from current backend. |
| Dependencies/build | [package.json](../../../../package.json), [Cargo.toml](../../../../src-tauri/Cargo.toml), and lockfiles define dependencies. [vite.config.ts](../../../../vite.config.ts) uses strict port 1420; Tauri serves `dist` for production. |

## Request and context flow

```mermaid
flowchart LR
    Typed["Typed request"] --> Input["input state"]
    Clipboard["Clipboard read"] --> Input
    Clipboard --> Context["context state"]
    File["Read file via fs plugin"] --> Context
    File --> Input
    Speech["Speech recognition transcript"] --> Input
    Input --> Build["buildPrompt"]
    Context --> Build
    Manual["Manual activeApp field"] --> Build
    Mode["chat / rewrite / summarize / expand / shorten / code / email"] --> Build
    Build --> Messages["Append user prompt to history"]
    Messages --> Fetch["Ollama request"]
    Fetch --> Reply["Append assistant reply + set result"]
    Reply --> Speak["Speech synthesis if voice enabled"]
    Reply --> Save["Explicit Write file: response or input"]
```

Ask and quick actions use separate handlers with similar request logic. Non-chat mode chips immediately run their action when input exists. Only the Ask button is disabled while busy; quick actions can overlap requests. Failures leave the appended user prompt in history and display an error in the result.

Clipboard/file text seeds input only if input is empty. Activation can append clipboard text to existing context. Speech recognition appends text to input but does not submit. Active app is a user-editable string; the Set app context button resets it to a fixed label. File writing uses the current `response || input`, so status/error text can also become file content. These are observed code behaviors, not desired future requirements.

## Visibility and native boundary

```mermaid
stateDiagram-v2
    [*] --> Visible
    Visible --> Hidden: Hide or Ctrl+Alt+Space
    Hidden --> Visible: Ctrl+Alt+Space if registered
    Visible --> Exit: Tray Quit Assistant
    Hidden --> Exit: Tray Quit Assistant
```

Activation shows and focuses the native window, optionally starts recognition after 250ms, and tries to read the clipboard. The shortcut effect re-registers when `isOpen` changes. It captures `voiceEnabled` without including it in dependencies, so the activation setting can be stale until the effect reruns. A DOM keydown fallback is installed too, but cannot normally reopen a hidden native window. The rendered Open AI button lives inside that hidden window and is therefore not an independent desktop launcher.

## Gaps to verify before relying on features

These are source findings; they were not fixed by the memory task.

- **Plugin permissions:** Rust initialization and frontend imports exist, but the capability file lacks plugin grants/scopes. File access, global shortcut registration, and opening paths need native verification and appropriate narrowly scoped permissions before being described as working.
- **Browser preview:** App invokes Tauri APIs without the `isTauri()` guard used in the retained viewer. Browser preview is not a reliable native integration test and may encounter unavailable API errors.
- **Voice:** recognition depends on the WebView/browser implementation. Local Ollama inference does not establish that speech recognition runs offline.
- **Reopening:** native shortcut failure can leave Hide without an in-app recovery route; tray currently exposes only Quit.
- **Concurrent requests:** quick actions can race and replace history from captured state. No abort, timeout, or request serialization is implemented.
- **Legacy code:** `set_interactive` has no backend implementation; do not describe click-through as supported. Character animation is not connected to model or speech state.
- **Routing:** [.github/skills/omniroute/SKILL.md](../../omniroute/SKILL.md) describes guidance for future routing tasks, not an implemented gateway. Existing [Ponytail guidance](../../ponytail/SKILL.md) favors minimal changes.

## Validation and next-agent checks

Commands from the project root:

```powershell
npm run build
cargo check --manifest-path src-tauri/Cargo.toml --locked --offline
npm run tauri dev
```

There is no test or lint script in package.json. On 2026-09-27, `npm run build` passed (TypeScript and Vite production build); the initial sandbox attempt hit `spawn EPERM`, and the approved rerun succeeded. `cargo check --manifest-path src-tauri/Cargo.toml --locked --offline` passed. The skill validator passed and all Markdown links in the memory and entry points resolved. Mermaid diagrams were checked against source relationships but not visually rendered. Native runtime, Ollama availability, voice, file access, and hotkey behavior have not been tested in this review. Existing executables do not prove this source is working.

For future native changes, verify show/hide/reopen and tray exit in the desktop app. For request changes, verify one successful request and an unavailable-model/service case; avoid using private clipboard or file content as test fixtures. Record executed outcomes here without turning proposed checks into claims of success.

