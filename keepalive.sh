#!/bin/bash
cd "$(dirname "$0")"
while true; do
  echo "[$(date)] Starting dev server..."
  node node_modules/.bin/next dev -p 3000 2>&1 &
  SERVER_PID=$!
  
  # Wait for server to be ready (up to 15s)
  for i in $(seq 1 15); do
    if ss -tlnp | grep -q ":3000 "; then
      echo "[$(date)] Server ready on port 3000"
      break
    fi
    sleep 1
  done
  
  # Keep pinging to keep the process alive
  while kill -0 $SERVER_PID 2>/dev/null; do
    sleep 5
    # Ping to keep alive
    curl -s --max-time 2 -o /dev/null http://localhost:3000 2>/dev/null || true
  done
  
  echo "[$(date)] Server died, restarting in 2s..."
  wait $SERVER_PID 2>/dev/null
  sleep 2
done
