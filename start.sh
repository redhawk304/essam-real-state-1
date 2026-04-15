#!/bin/bash
cd "$(dirname "$0")"
while true; do
  # Start server
  npx next dev -p 3000 &
  KID=$!
  
  # Wait for port
  for i in $(seq 1 20); do
    sleep 1
    ss -tlnp | grep -q ":3000 " && break
    if ! kill -0 $KID 2>/dev/null; then break; fi
  done
  
  # Ping loop  
  while kill -0 $KID 2>/dev/null && ss -tlnp | grep -q ":3000 "; do
    sleep 2
    curl -s --max-time 1 -o /dev/null http://localhost:3000/ 2>/dev/null || true
  done
  
  # Cleanup
  kill $KID 2>/dev/null
  wait $KID 2>/dev/null
  sleep 1
done
