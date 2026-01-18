#!/bin/bash
# Stop local development environment
# Usage: ./scripts/dev-stop.sh

set -e

echo "🛑 Stopping development environment..."

if [ -f .dev-pids ]; then
    while read pid; do
        if kill -0 "$pid" 2>/dev/null; then
            echo "  Stopping process $pid..."
            kill "$pid" 2>/dev/null || true
        fi
    done < .dev-pids
    rm -f .dev-pids
fi

# Also try to kill by name (fallback)
pkill -f "nodemon.*server.js" 2>/dev/null || true
pkill -f "vite.*--host" 2>/dev/null || true

echo "✅ Development environment stopped!"
