# CraftMCP — Technical Primer

This document explains how CraftMCP works under the hood: the action lifecycle, the sandboxed runner, the MCP server,
schema generation, the AI assistant, and the editor. It is intended for contributors, power users, and anyone who wants
to understand the system deeply.

---

## Table of contents

1. [Architecture overview](#1-architecture-overview)
2. [Action anatomy](#2-action-anatomy)
3. [The action manifest](#3-the-action-manifest)
4. [The sandboxed runner](#4-the-sandboxed-runner)
5. [Built-in APIs](#5-built-in-apis)
6. [Capability enforcement](#6-capability-enforcement)
7. [Schema generation](#7-schema-generation)
8. [The MCP host](#8-the-mcp-host)
9. [Live tool updates](#9-live-tool-updates)
10. [The editor](#10-the-editor)
11. [The AI assistant](#11-the-ai-assistant)
12. [File layout on disk](#12-file-layout-on-disk)

---

## 1. Architecture overview

CraftMCP is a [Tauri](https://tauri.app) application. Tauri uses a Rust backend and a web-based frontend (React + Vite).
Two additional processes run as sidecars:

```
┌────────────────────────────────────────────┐
│  CraftMCP (Tauri / Rust)                   │
│  - UI shell                                │
│  - Action repository (read/write manifests)│
│  - Tauri IPC commands                      │
│  - AI chat (OpenAI-compatible API)         │
└────────────┬───────────────────────────────┘
             │ spawns
             ▼
┌────────────────────────────────────────────┐
│  mcp_host  (Rust sidecar)                  │
│  - MCP server (stdio + streamable HTTP)    │
│  - Watches actions directory for changes   │
│  - Calls node-runner to execute actions    │
└────────────┬───────────────────────────────┘
             │ spawns per execution
             ▼
┌────────────────────────────────────────────┐
│  node-runner  (Node.js sidecar)            │
│  - Compiles + executes action TypeScript   │
│  - Enforces capability module restrictions │
│  - Streams stdout/stderr back via IPC      │
└────────────────────────────────────────────┘
```

The Rust core handles everything that touches the filesystem, spawns child processes, manages the MCP protocol, and
makes network calls for AI. The Node.js sidecar is a narrow, sandboxed execution environment — it can only do what the
action's capability list permits.

---

## 2. Action anatomy

Every action is exactly one TypeScript file. CraftMCP imposes two structural requirements:

### 2.1 The `Params` interface

```typescript
export interface Params {
  // parameters declared here
}
```

- Must be named exactly `Params`.
- Must be exported.
- Members can be any JSON-serialisable TypeScript types: primitives, arrays, nested objects, optional fields, union
  types, enums, and JSDoc comments (which become MCP tool descriptions).
- CraftMCP reflects this interface at build-time and at runtime to generate a JSON Schema.

### 2.2 The `run` function

```typescript
export async function run(params: Params): Promise<any> {
  // implementation
}
```

- Must be named exactly `run`.
- Must be exported.
- Receives a single argument typed as `Params`.
- May return any JSON-serialisable value; the return value is passed back to the MCP client as the tool result.
- May be `async` (recommended) or synchronous.

### 2.3 Imports

Actions may import from:

- `@craftmcp/fs`, `@craftmcp/http`, `@craftmcp/shell`, `@craftmcp/os` — the built-in CraftMCP APIs
- Node.js built-ins (`fs`, `http`, `https`, `child_process`, `os`, `dns`, `net`, `path`, `url`, `util`) — subject to
  capability restrictions
- Relative paths (`./other-file`) — for multi-file helpers stored alongside the action

Third-party npm packages are **not** supported. The runner does not have access to a `node_modules` directory other than
its own internal one.

---

## 3. The action manifest

Each action lives in its own directory alongside a `action-manifest.json` file:

```json
{
  "id": "01j2k...",
  "slug": "download-live-stream",
  "name": "Download live stream",
  "description": "Downloads a live stream using yt-dlp",
  "exposed": true,
  "scope_file_system": false,
  "scope_internet": false,
  "scope_shell": true,
  "confirm_before_run": false
}
```

| Field                | Description                                                                |
|----------------------|----------------------------------------------------------------------------|
| `id`                 | Unique UUID assigned at creation. Never changes.                           |
| `slug`               | URL-safe identifier derived from the name. Used as the MCP tool name.      |
| `name`               | Human-readable display name.                                               |
| `description`        | Shown to AI clients as the tool description.                               |
| `exposed`            | When `false`, the action is hidden from the MCP server entirely.           |
| `scope_file_system`  | Grants access to filesystem APIs.                                          |
| `scope_internet`     | Grants access to internet APIs.                                            |
| `scope_shell`        | Grants access to shell execution APIs.                                     |
| `confirm_before_run` | Sets MCP `destructive` annotation and may trigger user confirmation flows. |

The directory is named `{slug}__{id}` so it is both human-readable and stable across renames.

---

## 4. The sandboxed runner

The `node-runner` sidecar is a pre-compiled Node.js process. Its job is twofold:

1. **Generate a JSON Schema** from the `Params` interface in a TypeScript file (using `ts-json-schema-generator` or
   equivalent).
2. **Execute** the `run` function with a given parameters object and stream the result back.

Communication between the Rust host and the Node runner happens over stdin/stdout using a simple JSON IPC protocol
defined in `src-tauri/runner/ipc.ts`.

### 4.1 Module patching

Before any action code is loaded, the runner patches `Module.prototype.require`. The patched version:

- Allows a fixed set of always-available modules: `path`, `url`, `util`.
- Allows capability-gated built-in modules: `fs` (FileSystem), `http`/`https`/`dns`/`net` (Internet), `child_process` (
  Shell), `os` (Os — always on).
- Routes `@craftmcp/*` imports to the built-in API implementations.
- Allows relative imports (`./` and `../`) for user-defined helper files.
- Throws `Module "X" is missing or not allowed` for anything else.

This means capability violations are caught at `require()` time, before any action code executes.

### 4.2 Console patching

The runner also patches `console.log`, `console.error`, and friends so that any output from action code is forwarded
through the IPC channel back to the Tauri app, where it appears in the Output panel in real time.

---

## 5. Built-in APIs

### `@craftmcp/fs` — FileSystem

```typescript
import { fs } from "@craftmcp/fs";

await fs.readFile(path)                          // → string
await fs.writeFile(path, content, { mkdir? })   // → void
await fs.exists(path)                           // → boolean
await fs.readdir(path)                          // → string[]
fs.resolvePath(...paths)                        // → string
await fs.delete(path, { recursive? })           // → void
```

All paths are resolved to absolute paths via `path.resolve()` before any Node.js I/O call.

### `@craftmcp/http` — Internet

```typescript
import { http } from "@craftmcp/http";

await http.request(url, { method, headers, body, timeout })  // → HttpResponse
await http.get(url, headers ?)                                // → HttpResponse
await http.post(url, body, headers ?)                         // → HttpResponse
```

`HttpResponse` has `status: number`, `headers: IncomingHttpHeaders`, and `body: string`.

### `@craftmcp/shell` — Shell

```typescript
import { shell } from "@craftmcp/shell";

await shell.exec(command, args ?, { cwd, env, streamOutput })  // → ShellResult
await shell.execOrThrow(command, args ?, options)              // → ShellResult (throws on non-zero exit)
```

`ShellResult` has `stdout: string`, `stderr: string`, and `exitCode: number`. When `streamOutput: true`, stdout and
stderr are forwarded to the Output panel in real time as well as collected.

### `@craftmcp/os` — OS

```typescript
import { os } from "@craftmcp/os";

os.info()          // → { platform, release, arch, cpuCount, totalMemory, freeMemory, hostname }
os.platform()      // → string
os.arch()          // → string
os.cpuCount()      // → number
os.totalMemory()   // → number
os.freeMemory()    // → number
os.hostname()      // → string
os.release()       // → string
```

---

## 6. Capability enforcement

Capabilities are declared in the manifest and resolved by the Rust core before spawning the runner:

```rust
pub fn capabilities(&self) -> Vec<Capability> {
    let mut cap = vec![];
    if self.manifest.scope_file_system { cap.push(Capability::FileSystem); }
    if self.manifest.scope_internet { cap.push(Capability::Internet); }
    if self.manifest.scope_shell { cap.push(Capability::Shell); }
    cap.push(Capability::Os); // always granted
    cap
}
```

The capability list is serialised and passed to the runner. The runner's module patch reads the list and builds an
`allowedBuiltins` set before any user code is loaded. If an action attempts to `require("child_process")` without the
Shell capability, it gets a runtime error immediately.

---

## 7. Schema generation

When the MCP host needs to advertise a tool, it calls the runner in schema-generation mode. The runner uses TypeScript's
compiler API to parse the action file and extract the `Params` interface, then converts it to a JSON Schema object using
`typescript-json-schema` or a comparable tool. The resulting schema is cached in the action repository and re-generated
whenever the source file changes.

The MCP `list_tools` response uses the `definitions.Params` portion of the generated schema as the tool's `inputSchema`.
Any JSDoc comments on `Params` members are included in the schema as `description` fields, which AI clients display to
help the model understand how to call the tool.

---

## 8. The MCP host

The `mcp_host` sidecar is a standalone Rust binary that runs the MCP server. It uses the [
`rmcp`](https://crates.io/crates/rmcp) crate and implements `ServerHandler`:

| MCP method   | Behaviour                                                                                                                           |
|--------------|-------------------------------------------------------------------------------------------------------------------------------------|
| `initialize` | Returns server info and spawns a background task that watches for tool-list changes                                                 |
| `list_tools` | Reads all enabled actions from the repository, fetches their schemas, and returns a `Tool` object for each                          |
| `call_tool`  | Finds the action by slug, deserialises the arguments, calls `action.execute()` which spawns the runner, and returns the JSON result |

Tool annotations are derived from the manifest:

```rust
ToolAnnotations::new()
.destructive(m.confirm_before_run | | m.scope_shell)
.open_world(m.scope_internet)
.read_only( ! m.scope_file_system & & ! m.scope_shell & & ! m.scope_internet)
```

This means AI clients automatically know whether a tool modifies state, accesses the internet, or is safe to call
without side effects.

Both **stdio** and **streamable HTTP** transports are supported. Stdio is the default (used by most AI desktop clients).
Streamable HTTP allows web-based or remote clients to connect.

---

## 9. Live tool updates

When you create, delete, rename, or edit an action, the MCP host needs to tell connected clients that the tool list has
changed. This is handled by a combination of:

1. **Directory watcher** (`watcher.rs`) — uses `notify` to watch the actions directory for filesystem changes. On any
   change it calls `notify_tools_changed()`.
2. **Tokio notify primitive** — `CraftActionServer` holds a `Lazy<Arc<Notify>>`. When `notify_tools_changed()` fires it,
   all `initialize`-spawned background tasks wake up.
3. **MCP notification** — the background task sends a `tools/list_changed` notification through the peer connection,
   prompting the client to re-call `list_tools`.

From the client's perspective, tools appear and disappear in real time without any reconnection.

---

## 10. The editor

The Monaco editor is embedded in the Tauri webview. It is configured with:

- **TypeScript language service** with `strict: false` and `ES2022` target so modern syntax works out of the box.
- **Type definitions** for `@craftmcp/fs`, `@craftmcp/http`, `@craftmcp/shell`, and `@craftmcp/os` injected as in-memory
  virtual files, giving full autocomplete and hover docs for the built-in APIs.
- **Prettier** for on-save formatting. Prettier configuration is read from `.prettierrc` if present; otherwise sensible
  defaults are used.
- **System font detection** — at startup the app queries the OS for installed monospaced fonts and offers them in the
  settings panel.
- **Configurable** font size, line height, and light/dark theme.
- Standard IDE keyboard shortcuts: format document, undo, redo, expand/shrink selection, and others.

The editor has two modes toggled by the **Edit / Ask AI** tab strip:

- **Edit** — the Monaco editor is visible and editable.
- **Ask AI** — the chat panel is shown instead (see next section). The editor remains in memory.

---

## 11. The AI assistant

The AI assistant runs inside the Tauri backend. It uses an OpenAI-compatible API (BYOK — bring your own key). You can
configure one or more models in Settings, each with its own name, model identifier, API key, optional base URL,
organisation ID, and project ID.

### System prompt

The assistant receives a system prompt that:

- Explains the `Params` / `run` file convention in detail.
- Embeds the full type signatures of all four `@craftmcp/*` APIs.
- Lists allowed Node.js built-ins per capability.
- Instructs the model to **never** embed diffs in markdown — it must call the `propose_diff` tool instead.

### Tools

The assistant has two tools:

| Tool           | Description                                                                                                                                                        |
|----------------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| `propose_diff` | Proposes a unified diff (`--- a/file`, `+++ b/file`, `@@ ... @@` format) with a one-sentence description. The UI renders this as an "Applied / Dismiss" diff card. |
| `web_search`   | Gives the assistant internet access for looking up documentation, CLI flags, API signatures, etc.                                                                  |

When the model calls `propose_diff`, the frontend applies the patch to the current editor content, shows it as a green
diff overlay, and waits for the user to accept or reject it. Applied diffs are immediately reflected in the editor.

### Conversation state

Each action has its own independent chat history. Switching between actions does not share or pollute conversation
context.

---

## 12. File layout on disk

```
~/<app data>/CraftMCP/
└── actions/
    ├── download-live-stream__01j2k.../
    │   ├── action.ts           ← TypeScript source (the action)
    │   └── action-manifest.json
    ├── echo__9xqr7.../
    │   ├── action.ts
    │   └── action-manifest.json
    └── ...
```

The `action.ts` file is what you write. The `action-manifest.json` is managed by the app. Both are plain text and safe
to edit or back up with any tool.

The `slug__id` directory naming scheme ensures that renames (which change the slug) can be detected and the directory
renamed atomically, while the immutable `id` keeps the action's identity stable.

---

## Contributing

The project is structured as a Cargo workspace with three crates:

| Crate      | Path                 | Role                                              |
|------------|----------------------|---------------------------------------------------|
| `craft`    | `src-tauri/src`      | Tauri app backend: commands, events, AI, settings |
| `common`   | `src-tauri/common`   | Shared types: actions, runner, server, editor     |
| `mcp_host` | `src-tauri/mcp_host` | Standalone MCP server sidecar                     |

The frontend lives in `src/` and is a standard Vite + React + TypeScript project.

The Node.js runner lives in `src-tauri/runner/` and is compiled to a single bundle before the Tauri build step. It is
embedded in the app as a sidecar binary.
