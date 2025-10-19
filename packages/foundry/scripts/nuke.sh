#!/bin/bash

# Nuclear Reset Script
# Redeploys all contracts to wipe state

echo "🚨 NUCLEAR RESET: Starting..."
echo "📍 Working directory: $(pwd)"

# Run the deployment
echo "🔨 Redeploying contracts..."
yarn deploy

echo "✅ Nuclear reset complete!"
