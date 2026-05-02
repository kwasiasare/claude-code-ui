# Architecture

## What this app is

A **desktop GUI for the Claude Code CLI**. Users who aren't comfortable with a terminal pick a project folder, type a request, and the app drives `claude` against that folder on their behalf. Claude Code does the actual coding agent work — reads files, edits code, calls tools, manages session state. This app is the chrome around it.

It is **not** a generic AWS Bedrock chat client. It is **not** a hosted web service. It is **not** an IDE. The whole value proposition is making Claude Code reachable for non-CLI users on their own machine.

## High-level shape

```
┌─ Electron main process (Node) ──────────────────────────┐
│   electron/main.js                                      │
│   ├─ creates BrowserWindow, loads renderer              │
│   ├─ opens better-sqlite3 at <userData>/database.sqlite │
│   └─ registers ipcMain.handle(...) for every operation  │
│                                                         │
│   electron/ipc/                                         │
│   ├─ db.js          schema + migrations                 │
│   ├─ auth.js        register, login (no JWT)            │
│   ├─ projects.js    CRUD                                │
│   ├─ conversations.js  CRUD + messages                  │
│   ├─ aws.js         listProfiles, save, login (spawn)   │
│   └─ chat.js        spawns `claude` CLI per turn        │
│                                                         │
│   electron/preload.js                                   │
│   └─ exposes window.api.{invoke, on, off}               │
└────────────────┬────────────────────────────────────────┘
                 │ IPC (contextBridge)
┌────────────────▼────────────────────────────────────────┐
│  Renderer (React, Vite-bundled)                         │
│  frontend/src/                                          │
│  ├─ App.jsx (HashRouter)                                │
│  ├─ services/api.js — wraps every window.api.invoke     │
│  ├─ store/useStore.js — Zustand, persists userId        │
│  └─ components/{Login, Sidebar, AwsSetup, ChatInterface}│
└─────────────────────────────────────────────────────────┘
                 │
                 ▼ on each chat turn
┌─────────────────────────────────────────────────────────┐
│  Spawned: claude --output-format stream-json -p "<msg>" │
│           [--resume <sessionId>] [--model <m>]          │
│           cwd = project.folder_path                     │
│           env: CLAUDE_CODE_USE_BEDROCK=1                │
│                AWS_PROFILE / AWS_REGION                 │
└─────────────────────────────────────────────────────────┘
                 │
                 ▼ via the AWS credential chain
       AWS Bedrock (the user's account, the user's tokens)
```

**No spawned backend. No listening ports. No HTTP between renderer and main.** Everything inside the Electron process; everything outside is either a child process invocation (`claude`, `aws`) or a native dialog (`dialog.showOpenDialog`).

## Authentication model

**App-level auth** (who can use this app on this machine):
- A `users` table in the local SQLite holds `username` + bcrypt password hash.
- This is per-machine, not org-wide. Rationale: it's a desktop app; the OS account is already the security boundary.
- No JWT, no sessions. After login, the renderer's Zustand store holds `userId`. Every IPC call passes `userId` in its payload. Main trusts the renderer because they're in the same process tree.

**AWS auth** (who can call Bedrock):
- The user runs `aws configure sso` once to set up an SSO profile in `~/.aws/config`.
- In the app, "Connect AWS" picks a profile and spawns `aws sso login --profile <name>`. AWS CLI handles the browser flow + caches tokens to `~/.aws/sso/cache/`.
- Every `claude` invocation reads those cached tokens via the standard AWS credential chain. The app stores nothing more than the profile name and region.
- When tokens expire, the user clicks Connect again. We don't try to refresh silently.

## Streaming protocol

Long-running operations (chat with Claude, AWS SSO login) follow the same pattern:

```js
// renderer
const { streamId } = await window.api.invoke('ipc:chat:send', { ... });
const off = window.api.on(streamId, (data) => {
  if (data.error)     { off(); onError(data.error); }
  else if (data.done) { off(); onDone(); }
  else if (data.chunk) onChunk(data.chunk);   // incremental text
  else if (data.event) onEvent(data.event);   // raw stream-json event
});
```

