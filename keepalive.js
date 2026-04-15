#!/usr/bin/env node
// keepalive.js - Persistent dev server with auto-restart
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const logFile = path.join(__dirname, 'dev.log');
const pidFile = path.join(__dirname, '.server.pid');

// Truncate log on fresh start
fs.writeFileSync(logFile, '');

function log(msg) {
  const ts = new Date().toISOString();
  const line = `[${ts}] ${msg}\n`;
  fs.appendFileSync(logFile, line);
  try { process.stdout.write(line); } catch(e) {}
}

let server = null;
let restartCount = 0;
const MAX_RESTARTS = 50;

function startServer() {
  if (restartCount >= MAX_RESTARTS) {
    log('Max restarts reached');
    process.exit(1);
  }
  restartCount++;
  log(`Starting server (#${restartCount})...`);

  server = spawn('bun', ['--bun', 'run', 'dev'], {
    cwd: __dirname,
    stdio: ['ignore', 'pipe', 'pipe'],
    detached: false,
    env: { ...process.env },
  });

  server.stdout.on('data', (d) => {
    const text = d.toString().trimEnd();
    if (text) log(text);
  });
  server.stderr.on('data', (d) => {
    const text = d.toString().trimEnd();
    if (text) log('[STDERR] ' + text);
  });

  server.on('exit', (code, signal) => {
    log(`Server exited (code=${code}, signal=${signal})`);
    server = null;
    setTimeout(startServer, 3000);
  });

  server.on('error', (err) => {
    log(`Server error: ${err.message}`);
    server = null;
    setTimeout(startServer, 3000);
  });
}

// Write PID file
try { fs.writeFileSync(pidFile, process.pid.toString()); } catch(e) {}

// Handle signals
['SIGTERM', 'SIGINT', 'SIGHUP'].forEach((sig) => {
  process.on(sig, () => {
    log(`Received ${sig}, shutting down`);
    if (server) {
      try { server.kill('SIGTERM'); } catch(e) {}
    }
    try { fs.unlinkSync(pidFile); } catch(e) {}
    setTimeout(() => process.exit(0), 500);
  });
});

process.on('uncaughtException', (err) => {
  log(`Uncaught: ${err.message}`);
});

process.on('unhandledRejection', (err) => {
  log(`Unhandled rejection: ${err}`);
});

// Start
log('Keepalive started');
startServer();
