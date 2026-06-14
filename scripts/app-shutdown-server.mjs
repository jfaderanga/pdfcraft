#!/usr/bin/env node
/**
 * Local shutdown API for dev mode. Proxied by Next.js rewrites at /__app/*.
 */

import http from 'node:http';

const PORT = Number(process.env.SHUTDOWN_PORT || 9090);
const HOST = '127.0.0.1';

function stopServer() {
  setTimeout(() => {
    try {
      if (process.env.IN_DOCKER === 'true') {
        process.kill(1, 'SIGTERM');
        return;
      }

      const devPid = Number(process.env.PDFCRAFT_DEV_PID);
      if (Number.isFinite(devPid) && devPid > 0) {
        process.kill(devPid, 'SIGTERM');
        return;
      }

      process.kill(process.ppid, 'SIGTERM');
    } catch {
      process.exit(0);
    }
  }, 250);
}

const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.method === 'GET' && req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true }));
    return;
  }

  if (req.method === 'POST' && req.url === '/shutdown') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, message: 'Shutting down...' }));
    stopServer();
    return;
  }

  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ ok: false, error: 'Not found' }));
});

server.listen(PORT, HOST, () => {
  console.log(`[dev] Shutdown API listening on http://${HOST}:${PORT}`);
});

server.on('error', (error) => {
  if (error && typeof error === 'object' && 'code' in error && error.code === 'EADDRINUSE') {
    console.log(`[dev] Shutdown API already listening on http://${HOST}:${PORT}`);
    process.exit(0);
    return;
  }

  throw error;
});
