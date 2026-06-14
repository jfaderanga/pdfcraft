#!/usr/bin/env node
/**
 * Starts the shutdown API and Next.js dev server together.
 */

import { spawn } from 'node:child_process';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const SHUTDOWN_PORT = Number(process.env.SHUTDOWN_PORT || 9090);

const children = [];
const sharedEnv = {
  ...process.env,
  PDFCRAFT_DEV_PID: String(process.pid),
  NEXT_PUBLIC_DEV_QUIT: 'true',
};

function spawnProcess(command, args, extraEnv = {}) {
  const child = spawn(command, args, {
    cwd: root,
    stdio: 'inherit',
    env: { ...sharedEnv, ...extraEnv },
  });
  children.push(child);
  return child;
}

function cleanup(code = 0) {
  for (const child of children) {
    child.kill('SIGTERM');
  }
  process.exit(code);
}

process.on('SIGINT', () => cleanup(0));
process.on('SIGTERM', () => cleanup(0));

function isShutdownAvailable() {
  return new Promise((resolve) => {
    const request = http.get(`http://127.0.0.1:${SHUTDOWN_PORT}/health`, (response) => {
      resolve(response.statusCode === 200);
    });

    request.on('error', () => resolve(false));
    request.setTimeout(500, () => {
      request.destroy();
      resolve(false);
    });
  });
}

const shutdownAvailable = await isShutdownAvailable();
if (!shutdownAvailable) {
  spawnProcess('node', ['scripts/app-shutdown-server.mjs']);
}

const nextArgs = ['dev', '--turbopack', ...process.argv.slice(2)];
const next = spawnProcess(process.execPath, [
  path.join(root, 'node_modules/next/dist/bin/next'),
  ...nextArgs,
]);

next.on('exit', (code, signal) => {
  if (signal) {
    cleanup(0);
    return;
  }
  cleanup(code ?? 0);
});
