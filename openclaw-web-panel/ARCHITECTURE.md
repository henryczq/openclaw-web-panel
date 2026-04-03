# openclaw-admin-suite Boundaries

## Single Source Of Truth

- `openclaw-china-definitions`
  - Shared static China-channel definitions and reference metadata.
  - Owns registry JSON, detail docs, examples, and shared reference docs.
- `openclaw-china-registry`
  - Shared parsing and lookup layer over `openclaw-china-definitions`.
  - Other projects should consume channel definitions from here instead of duplicating them.
- `openclaw-china-channels`
  - CLI and skill-facing operations for querying channel metadata and invoking `openclaw config/plugins ...`.
  - Should not invent a second registry or hardcode channel package metadata.
  - Skill-facing examples, details, and overview should point back to shared definitions instead of helper-local copies.
- `openclaw-china-runtime`
  - Shared host/runtime integration helpers used by both CLI and admin-side services.
- `openclaw-web-panel`
  - Web admin experience.
  - Server side may read shared registry data and runtime state.
  - UI should render server-returned channel/plugin definitions instead of maintaining duplicated package metadata.

## Config Ownership

- `openclaw-main`
  - Runtime consumer of `openclaw.json`.
  - Owns actual runtime behavior.
- `openclaw-china-channels`
  - Prefer `openclaw config get/set/unset` and `openclaw plugins ...`.
  - Avoid direct manual edits to `openclaw.json`.
- `openclaw-web-panel`
  - May read and write config through `admin-core` managers.
  - Shared metadata comes from registry packages, not from UI-local constants.

## Practical Rule

- Add a new channel once in `openclaw-china-definitions`.
- Parse and expose it through `openclaw-china-registry`.
- Let helper and panel consume the shared definition.
- Do not add a second package/install/settings mapping in `admin-ui`.

## Path Rule

- Canonical shared package paths live directly under `openclaw-admin-suite/`.
- `openclaw-web-panel/` consumes those shared packages through relative dependencies.
- Do not treat `openclaw-web-panel/`-local `openclaw-china-*` copies as the primary edit target.
