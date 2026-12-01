# My TV App application

Proof of concept aimed at putting into practice an e2e development cycle for an application.

> [!NOTE]  
> - :bulb: Monorepo-like project in which services can be deployed and run independently.
> - ❤️ Feel free to add any improvements or suggestions you consider.

1. [Goals](#001)
2. [Considerations](#002)
3. [Tech Stack](#003)
4. [Installation and running the project](#004)
5. [Samples](#005)
6. [Server side](#006)
7. [Tests (unit-tests and e2e)](#007)
8. [CI/CD - Containerization and Deployment](#008)
9. [Proposed follow-up work](#009)

<a name="001"></a>
### 🎯 Goals

-   Create an application that displays **trending films and TV shows** in two rails.
-   Integrate the **The Movie DB API (TMDB)** to the application.
-   Support browsing poster rails with keyboard arrows, visible carousel controls, and pointer/touch dragging.
-   Implement a CI/CD process using **GitHub Actions, Docker, and a Cloud application hosting service.**

    #### The movie DB API:

    To implement the solution, we are required to sign up [themoviedb.org](https://www.themoviedb.org/), and also **integrate it to our back-end** then, we will be able to use their API services. For further details, check the specs here [TMDB API specs](https://developer.themoviedb.org/reference/intro/getting-started).

<a name="002"></a>
### Considerations

Please, check this consideration out.

> [!IMPORTANT]
>
> -   The architecture is a **mono repo-like project** that uses **workspaces to share type definitions among the app's tiers**.
> -   The application can be either **started locally or containerized**.
> -   Each app tier, within the project, can be started for development **independently from the others**.

<a name="003"></a>
### Tech Stack

This conceptual test has been developed using the following technologies:

-   **Front-end**
    -   [React](https://react.dev/)
    -   [TypeScript](https://www.typescriptlang.org/)
    -   [Vite](https://vitejs.dev/)
    -   [Tailwind CSS](https://tailwindcss.com/)
    -   [DaisyUI](https://daisyui.com/)
-   **Back-end**
    -   [Express](https://expressjs.com/)
    -   [Node Cache](https://www.npmjs.com/package/node-cache)
    -   [Joi](https://github.com/hapijs/joi#readme)
    -   [Swagger](https://swagger.io/)
-   **Tests (Unit test and E2E)**
    -   [Jest](https://jestjs.io/)
    -   [React Testing Tools](https://testing-library.com/)
    -   [Cypress](https://www.cypress.io/)
    -   [SuperTest](https://www.npmjs.com/package/supertest)
-   **Containerization and Deployment**
    -   [Github Actions](https://docs.github.com/en/actions)
    -   [Docker](https://www.docker.com/)
    -   [Render](https://render.com/)
-   **Architecture**
    -   [NPM workspaces](https://docs.npmjs.com/cli/v10/using-npm/workspaces)

<a name="004"></a>
### Installation and running the project

The project requires:

-   [Node.js 26.13.1](https://nodejs.org/) and npm 11.20.0
-   [Docker](https://www.docker.com/)

**Clone the repository:**

```shell
git clone https://github.com/christianjtr/tv-app.git
```

**Scripts:**

From the repository root, run **npm ci** once, then build the shared types before using the scripts:

```shell
npm ci
npm run build:shared-types

# Run the entire development environment for both client and server tiers
npm run dev:app

# Run dev environment for the client-side
npm run dev:client

# Run development environment for the server-side
npm run dev:server

# Run unit tests for the client-side tier
npm run test:client

# Run e2e tests for the client-side tier
npm run test:client:cy

# Run unit tests for the server-side tier
npm run test:server

# Build shared types across the application
npm run build:shared-types

# Perform docker-compose to containerize and run the application
npm run dev:docker:build-up
```

The tracked `app/.env.local` enables client-side API mocks by default. `npm run dev:app` starts Express too, but the client will not use it unless you run `VITE_ENABLE_API_MOCK=false npm run dev:app`.

The Cypress E2E script starts the client and Express API with a local fixture-backed TMDB stub; it does not require TMDB credentials.

To preview **Episode ratings** without the API server, run `VITE_ENABLE_API_MOCK=true npm run dev:client` and open `/tv-app/tv-shows/1429`. Select a season to see its episode titles, air dates, and ratings beside the season list; seasons with no rated episodes keep their season cards but omit the episode grid. The [client fixture](./app/__fixtures__/episodeRatings.json) contains sample titles, scores, an unrated episode, and an upcoming episode.

To preview local personalization with client mocks, open Browse to choose an availability region, genres, and streaming services, add titles to My List from a detail page, and visit `/tv-app/my-list`. On wider screens, the region selector shares a row with categories while media-type and time controls sit below in amber; narrower layouts stack the region selector. Preferences and the list stay in this browser only.

**Environment variables:**

The tracked `app/.env.local` supplies client development defaults. The Docker Compose helper reads `app/.env` and `server/.env`; create those files from the client defaults and server example as needed.

| Tier   | Defaults/template | Compose helper input |
| ------ | ----------------- | -------------------- |
| client | `app/.env.local` (tracked defaults) | `app/.env` |
| server | `server/.env.example` | `server/.env` |

The production client is a static build, so `VITE_API_BASE_URL`, `VITE_APP_BASE_PATH`, and `VITE_ENABLE_API_MOCK` are build-time settings. `VITE_API_BASE_URL` is required and must include the backend `/api` prefix; the base path defaults to `/`. The GitHub Pages demo uses `VITE_API_BASE_URL=https://tv-app-nodejs-latest.onrender.com/api`, `VITE_APP_BASE_PATH=/tv-app`, and `VITE_ENABLE_API_MOCK=false`.

<a name="005"></a>
### Samples

##### Live demo

Click on the following link [GitHub page project](https://christianjtr.github.io/tv-app). 

**Note:** The demo frontend is configured to fetch catalog data from the Render-hosted backend.

##### Preview

<p align="center">
    <img src="https://github.com/christianjtr/tv-app/blob/main/samples/showcase.gif" alt="gif-demo"/>
</p>

##### Home page preview

![](./samples/home.png)

##### Detail page preview

![](./samples/detail.png)

<a name="006"></a>
### Server side

##### API specs

The server-side API follows the [OpenAPI Specification - Version 3](https://swagger.io/specification/)

The public catalog API allows up to 60 requests per client IP per minute. Search queries are limited to 200 characters; rate-limited requests return `429` with a `Retry-After` header. The limiter uses per-process memory; use a shared store if the API runs multiple instances.

```shell
# Enter the API's specs documentation by browsing to this URL.

<YOUR HOST>/api/docs
```

![](./samples/swagger.png)

<a name="007"></a>
### Tests (unit-tests and e2e)

Both services have some examples of how to develop unit tests and e2e tests (including some mocking strategies).

-   **Client-side:**

    -   Unit testing for services, react-hooks, state-less components, and the entire sections (pages).
    -   **E2E testing:** Using Cypress. (i.e.: Navigate to the search section and look for a movie).


<p align="center">
    <img src="https://github.com/christianjtr/tv-app/blob/main/samples/cy.gif" alt="gif-demo-cy"/>
</p>

-   **Server-side:**
    -   Unit testing for services, controllers, etc.
    -   **E2E testing:** Using SuperTest. (i.e.: Simulate a running back-end to perform requests).

![](./samples/server-tests.png)

<a name="008"></a>
### CI/CD - **Containerization and Deployment**

```mermaid
flowchart LR
    pr["Pull request to main"] --> checks["CI: actionlint, lint, builds, unit tests, Cypress on Chrome"]
    push["Relevant code push to main"] --> checks
    checks -->|main push only| pages["Publish static frontend to demo branch"]
    checks -->|main push only| image["Build and push backend image"]
    image --> render["Render deploys backend image"]
```

The production frontend is a static Vite build published to the `demo` branch for GitHub Pages. The Express API is bundled with esbuild, built into a Docker image, and deployed through Render.

##### Production containers

- Production Dockerfiles account for npm workspaces and shared types.
- The frontend production image serves the static Vite build from Nginx.
- The server production image runs the esbuild bundle with pruned production dependencies on Node.js.
- Docker Compose files support local development and production builds.
    - Use the tier-specific env files described above.

##### GitHub Actions

- Pull requests to `main` run actionlint, client/server lint and builds, unit tests, and Cypress in Chrome.
- Relevant code pushes to `main` publish the frontend to `demo`, push the backend image to Docker Hub, and trigger a Render deploy for that exact SHA-tagged image.
- Docker Hub credentials are provided through repository secrets.
- Set the `RENDER_DEPLOY_HOOK_URL` repository secret to the backend service's deploy hook URL in Render. Image-backed Render services do not redeploy automatically when a registry tag is pushed.

##### Render

Render hosts the production API from the backend image published by GitHub Actions. The frontend demo is a static GitHub Pages site. Each successful main-branch workflow push triggers Render with the matching commit-SHA image tag.

![](./samples/render.png)

Look at this [article on how to deploy pre-built docker images](https://docs.render.com/deploy-an-image) on their side.

-   [API service docs](https://tv-app-nodejs-latest.onrender.com/api/docs)

    The GitHub Pages frontend linked above uses this Render API, which proxies TMDB catalog requests.

![](./samples/cdci.png)

<a name="009"></a>
### Follow-up work

The dependency/action update item remains manual per [ADR 0002](./docs/adr/0002-toolchain-readiness-before-stage-3.md). The Stage 3 discovery, detail-page, and personalization decisions are recorded in [ADR 0003](./docs/adr/0003-stage-3-discovery-and-personalization.md). It is a roadmap, not blanket authorization: implement one reviewed scope at a time, following [ADR 0001](./docs/adr/0001-sequential-modernization.md).

-   Review dependency and action versions manually; revisit automation if update volume grows.
-   Keep future discovery and personalization improvements in focused, maintainer-reviewed branches.
