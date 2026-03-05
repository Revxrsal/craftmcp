# CraftMCP — AI Context Primer

## What is CraftMCP?

CraftMCP is a desktop app for power users and developers that lets them write small, purpose-built automation scripts —
called **actions** — and instantly expose them as tools that any AI assistant (Claude, ChatGPT, Cursor, etc.) can call.

Think of it as a personal toolkit builder. The user writes a script that does one thing (download a video, rename a
batch of files, hit an API, send a message), and CraftMCP makes that script available to their AI assistant as a native
capability — no plugins, no cloud services, no middleman.

---

## The core experience

**1. Write an action.**
The user opens CraftMCP, creates a new action, and writes a short TypeScript script in the built-in editor. Or they
describe what they want in plain English and the built-in AI assistant writes it for them.

**2. Set permissions.**
The user decides what the action is allowed to do: read/write files, access the internet, run system commands. Each
action is scoped to only what it needs.

**3. It becomes a tool.**
The moment the action is saved, it is live. Any AI assistant connected to CraftMCP can immediately see and call it. No
restart, no configuration.

**4. The AI uses it.**
When the user asks their AI assistant to do something that matches one of their actions, the assistant calls it
directly — like calling a built-in capability.

---

## Who is this for?

CraftMCP targets **technical users and developers** who use AI assistants heavily and want to extend what those
assistants can actually do. They are frustrated by the gap between "AI can write the code" and "AI can actually run the
task." CraftMCP closes that gap.

Secondary audience: **power users** who are comfortable with scripting and want their AI workflows to feel native, fast,
and private — running entirely on their own machine.

---

## What makes it different?

- **Local and private.** Everything runs on the user's machine. No cloud, no accounts, no data leaving the device.
- **Instant.** Writing an action and having it available to an AI takes minutes, not hours.
- **Minimal and beautiful.** The app is designed to be as simple and focused as possible. It does one thing and does it
  well.
- **Opinionated simplicity.** Instead of exposing the full complexity of software development, CraftMCP gives users a
  small, clean set of built-in capabilities (files, internet, shell, OS info) and gets out of the way.
- **Built-in AI editor.** Users who don't want to write code can just describe what they want. The assistant writes the
  action for them, inside the same app.

---

## The emotional promise

CraftMCP makes users feel like they have a **supercharged, personalized AI** — one that knows how to do the specific
things they need done, on their own computer, without asking for permission or sending data anywhere.

It's the difference between an AI that can *talk about* doing something and an AI that can *actually do it*.

---

## Key terms to know

| Term            | What it means                                                                                                                   |
|-----------------|---------------------------------------------------------------------------------------------------------------------------------|
| **Action**      | A single script that does one task. The basic unit of CraftMCP.                                                                 |
| **MCP**         | Model Context Protocol — the open standard that lets AI assistants call external tools. CraftMCP implements this automatically. |
| **Permissions** | Each action declares what it's allowed to access: files, internet, shell commands. A safety boundary the user controls.         |
| **Ask AI mode** | The built-in chat interface where users can describe what they want an action to do and have it written for them.               |
| **Export MCP**  | A one-click button that copies the connection config needed to hook CraftMCP up to an AI assistant.                             |
