# TonmAI Vegetation Management — Frontend

React frontend for the TonmAI system: a GIS-based vegetation management and
power-outage risk platform for the Provincial Electricity Authority (PEA) of
Thailand. It visualizes corridor/pole/device data on an interactive map,
manages tree-trimming plans and scenarios, and tracks budgets, built on top
of the `api` and `back_risk` services in this workspace.

## Outline of this README

- [Installation Instructions](#installation-instructions)
- [Running the App](#running-the-app)
- [Project Structure](#project-structure)
- [Environment Configuration](#environment-configuration)
- [Key Technologies](#key-technologies)

## Installation Instructions

1) Clone this repo and `cd` into it.

2) Install dependencies. This project uses **pnpm** (preferred) — a
   `pnpm-lock.yaml` is committed and kept in sync with `package.json`. Plain
   `npm install` also works (no `package-lock.json` is committed, so npm will
   resolve fresh against `package.json`), but don't mix package managers on
   the same checkout.

    ```bash
    pnpm install
    ```

   `postinstall` runs `patch-package` automatically — if `patches/` ever
   gains entries, they're applied at this step.

## Running the App

```bash
pnpm start            # default environment (.env)
pnpm start:dev        # development environment (.env.dev)
pnpm start:staging    # staging environment (.env.staging)
```

Building for production:

```bash
pnpm build            # default
pnpm build:dev
pnpm build:staging
```

Tests:

```bash
pnpm test
```

## Project Structure

```
src/
├── ComponentsPage/
│   ├── Main/            # Top-level pages (Admin, Data, Manage, Map, MapGeneral, Value)
│   ├── Sub/              # Reusable sub-components (charts, tables, map components, navbar)
│   ├── Sub_Query/        # React Query hooks for API calls, organized by domain
│   └── Sub_config/       # Config/formatting utilities
├── services/             # API service modules (axios), auth context, protected routes
└── ComponentsStyles/     # Component-specific CSS, custom fonts
```

## Environment Configuration

- `.env` — default environment
- `.env.dev` — development (`dev-tonmai-tcc.pea.co.th`)
- `.env.staging` — staging
- Loaded via `env-cmd`; the key variable is `REACT_APP_API_URL`, pointing at
  the `api` service for that environment.

## Key Technologies

- **React 19** with Create React App (`react-scripts`)
- **react-router-dom** for routing with role-based protected routes
  (levels A/B/C)
- **@tanstack/react-query** for API state management
- **MapLibre GL** (via `react-map-gl/maplibre`) + **deck.gl** for the
  interactive GIS map, Bootstrap 5 + React Bootstrap for UI
- **Keycloak** (`keycloak-js`) for SSO authentication
- All API calls go through `axios`, with base URL from `REACT_APP_API_URL`

### maplibre-gl worker files

`public/maplibre-gl-worker.js` and `public/maplibre-gl-shared.js` are build
artifacts copied from `node_modules/maplibre-gl/dist/` (renamed from `.mjs`
to `.js` so they're served with the right content-type, and the worker's
import path is patched to match). maplibre-gl loads its background worker as
an ES module that CRA's webpack build won't bundle or emit on its own — if
`maplibre-gl` is ever upgraded, **re-copy both files** from the new version's
`dist/` folder and keep the worker's internal `import ... from
"./maplibre-gl-shared.js"` path in sync, or map rendering/data layers will
silently break.
