# CraftMCP

**CraftMCP** is a minimal, beautiful TypeScript IDE that lets you write small, focused actions and instantly expose them
as tools for any AI assistant via the [Model Context Protocol (MCP)](https://modelcontextprotocol.io).

Write a TypeScript file. CraftMCP parses it, generates a JSON schema, and serves it as a live MCP server — no
boilerplate, no configuration, no framework.

![Screenshot](https://images2.imgbox.com/8e/27/XNHTcMti_o.png)

---

## What it looks like

The app is intentionally minimal. A sidebar lists your actions. The main area is a Monaco editor wired up with full
TypeScript intelligence. A properties panel on the right lets you name, describe, enable, and scope each action. An
output panel at the bottom shows live execution logs.

---

## How it works

Every action is a single TypeScript file with two exports:

```typescript
// my-action.ts
import { shell } from "@craftmcp/shell";

export interface Params {
  url: string;
  fromStart?: boolean;
  waitMinutes?: number;
}

export async function run({ url, fromStart, waitMinutes }: Params) {
  const args = [url];
  if (fromStart) args.push("--live-from-start");
  if (waitMinutes) args.push("--wait-for-video", String(waitMinutes * 60));

  const { stdout, stderr, exitCode } = await shell.exec("yt-dlp", args, { streamOutput: true });
  return { success: exitCode === 0, exitCode, output: { stdout, stderr } };
}
```

CraftMCP reads the `Params` interface, generates a JSON schema for it, and broadcasts the action as an MCP tool. When an
AI client calls the tool, CraftMCP runs the `run` function in a sandboxed Node.js process and returns the result.

---

## Built-in APIs

Actions import from scoped `@craftmcp/*` packages rather than bare Node.js modules. This keeps the surface area small
and makes capability enforcement straightforward.

| Package           | What it provides                              |
|-------------------|-----------------------------------------------|
| `@craftmcp/fs`    | Read, write, list, and delete files           |
| `@craftmcp/http`  | HTTP/HTTPS requests (GET, POST, or raw)       |
| `@craftmcp/shell` | Spawn processes and capture their output      |
| `@craftmcp/os`    | CPU, memory, hostname, platform, architecture |

Direct Node.js built-ins (`fs`, `http`, `child_process`, `os`, etc.) are also available when the corresponding
capability is enabled, but the `@craftmcp/*` wrappers are preferred.

---

## Permissions

Every action declares exactly which APIs it is allowed to touch. If an action does not have a permission, the
corresponding modules throw at runtime — they are never silently available.

| Permission      | Unlocks                                              |
|-----------------|------------------------------------------------------|
| **File System** | `@craftmcp/fs`, Node `fs`                            |
| **Internet**    | `@craftmcp/http`, Node `http`, `https`, `dns`, `net` |
| **Shell**       | `@craftmcp/shell`, Node `child_process`              |
| **OS**          | `@craftmcp/os`, Node `os` (always on)                |

Permissions are set per-action in the Properties panel and stored in a manifest file alongside the action's TypeScript
source.

---

## MCP Server

CraftMCP runs a sidecar MCP host process that speaks both **stdio** and **streamable HTTP**. It:

- Advertises all enabled actions as MCP tools with their generated JSON schemas
- Sets `destructive`, `open_world`, and `read_only` tool annotations automatically based on the action's permissions
- Sends a `tools/list_changed` notification to connected clients whenever an action is created, edited, renamed,
  enabled, or deleted — no client restart needed

To connect an AI assistant, point it at the MCP server. A one-click **Export MCP** button in the app copies the correct
configuration snippet to your clipboard.

---

## Editor features

- **Monaco editor** with full TypeScript, ES2022, and `@craftmcp/*` type definitions baked in
- **Edit mode**: write TypeScript directly with syntax highlighting, hover docs, and autocompletion
- **Ask AI mode**: describe what you want the action to do in plain English; the AI suggests code edits as unified diffs
  that you can apply or dismiss
- **Prettier** formatting on save (configurable via `.prettierrc`)
- System monospaced font detection, light/dark theme, configurable font size and line height
- IDE keybindings: format, undo/redo, expand/shrink selection, and more
- Live **Output panel** showing stdout, stderr, and execution metadata

---

## Tech stack

- **Rust + Tauri** — the application shell, sandboxing, MCP host, and all security-critical paths
- **TypeScript + React + Vite** — the UI
- **Monaco Editor** — the code editor
- **Node.js sidecar** — executes action code in an isolated process with module-level capability enforcement
- **rmcp** — the Rust MCP library used by the host process

---

## Getting started

```bash
# Install dependencies
pnpm install

# Run in development
pnpm tauri dev

# Build for production
pnpm tauri build
```

Requires Node.js, pnpm, and a Rust toolchain.

---

## Creating your first action

1. Click **+** in the sidebar to create a new action.
2. Give it a name and description in the Properties panel.
3. Enable the permissions it needs (File System, Internet, Shell).
4. Write your code in the editor — or switch to **Ask AI** and describe what you want.
5. Click **Run** to test it with custom parameters.
6. Toggle **Enabled** to expose it to your AI client.
7. Click **Export MCP** to get the connection config.