```js
// main
ipcMain.handle('ipc:chat:send', (event, payload) => {
  const streamId = `chat:stream:${randomUUID()}`;
  const sender = event.sender;
  // ...spawn child, parse stdout, sender.send(streamId, { chunk: ... }) or { done } / { error }
  return { streamId };
});
```

The handler returns immediately with the streamId; events arrive asynchronously on that channel.

## Why this architecture (and not the alternatives)

### Why not a web app

The most obvious enterprise deployment — host on Azure App Service with Entra ID SSO — was tried and abandoned in `2026-05-02`. Claude Code requires **local file system access**: it reads the user's source repo, edits files in place, runs commands in the project directory. A browser sandbox can't do any of that. File System Access API (Chromium) is not a substitute — it can grant per-folder read/write but loses the Claude Code agent's expectation of a stable cwd that persists across tool calls.

A "web frontend with a tiny native helper installed locally" was also considered: too much surface area for too little gain over a single Electron app.

The web pivot scaffold (Express + Postgres + Entra ID + Key Vault) was deleted. The decision is recorded in [`memory/app_purpose.md`](../../.claude/projects/.../memory/app_purpose.md) so it doesn't get re-derived in future sessions.

### Why not the Bedrock SDK directly

An earlier iteration (commit `c6f9e7d`) ported the AWS Bedrock SDK into the Electron main process and called `InvokeModelWithResponseStreamCommand` directly. That worked as a generic Claude chat — but it has none of Claude Code's actual features: no tool use, no file editing, no project context, no MCP, no memory. The whole reason to use Claude Code instead of plain Anthropic API IS those features.

The chat handler now spawns `claude` as a child process per turn (commit `6237113`). We let Anthropic's CLI do the agent work and just relay its stream-json events to the UI. We get every Claude Code capability for free, including ones that haven't shipped yet.

### Why not a spawned Express backend

The original architecture (commit `83ec5b1`) had Electron spawn a Node child process running Express on `localhost:3001`. The renderer hit `/api/...` over HTTP. Worked fine functionally.

