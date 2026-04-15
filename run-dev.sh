#!/bin/bash
cd "$(dirname "$0")"

# Start pinger in background
(while true; do sleep 2; curl -s --max-time 1 -o /dev/null http://localhost:3000/ 2>/dev/null; done) &
PINGER=$!

# Run server
echo "Starting Next.js production server..."
npx next start -p 3000 &
SERVER=$!

# Handle cleanup
cleanup() {
    kill $PINGER $SERVER 2>/dev/null
    wait $PINGER $SERVER 2>/dev/null
}
trap cleanup EXIT INT TERM

# Wait for server to exit
wait $SERVER
echo "Server exited, cleaning up..."
kill $PINGER 2>/dev/null
