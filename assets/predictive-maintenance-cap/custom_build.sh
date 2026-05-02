#!/bin/bash
set -e

echo "=== Custom build: Predictive Maintenance ==="

# 1. Build the React UI with Vite (inside Docker)
echo "--- Installing UI dependencies ---"
cd /app/ui
npm install --legacy-peer-deps

echo "--- Building React UI (Vite) ---"
npm run build
# vite.config.js outDir: '../app' => output goes to /app/app/

# Return to app root
cd /app

# 2. Prepare /outputs
echo "--- Copying files to /outputs ---"
cp -r srv     /outputs/
cp -r app     /outputs/
cp -r s4mock  /outputs/
cp package.json /outputs/

# Root-level server.js (runtime CMD: node server.js)
cat > /outputs/server.js << 'ENTRY'
require('./srv/server.js');
ENTRY

# gen/srv fallback (CAP-style CMD path)
mkdir -p /outputs/gen/srv
cat > /outputs/gen/srv/server.js << 'ENTRY'
require('../../srv/server.js');
ENTRY

# 3. Install production dependencies
echo "--- Installing production dependencies ---"
cd /outputs
npm install --omit=dev --legacy-peer-deps --ignore-scripts

echo "=== Build complete ==="
