# GitHub Actions

[`deployment.yml`](deployment.yml) runs workflow validation, client/server lint and builds, unit tests, and Cypress on pull requests to `main`. Matching pushes to `main` also publish the frontend to the `demo` branch, build and push the backend image, and trigger its Render deployment.

See the [project README](../../README.md#ci-cd---containerization-and-deployment) for deployment details.
