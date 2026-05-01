#!/bin/bash

echo "═══════════════════════════════════════════════════════════"
echo "Building Portable Claude Code UI (No FUSE Required)"
echo "═══════════════════════════════════════════════════════════"
echo ""

PORTABLE_DIR="claude-code-ui-portable"

# Clean old build
rm -rf "$PORTABLE_DIR"
mkdir -p "$PORTABLE_DIR"

echo "📦 Building frontend..."
cd frontend
npm run build
cd ..

echo ""
echo "📦 Copying files..."

# Copy backend
cp -r backend "$PORTABLE_DIR/"
cd "$PORTABLE_DIR/backend"
npm install --production
cd ../..

# Copy frontend build
mkdir -p "$PORTABLE_DIR/frontend"
cp -r frontend/dist "$PORTABLE_DIR/frontend/"

# Copy electron (without node_modules - we'll use system electron)
mkdir -p "$PORTABLE_DIR/electron"
cp electron/main.js "$PORTABLE_DIR/electron/"
cp electron/preload.js "$PORTABLE_DIR/electron/"
cp electron/package.json "$PORTABLE_DIR/electron/"

echo ""
echo "📝 Creating launcher script..."

cat > "$PORTABLE_DIR/run.sh" << 'LAUNCHER'
#!/bin/bash

# Get the directory where this script is located
DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"

# Check if electron is installed globally
if ! command -v electron &> /dev/null; then
    echo "Error: Electron not found"
    echo ""
    echo "Please install electron:"
    echo "  npm install -g electron"
    echo ""
    echo "Or run in development mode:"
    echo "  cd electron && npm install && npm start"
    exit 1
fi

# Start backend
echo "Starting backend..."
cd "$DIR/backend"
node server.js &
BACKEND_PID=$!

# Wait for backend
sleep 2

# Start electron
echo "Starting app..."
cd "$DIR"
electron electron/main.js

# Cleanup
kill $BACKEND_PID 2>/dev/null
LAUNCHER

chmod +x "$PORTABLE_DIR/run.sh"

echo ""
echo "📝 Creating README..."

cat > "$PORTABLE_DIR/README.txt" << 'README'
Claude Code UI - Portable Edition
==================================

This is a fully portable version of Claude Code UI.

REQUIREMENTS:
-------------
- Node.js 18+ (for backend)
- Electron (globally installed)

INSTALLATION:
-------------
1. Install Node.js from https://nodejs.org
2. Install Electron globally:
   npm install -g electron

RUNNING:
--------
./run.sh

Or manually:
1. cd backend && node server.js &
2. cd electron && electron .

FILES:
------
backend/     - Express API server
frontend/    - React UI (pre-built)
electron/    - Electron wrapper
run.sh       - Launch script

FIRST RUN:
----------
1. Make sure you've run: aws sso login
2. Run: ./run.sh
3. Register account
4. Connect AWS (Use AWS SSO)
5. Create project and chat!

DISTRIBUTION:
-------------
Just zip this entire folder and share!
Recipients need Node.js and Electron installed.

For a truly standalone build (no external deps),
use the AppImage or DEB installer instead.

README

echo ""
echo "📦 Creating archive..."
tar -czf "claude-code-ui-portable-$(date +%Y%m%d).tar.gz" "$PORTABLE_DIR"

echo ""
echo "═══════════════════════════════════════════════════════════"
echo "✅ Portable build complete!"
echo ""
echo "Location: $PORTABLE_DIR/"
echo "Archive:  claude-code-ui-portable-$(date +%Y%m%d).tar.gz"
echo ""
echo "To run:"
echo "  cd $PORTABLE_DIR"
echo "  ./run.sh"
echo ""
echo "To distribute:"
echo "  Share the .tar.gz file"
echo ""
echo "Note: Recipients need Node.js and Electron installed"
echo "For zero-dependency install, use AppImage with FUSE"
echo "═══════════════════════════════════════════════════════════"
