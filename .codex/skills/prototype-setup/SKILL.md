---
name: prototype-setup
description: Read Olympus Design Studio preflight and finish the first-time setup of a scaffolded Olympus prototype.
---

Read `.proto/preflight.json`. Olympus Design Studio already checks authentication and supplies the components, icons, tokens and starter shell. If preflight is missing, open the project in Olympus Design Studio. If `designSystem.needsRefresh` is true, use **Olympus Design Studio → Refresh design system**. A ready project has both `designSystem.ok` and `devServer.ready`. Report an unready dev server separately from design-system status.

- Skip the Figma phase when `figma.needsPhase` is false.
- When the Figma phase is needed and `figmaMcp.ok` is false, ask the user to start Figma Desktop Bridge and rerun preflight.
- If `figma.createNewFigma` is true and `figma.fileUrl` is empty, follow `/figma-new` for authorized creation, the bridge handoff, and the native App Shell copy. Keep the existing Figma file when one is linked.

If the request includes UI, use `/design-system-guard` and follow `/prototype-screen-to-page` for whole pages. The existing shell and route are the starting point.

On completion, confirm setup and include the design-system commit and dev URL from preflight.