Two reasons to abandon it:
1. **Cleanliness.** A separate process for IPC inside a single-user desktop app is over-engineered. SQLite and AWS SDK both run fine in the main process via `better-sqlite3` and the AWS SDK respectively. We don't need a server.
2. **Defender behavioral signals.** `Cinjo.O!cl` (cloud-classified ML) heuristically flags unsigned Electron binaries that spawn a hidden child process and listen on a TCP port. The IPC refactor removed both signals. (It didn't actually beat the ML — see [Defender](#defender-build-time-flag-cinjoocl) below — but the architecture is right anyway.)

The IPC refactor lives across commits `c6f9e7d` and `103154c`.

### Why no admin panel / audit log / cloud component

Confirmed by the user 2026-05-02: each user manages themselves on their own machine. There is no central oversight, no shared state, no cross-user reporting. The `audit_events` table from the briefly-scaffolded web pivot is gone. If those requirements come back, the deleted `web/` scaffold (Entra ID + Postgres + Express) would be a starting point.

## Data flow examples

### "User sends a chat message"

```
1. ChatInterface.jsx onSubmit
   └─ streamChat(conversationId, "refactor this function", model, ...)
2. services/api.js
   └─ window.api.invoke('ipc:chat:send', { userId, conversationId, message, model })
3. preload.js → ipcRenderer.invoke (contextBridge crossing)
4. electron/ipc/chat.js handler
   ├─ DB lookup: SELECT folder_path FROM projects WHERE id = ?
   ├─ DB lookup: SELECT sso_profile, aws_region FROM aws_credentials WHERE user_id = ?
   ├─ INSERT user message row
   ├─ spawn('claude', ['--output-format', 'stream-json', '-p', message, ...])
   │       cwd: project.folder_path
   │       env: CLAUDE_CODE_USE_BEDROCK=1, AWS_PROFILE=<...>
   ├─ stream stdout, parse line-delimited JSON events
   │   ├─ on system/init: capture session_id (for --resume next turn)
   │   ├─ on assistant: extract text → sender.send(streamId, { chunk })
   │   └─ on assistant tool_use: marker chunk so user sees activity
   ├─ on exit code 0: INSERT assistant message row, UPDATE conversations.updated_at
   └─ sender.send(streamId, { done: true })
5. Renderer receives chunks via window.api.on(streamId, cb)
   └─ store.appendToLastMessage(text)
```

### "User connects AWS"

```
1. AwsSetup.jsx mounts
   └─ listAwsProfiles() — main reads ~/.aws/config and returns SSO-enabled profiles
2. User picks profile, clicks Connect
   └─ startAwsSsoLogin(ssoProfile, onLine, onDone, onError)
3. ipc:aws:login spawns aws sso login --profile <name>
4. AWS CLI prints "Attempting to automatically open the SSO authorization page..." → stdout → renderer
5. Browser opens; user approves; CLI exits 0
6. Renderer's onDone fires → saveAwsCredentials → INSERT aws_credentials row
7. Token cache exists in ~/.aws/sso/cache/ — claude reads it next chat turn via the AWS credential chain
```

### "User creates a project"

```
1. Sidebar.jsx → click folder icon
2. pickFolder({ title, defaultPath })
3. ipc:dialog:pickFolder calls dialog.showOpenDialog with properties: ['openDirectory']
4. Native dialog → user picks C:\repos\my-app
5. setFolderPath(...)
6. Submit → createProject(name, folderPath, description)
7. ipc:projects:create INSERTs projects row, returns it
8. store.addProject(project)
```

## Component reference

### `electron/main.js`

Boot sequence: open DB, register IPC modules, create BrowserWindow.

In dev (`!app.isPackaged`), loads `http://localhost:3000` (Vite). In packaged builds, loads `process.resourcesPath/frontend/dist/index.html` (the Vite build copied via `electron-builder` extraResources).

Owns the native dialog surface (`ipc:dialog:pickFolder`).

### `electron/ipc/db.js`

Singleton better-sqlite3 connection at `app.getPath('userData')/database.sqlite`. Tables: `users`, `aws_credentials`, `projects`, `conversations`, `messages`. Schema is idempotent (CREATE IF NOT EXISTS); additive migrations run separately.

### `electron/ipc/chat.js`

The hot path. Spawns `claude --output-format stream-json --verbose -p "<msg>" [--resume <sessionId>] [--model <m>]` with cwd = project's folder, env = `{ CLAUDE_CODE_USE_BEDROCK: '1', AWS_PROFILE, AWS_REGION, ...process.env }`. Parses line-delimited JSON events from stdout, extracts text + tool_use markers as `{ chunk }` events, captures `session_id` from the first system/init event for `--resume` continuity. Surfaces stderr only on non-zero exit.

`CLAUDE_CLI_PATH` env var lets the user override the binary location (Electron on Windows can lose shell PATH).

### `electron/ipc/aws.js`

Profile discovery via `~/.aws/config` parser; SSO login via `spawn('aws', ['sso', 'login', '--profile', <name>])` with stdout/stderr streamed to the renderer.

`AWS_CLI_PATH` env var override available.

### `frontend/src/services/api.js`

Thin wrapper layer. Every export shape mirrors the prior axios-based version (`{ data: ... }` envelope) so components didn't have to change during the IPC migration. New functions: `listAwsProfiles`, `startAwsSsoLogin`, `pickFolder`.

### `frontend/src/components/AwsSetup.jsx`

SSO-only flow. Profile dropdown populated from `listAwsProfiles()`. "Connect" button drives `aws sso login` and renders its stdout in a monospace pane until the CLI exits.

### `frontend/src/components/Sidebar.jsx`

Project list + new-project form. The folder field has a folder-icon button that calls `pickFolder()` to open the native dialog.

## Defender (build-time flag: Cinjo.O!cl)

Microsoft Defender's cloud-classified `Trojan:Win32/Cinjo.O!cl` ML model false-positives on the unsigned `Claude Code UI.exe` produced by `electron-builder`. It fires regardless of:
- The IPC architecture (no spawn child / no listen port — same flag)
- Local Defender exclusions, even managed via Intune (overruled for `!cl` on devices with Tamper Protection)
- Architectural similarity to other unflagged Electron apps in the same workspace (ML is per-binary, not per-pattern)

**Build impact:** on the dev machine where Cinjo.O!cl has latched on, the NSIS pack step fails because Defender blocks reads on the freshly-built exe. The `.7z` payload is created without the binary inside, then NSIS errors out. You can produce `win-unpacked/` (raw build dir) but not `Setup.exe` until either:

1. **Code-sign with a publisher cert** (~$100/yr OV from Sectigo/SSL.com, or whatever Spreadcom already has for internal apps). Single fix; every rebuild inherits trust. This is the durable path.
2. **Add the binary's SHA-256 to Microsoft 365 Defender Indicators as Allow.** Works org-wide, takes 10–30 min to sync. Treadmill: every rebuild produces a new hash because electron-builder embeds timestamps.
3. **Build on a different machine** without this Defender policy applied.

For end-user installs (after distribution), Cinjo.O!cl will likely flag the installed exe on Defender-protected machines. End users have to "Allow on device" via Windows Security → Protection history, OR you push an indicator. Code-signing avoids both.

Detail in [`memory/defender_cinjo.md`](../../.claude/projects/.../memory/defender_cinjo.md).

## Build workarounds (Windows)

Two non-obvious patches needed to make `electron-builder` produce a Windows installer on a managed Windows 11 Enterprise device without Developer Mode:

1. `winCodeSign-2.6.0.7z` (an electron-builder dependency) contains macOS dylib symlinks that fail to extract without `SeCreateSymbolicLinkPrivilege`. We patch `electron/node_modules/app-builder-lib/out/binDownload.js` to honor `ELECTRON_BUILDER_WINCODESIGN_PATH` and pre-extract with `7za x -xr!darwin` once. The patch is in `node_modules/`, so `npm ci` wipes it.
2. `better-sqlite3` v12 has no Electron 28 prebuilds and falls back to source compile (needs C++ tools we don't have). Pinned to `11.9.1` which has `electron-v119-win32-x64` prebuilds.

Detail in [`memory/build_workarounds.md`](../../.claude/projects/.../memory/build_workarounds.md).

## Open issues / future work

- **Shell injection on Windows.** `electron/ipc/chat.js` spawns `claude.cmd` with `shell: true` (required because Node 24+ refuses to spawn `.cmd` files without a shell). User's message is passed as the `-p` argument; cmd.exe interprets shell metacharacters. Risk model is low for a single-user desktop app where the user types their own messages, but should be hardened before broader distribution. Options: pipe the message via stdin instead of as an arg, or escape arguments for cmd.exe.
- **Spawned children aren't tracked.** If the user closes the app mid-chat, the spawned `claude` process orphans and runs to completion. Should track and SIGTERM on app quit.
- **Long-prompt UX.** stream-json emits turn-level events (one event per complete assistant message), not per-token deltas. The chat doesn't feel as "live typing" as the prior Bedrock direct-stream did. Acceptable tradeoff for the Claude Code feature surface.
- **Tool-use rendering.** `chat.js` currently emits a `*[tool_name]*` italic marker so users see Claude is doing something. The `{ event }` channel forwards raw stream-json so a future renderer pass can display tool calls + results properly.
- **AWS token expiry.** No silent refresh. User clicks Connect again when tokens expire. Could be smoother with a periodic check.
- **Code-signing.** Single biggest distribution unblocker. Eventual fix: get a Windows code-signing cert and configure `electron-builder` `win.certificateFile` + `win.certificatePassword`.
- **CI.** No GitHub Actions workflows configured. The `dev` → `master` workflow currently relies on manual peer review only.
