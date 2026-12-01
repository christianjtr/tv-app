# GitHub Actions

[`deployment.yml`](deployment.yml) runs workflow validation, client/server lint and builds, unit tests, and Cypress on pull requests to `main`. Matching pushes to `main` also publish the frontend to the `demo` branch, build and push the backend image, and trigger its Render deployment.

See the [technical, development, and deployment guide](../../docs/technical-and-deployment.md#hosted-deployment) for deployment details.
