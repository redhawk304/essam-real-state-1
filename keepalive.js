const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

const logFile = path.join(__dirname, 'dev.log');
const logStream = fs.createWriteStream(logFile, { flags: 'w' });

function log(msg) {
  const ts = new Date().toISOString();
  const line = `[${ts}] ${msg}\n`;
  logStream.write(line);
  process.stdout.write(line);
}

function ping() {
  return new Promise((resolve) => {
    const req = http.get('http://127.0.0.1:3000/', { timeout: 5000 }, (res) => {
      res.resume();
      resolve(res.statusCode === 200);
    });
    req.on('error', () => resolve(false));
    req.on('timeout', () => { req.destroy(); resolve(false); });
  });
}

let server = null;
let restartCount = 0;
const MAX_RESTARTS = 100;

function startServer() {
  if (restartCount >= MAX_RESTARTS) {
    log('Max restarts reached, exiting');
    process.exit(1);
  }
  restartCount++;
  log(`Starting server (restart #${restartCount})...`);

  server = spawn('bun', ['run', 'dev'], {
    cwd: __dirname,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env },
  });

  server.stdout.on('data', (d) => log(d.toString().trimEnd()));
  server.stderr.on('data', (d) => log(d.toString().trimEnd()));

  server.on('exit', (code) => {
    log(`Server exited with code ${code}`);
    setTimeout(startServer, 3000);
  });
}

// Start server
startServer();

// Keep-alive pinger every 3 seconds
setInterval(async () => {
  const alive = await ping();
  if (!alive && server && server.exitCode !== null) {
    log('Server process gone, restart will happen automatically');
  }
}, 3000);

// Handle signals
['SIGTERM', 'SIGINT', 'SIGPIPE'].forEach((sig) => {
  process.on(sig, () => {
    log(`Received ${sig}, shutting down`);
    if (server) server.kill();
    logStream.end();
    process.exit(0);
  });
});

log('Keepalive started');
