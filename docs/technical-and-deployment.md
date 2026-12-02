# Technical, development, and deployment guide

This document covers how the project is implemented and operated. The root [README](../README.md) is the product overview.

## Architecture

```mermaid
flowchart LR
    browser["React SPA"] -->|"JSON over /api"| api["Express API"]
    api -->|"TMDB v3"| tmdb["The Movie Database"]
    browser --> local["Browser localStorage"]
    api --> cache["In-process response cache"]
```

- **Client:** React 19, TypeScript, Vite, React Router, Tailwind CSS, DaisyUI, and Embla for the Home carousel.
- **API:** Express 5 and TypeScript. It validates requests and upstream response shapes, maps TMDB data into shared types, and caches responses in process.
- **Shared models:** `packages/shared-types` is an npm workspace consumed by the client and server.
- **Storage:** preferences and My List use browser `localStorage`; there is no user account or database.
- **API reference:** [live Swagger UI](https://tv-app-nodejs-latest.onrender.com/api/docs/).

The API includes Browse catalogs and regional filters, title search and details, credits, TV season episode ratings, season watch providers, and Top Picks. The deployed OpenAPI reference enumerates the catalog API routes and their main parameters and status codes. It defines response envelopes for Browse pages, country options, and episode ratings; Browse result item shapes and most other responses are not fully schema-typed.

Catalog requests are limited to 60 per client IP per minute. Search queries are limited to 200 characters. Rate limiting and caching use process memory, so they are not shared across multiple server instances.

## Local development

### Requirements

- Node.js `26.13.1` and npm `11.20.0` (also recorded in `.nvmrc` and the root package manifest).
- Docker only if you want to run the Compose environment.

### Install and start the client

From the repository root:

```sh
npm ci
npm run build:shared-types
npm run dev:client
```

Open [http://localhost:3000/tv-app](http://localhost:3000/tv-app). The tracked `app/.env.local` enables client API mocks by default, so this client-only preview does not need TMDB credentials or the Express server.

### Run the client with the Express API

Create `server/.env` using the variable names in `server/.env.example` and provide a TMDB API Read Access Token:

```dotenv
NODE_ENV=development
SERVER_PORT=3001
CACHE_STDTTL=300
TMDB_BASE_URL=https://api.themoviedb.org
TMDB_API_VERSION=3
TMDB_API_ACCESS_TOKEN=replace-with-your-tmdb-bearer-token
TMBD_SECURE_BASE_URL_IMAGE=https://image.tmdb.org/t/p
```

Then start both tiers with client mocks disabled:

```sh
VITE_ENABLE_API_MOCK=false npm run dev:app
```

The server loads `server/.env`; the client calls `http://localhost:3001/api`. The variable name `TMBD_SECURE_BASE_URL_IMAGE` is spelled that way in the current server configuration.

### Environment variables

| Variable | Tier | Purpose |
| --- | --- | --- |
| `VITE_API_BASE_URL` | Client | API base URL, including `/api`; required for a production client build. |
| `VITE_APP_BASE_PATH` | Client | Client deployment path. GitHub Pages uses `/tv-app`. |
| `VITE_APP_SERVER_PORT` | Client | Vite development server port; defaults to `3000`. |
| `VITE_ENABLE_API_MOCK` | Client | `true` for the local mock preview; `false` to call Express. |
| `SERVER_PORT` | Server | Express listening port; use `3001` to match the local client defaults. |
| `CACHE_STDTTL` | Server | Cache lifetime in seconds; defaults to `300`. |
| `TMDB_BASE_URL` | Server | TMDB API host, normally `https://api.themoviedb.org`. |
| `TMDB_API_VERSION` | Server | TMDB API version, currently `3`. |
| `TMDB_API_ACCESS_TOKEN` | Server | TMDB Bearer token. Keep it server-side and out of Git. |
| `TMBD_SECURE_BASE_URL_IMAGE` | Server | TMDB image host, normally `https://image.tmdb.org/t/p`. |

Vite settings are embedded at build time. Never place the TMDB token in a `VITE_` variable or the frontend bundle.

### Docker Compose

The development helper reads `server/.env` and `app/.env`:

```sh
cp app/.env.local app/.env
cp server/.env.example server/.env
# Edit both files with local values; set VITE_ENABLE_API_MOCK=false to use Express.
npm run dev:docker:build-up
```

The production Compose file is `docker-compose.prod.yml`. It builds an Nginx-served static client on port `8080` and the Node API on the configured `SERVER_PORT` (use `3001` for local testing). Supply the client and server variables above to Compose before running it:

```sh
docker compose -f docker-compose.prod.yml up --build
```

The normal hosted deployment is performed by GitHub Actions and Render, not by running this Compose command.

## Checks and tests

Run from the repository root:

```sh
npm run lint --prefix app
npm run lint --prefix server
npm run build:shared-types
npm run build --prefix app
npm run build --prefix server
npm run test:client
npm run test:server
npm run test:client:cy
```

The Cypress wrapper starts Vite, the compiled Express API, and a fixture-backed TMDB stub. It runs Cypress in Chrome and does not require TMDB credentials. The server unit and integration tests also run from `npm run test:server`.

## Hosted deployment

### Live services

- **Frontend:** [christianjtr.github.io/tv-app](https://christianjtr.github.io/tv-app/)
- **Backend API and OpenAPI docs:** [tv-app-nodejs-latest.onrender.com/api/docs](https://tv-app-nodejs-latest.onrender.com/api/docs/)

### GitHub Actions

The workflow is [`.github/workflows/deployment.yml`](../.github/workflows/deployment.yml).

```mermaid
flowchart LR
    pr["Pull request to main"] --> checks["Validate workflows, lint, unit tests, Cypress, affected builds"]
    push["Matching source/config push to main"] --> checks
    checks -->|"main push; frontend/shared changes"| pages["Build static client and publish demo branch"]
    checks -->|"main push; backend/shared changes"| image["Build and push SHA-tagged API image"]
    image --> hook["Trigger Render deploy hook"]
```

- Every pull request to `main`, including documentation-only PRs, runs actionlint, both lint jobs, client/server unit tests, and Cypress in Chrome. The production client and server builds run only when their workspace is affected.
- Matching source/config pushes to `main` run the same checks. Changes under `app/**` publish the frontend; changes under `server/**` or the root Docker ignore file publish the backend image and trigger Render.
- Changes to shared types, root dependencies, the Node pin, or the root TypeScript config build and deploy both workspaces. If changed-file detection cannot determine the diff, it safely selects both.
- The production frontend is built with `VITE_API_BASE_URL=https://tv-app-nodejs-latest.onrender.com/api`, `VITE_APP_BASE_PATH=/tv-app`, and `VITE_ENABLE_API_MOCK=false`.
- Repository secrets required by deployment are `DOCKERHUB_USERNAME`, `DOCKERHUB_TOKEN`, and `RENDER_DEPLOY_HOOK_URL`. Secret values must never be committed.
- Dependency and GitHub Action version updates remain manual per [ADR 0002](adr/0002-toolchain-readiness-before-stage-3.md).

### Historical API documentation screenshot

This screenshot was captured from the deployed Swagger UI on December 1, 2026, before the OpenAPI title was corrected. The live API reference above is authoritative.

![Swagger UI with Browse, movie, and TV endpoints, captured December 1, 2026](../samples/technical/api-docs.jpeg)

### Historical technical and deployment captures

The following captures were present in the earlier README and are retained for context. They predate the current Browse API and deployment workflow; use the live API reference and workflow file above for current behavior.

<details>
  <summary>Earlier Swagger, CI, deployment, and test captures</summary>
  <p><strong>Earlier API reference:</strong></p>
  <img src="../samples/swagger.png" alt="Earlier Swagger screenshot before Browse endpoints were added">
  <p><strong>Earlier workflow and hosting dashboard:</strong></p>
  <img src="../samples/cdci.png" alt="Earlier CI, secrets, hosting, and container dashboard capture">
  <p><strong>Earlier hosting status:</strong></p>
  <img src="../samples/render.png" alt="Earlier Render free-instance status notice">
  <p><strong>Earlier server test output and Cypress recording:</strong></p>
  <img src="../samples/server-tests.png" alt="Earlier server test output">
  <img src="../samples/cy.gif" alt="Earlier Cypress browser test recording">
</details>
