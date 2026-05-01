#!/bin/bash

echo "Starting Claude Code UI..."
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

# Create .env if it doesn't exist
if [ ! -f "backend/.env" ]; then
    echo "Creating backend .env file..."
    cp backend/.env.example backend/.env
    echo "⚠️  Please edit backend/.env and set JWT_SECRET before running in production"
fi

echo ""
echo "Starting backend server..."
cd backend && npm run dev &
BACKEND_PID=$!
cd ..

echo "Starting frontend server..."
cd frontend && npm run dev &
FRONTEND_PID=$!
cd ..

echo ""
echo "✓ Claude Code UI is starting!"
echo "  Backend:  http://localhost:3001"
echo "  Frontend: http://localhost:3000"
echo ""
echo "Press Ctrl+C to stop both servers"

# Wait for Ctrl+C
trap "kill $BACKEND_PID $FRONTEND_PID; exit" INT
wait
