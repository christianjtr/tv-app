# GitHub Actions

[`deployment.yml`](deployment.yml) runs workflow validation, client/server lint, unit tests, and Cypress on every pull request to `main`. It builds only the affected frontend or backend; shared types and root build dependencies trigger both builds. On matching pushes to `main`, it publishes the frontend to `demo` only for frontend/shared changes, and builds/pushes the backend image and triggers Render only for backend/shared changes.

See the [technical, development, and deployment guide](../../docs/technical-and-deployment.md#hosted-deployment) for deployment details.
