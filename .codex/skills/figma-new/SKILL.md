---
name: figma-new
description: Create a prototype Figma file and record its URL after an explicit request or the first-time setup opt-in.
---

Create a file only on an explicit request or when `CREATE_NEW_FIGMA=true` in `.env.local` and first-time setup calls for it. An empty `FIGMA_FILE_URL` alone gives no authorization. Use the requested name (`$0` if provided).

1. Read `.proto/preflight.json`. For `codex.ok: false`, a Codex 401, or `Please run /login`, use `/login` in the current Codex terminal. Have the user complete SSO before retrying. When preflight reports the issue, reopen the project in Olympus Design Studio to refresh it. Treat Figma MCP errors separately.
2. If `figma.needsPhase` is true and `figmaMcp.ok` is false, pause until the user starts Figma Desktop Bridge and refreshes preflight from Olympus Design Studio.
3. Create the file through Figma MCP in the **Zeta Global Corp** plan. Record the returned URL on the Figma prototype file line in `AGENTS.md` and in `FIGMA_FILE_URL` in `.env.local` and, if present, `.env.global`.
4. Confirm with `✔ Figma file created: [URL]` and run `bash scripts/open-figma-mcp.sh "[THE_FILE_URL]"`. Ask the user to start **Plugins → Development → Figma Desktop Bridge** and type **continue**. Wait for that reply before another Figma MCP call.

## After the user continues

Read `FIGMA_FILE_URL` and `FIGMA_DS_URL` from `.env.local`. Inspect the prototype file once. If it has no user-authored top-level canvas, frame, or component nodes, copy only the exact App Shell node targeted by `FIGMA_DS_URL` via native Figma copy or clone. A default blank page counts as empty. Preserve an authored file as-is. Confirm with `✔ App Shell copied` or `✔ Existing Figma content preserved`.

Olympus supplies React components, tokens, and icons through its synced runtime. Keep this workflow to Figma bootstrap and leave exports, codegen, and React setup out of it.
