#!/bin/bash

echo "═══════════════════════════════════════════════════════════"
echo "Starting Claude Code UI Desktop (Development Mode)"
echo "═══════════════════════════════════════════════════════════"
echo ""

# Check if dependencies are installed
if [ ! -d "backend/node_modules" ]; then
    echo "Installing backend dependencies..."
    cd backend && npm install && cd ..
fi

if [ ! -d "frontend/node_modules" ]; then
    echo "Installing frontend dependencies..."
    cd frontend && npm install && cd ..
fi

if [ ! -d "electron/node_modules" ]; then
    echo "Installing electron dependencies..."
    cd electron && npm install && cd ..
fi

# Create .env if it doesn't exist
if [ ! -f "backend/.env" ]; then
    echo "Creating backend .env file..."
    cp backend/.env.example backend/.env
    # Generate JWT secret
    JWT_SECRET=$(node -e "console.log(require('crypto').randomBytes(64).toString('hex'))")
    sed -i "s/JWT_SECRET=.*/JWT_SECRET=$JWT_SECRET/" backend/.env
fi

echo ""
echo "🚀 Starting services..."
echo ""

# Start backend
echo "Starting backend server..."
cd backend && npm run dev &
BACKEND_PID=$!
cd ..

# Wait for backend to start
sleep 2

# Start frontend dev server
echo "Starting frontend dev server..."
cd frontend && npm run dev &
FRONTEND_PID=$!
cd ..

# Wait for frontend to start
sleep 3

# Start Electron
echo "Starting Electron app..."
cd electron && npm start &
ELECTRON_PID=$!
cd ..

echo ""
echo "═══════════════════════════════════════════════════════════"
echo "✅ Claude Code UI Desktop is running!"
echo ""
echo "  Backend:  http://localhost:3001"
echo "  Frontend: http://localhost:3000"
echo "  Desktop:  Electron window"
echo ""
echo "Press Ctrl+C to stop all services"
echo "═══════════════════════════════════════════════════════════"

# Cleanup function
cleanup() {
    echo ""
    echo "Stopping services..."
    kill $BACKEND_PID $FRONTEND_PID $ELECTRON_PID 2>/dev/null
    exit 0
}

trap cleanup INT TERM

# Wait for all processes
wait
