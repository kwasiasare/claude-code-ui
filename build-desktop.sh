#!/bin/bash

echo "═══════════════════════════════════════════════════════════"
echo "Building Claude Code UI Desktop App"
echo "═══════════════════════════════════════════════════════════"
echo ""

# Step 1: Install dependencies
echo "📦 Installing dependencies..."
echo ""

cd backend
if [ ! -d "node_modules" ]; then
    echo "Installing backend dependencies..."
    npm install
fi
cd ..

cd frontend
if [ ! -d "node_modules" ]; then
    echo "Installing frontend dependencies..."
    npm install
fi
cd ..

cd electron
if [ ! -d "node_modules" ]; then
    echo "Installing electron dependencies..."
    npm install
fi
cd ..

# Step 2: Build frontend
echo ""
echo "🎨 Building frontend..."
cd frontend
npm run build
cd ..

# Step 3: Copy backend dependencies
echo ""
echo "📋 Preparing backend..."
cd backend
npm install --production
cd ..

# Step 4: Build Electron app
echo ""
echo "🖥️  Building desktop app..."
cd electron

# Detect OS and build accordingly
if [[ "$OSTYPE" == "linux-gnu"* ]]; then
    echo "Building for Linux..."
    npm run build:linux
elif [[ "$OSTYPE" == "darwin"* ]]; then
    echo "Building for macOS..."
    npm run build:mac
elif [[ "$OSTYPE" == "msys" || "$OSTYPE" == "win32" ]]; then
    echo "Building for Windows..."
    npm run build:win
else
    echo "Unknown OS, building for current platform..."
    npm run build
fi

cd ..

echo ""
echo "═══════════════════════════════════════════════════════════"
echo "✅ Build complete!"
echo ""
echo "Output location: electron/dist/"
echo ""
echo "To install:"
if [[ "$OSTYPE" == "linux-gnu"* ]]; then
    echo "  - AppImage: ./electron/dist/Claude-Code-UI-*.AppImage"
    echo "  - DEB: sudo dpkg -i ./electron/dist/claude-code-ui-desktop_*.deb"
fi
echo "═══════════════════════════════════════════════════════════"
