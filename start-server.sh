#!/bin/bash
cd /home/z/my-project
while true; do
  echo "=== Starting server ===" >> /home/z/my-project/dev.log
  node node_modules/.bin/next dev -p 3000 >> /home/z/my-project/dev.log 2>&1
  echo "=== Server exited with code $? ===" >> /home/z/my-project/dev.log
  sleep 2
done
