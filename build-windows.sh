#!/bin/bash

echo "═══════════════════════════════════════════════════════════"
echo "Building Claude Code UI for Windows"
echo "═══════════════════════════════════════════════════════════"
echo ""

# Install wine if needed for Windows builds from Linux
if ! command -v wine &> /dev/null; then
    echo "⚠️  Wine not installed (needed for Windows builds from Linux)"
    echo "Installing wine..."
    sudo dpkg --add-architecture i386
    sudo apt update
    sudo apt install -y wine wine32 wine64
fi

echo "📦 Installing dependencies..."
cd backend
if [ ! -d "node_modules" ]; then
    npm install
fi
cd ..

cd frontend
if [ ! -d "node_modules" ]; then
    npm install
fi
cd ..

cd electron
if [ ! -d "node_modules" ]; then
    npm install
fi
cd ..

echo ""
echo "📦 Building frontend..."
cd frontend
npm run build
cd ..

echo ""
echo "📦 Preparing backend..."
cd backend
npm install --production
cd ..

echo ""
echo "🪟 Building Windows installers..."
cd electron
npm run build:win
cd ..

echo ""
echo "═══════════════════════════════════════════════════════════"
echo "✅ Windows Build Complete!"
echo ""
echo "Output location: electron/dist/"
echo ""
echo "Windows installers created:"
echo "  📦 Claude Code UI Setup *.exe    - NSIS installer"
echo "  📦 Claude Code UI *.exe          - Portable (no install)"
echo ""
echo "To use on Windows:"
echo "  1. Copy files to Windows PC"
echo "  2. Run the Setup.exe (installer)"
echo "     OR"
echo "     Run the portable .exe (no install needed)"
echo ""
echo "✅ All dependencies bundled - no external requirements!"
echo "═══════════════════════════════════════════════════════════"
