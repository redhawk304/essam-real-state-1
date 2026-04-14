#!/bin/bash
cd /home/z/my-project
while true; do
  echo "Starting dev server at $(date)" >> dev.log 2>&1
  bun run dev >> dev.log 2>&1
  echo "Server exited with code $?, restarting in 3s..." >> dev.log 2>&1
  sleep 3
done
