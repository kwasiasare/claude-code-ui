#!/bin/bash

echo "═══════════════════════════════════════════════════════════"
echo "Building DEB Package (Zero Dependencies)"
echo "═══════════════════════════════════════════════════════════"
echo ""

# Build frontend
echo "📦 Building frontend..."
cd frontend
npm run build
cd ..

# Prepare backend
echo "📦 Preparing backend..."
cd backend
npm install --production
cd ..

# Build DEB only
echo "📦 Building DEB package..."
cd electron
npm run build:linux -- --linux deb
cd ..

echo ""
echo "═══════════════════════════════════════════════════════════"
echo "✅ DEB Package Built!"
echo ""
echo "Location: electron/dist/claude-code-ui-desktop_*.deb"
echo ""
echo "To install:"
echo "  sudo dpkg -i electron/dist/claude-code-ui-desktop_*.deb"
echo ""
echo "To run:"
echo "  claude-code-ui-desktop"
echo "  # Or launch from Applications menu"
echo ""
echo "To uninstall:"
echo "  sudo apt remove claude-code-ui-desktop"
echo ""
echo "This package has ZERO external dependencies!"
echo "(Electron runtime is bundled inside)"
echo "═══════════════════════════════════════════════════════════"
