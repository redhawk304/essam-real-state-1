#!/bin/bash
cd "$(dirname "$0")"
while true; do
  node node_modules/.bin/next dev -p 3000 2>&1
  sleep 1
done
