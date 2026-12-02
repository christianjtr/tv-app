import assert from 'node:assert/strict';
import { test } from 'node:test';
import { classifyChangedPaths } from './detectChangedWorkspaces.mjs';

test('frontend-only changes select only the frontend', () => {
    assert.deepEqual(classifyChangedPaths(['app/src/App.tsx']), { frontend: true, backend: false });
});

test('backend and Docker context changes select only the backend', () => {
    assert.deepEqual(classifyChangedPaths(['server/src/main.ts', '.dockerignore']), { frontend: false, backend: true });
});

test('changes in both workspaces select both', () => {
    assert.deepEqual(classifyChangedPaths(['app/src/App.tsx', 'server/src/main.ts']), { frontend: true, backend: true });
});

test('shared types and root build inputs select both workspaces', () => {
    assert.deepEqual(classifyChangedPaths(['packages/shared-types/src/types/TVShow.ts']), { frontend: true, backend: true });
    assert.deepEqual(classifyChangedPaths(['package-lock.json']), { frontend: true, backend: true });
});

test('documentation, scripts, and workflow changes do not deploy either artifact', () => {
    assert.deepEqual(
        classifyChangedPaths(['docs/README.md', 'scripts/mockTmdb.mjs', '.github/workflows/deployment.yml']),
        { frontend: false, backend: false }
    );
});
