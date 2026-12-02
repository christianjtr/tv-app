import { appendFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const sharedPaths = new Set(['.nvmrc', 'package.json', 'package-lock.json', 'tsconfig.json']);

export function classifyChangedPaths(paths) {
    let frontend = false;
    let backend = false;

    for (const path of paths) {
        if (path.startsWith('app/')) frontend = true;
        if (path.startsWith('server/') || path === '.dockerignore') backend = true;
        if (path.startsWith('packages/shared-types/') || sharedPaths.has(path)) {
            frontend = true;
            backend = true;
        }
    }

    return { frontend, backend };
}

function changedPaths(baseSha, headSha) {
    if (!/^[\da-f]{40,64}$/i.test(baseSha ?? '') || !/^[\da-f]{40,64}$/i.test(headSha ?? '')) {
        throw new Error('Could not determine valid base and head commits.');
    }

    return execFileSync('git', ['diff', '--name-only', `${baseSha}...${headSha}`], { encoding: 'utf8' })
        .split('\n')
        .filter(Boolean);
}

function main() {
    let affected;
    try {
        affected = classifyChangedPaths(changedPaths(process.env.BASE_SHA, process.env.HEAD_SHA));
    } catch (error) {
        console.warn(`Could not classify changed files; building and deploying both workspaces. ${error.message}`);
        affected = { frontend: true, backend: true };
    }

    appendFileSync(process.env.GITHUB_OUTPUT, `frontend=${affected.frontend}\nbackend=${affected.backend}\n`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
