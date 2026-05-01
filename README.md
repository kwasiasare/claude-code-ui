# Claude Code UI

A full-stack application for interacting with Claude via AWS Bedrock.  
Available as **Web App** or **Desktop App** (Linux, Windows, macOS).

## Quick Start

### Web Application

```bash
# 1. Install dependencies
cd backend && npm install
cd ../frontend && npm install

# 2. Configure backend
cp backend/.env.example backend/.env
# Edit backend/.env and set JWT_SECRET

# 3. Start application
./start.sh

# 4. Open http://localhost:3000
```

### Desktop Application

```bash
# Development mode
./start-desktop.sh

# Build installer
./build-desktop.sh
```

See **[DESKTOP_QUICK_START.md](DESKTOP_QUICK_START.md)** for details.

## Features

✅ Chat interface with real-time streaming  
✅ Project management with folders  
✅ AWS Bedrock integration (SSO or IAM keys)  
✅ Multiple Claude models (Sonnet/Opus/Haiku)  
✅ Conversation history  
✅ Markdown & code highlighting  
✅ **Desktop app** or web browser  

## Documentation

📚 **Complete documentation:**

**Getting Started:**
- **[QUICKSTART.md](docs/QUICKSTART.md)** - Get started in 5 minutes
- **[DESKTOP_QUICK_START.md](DESKTOP_QUICK_START.md)** - Desktop app quick start
- **[SSO_SETUP.md](docs/SSO_SETUP.md)** - AWS SSO configuration

**Technical Docs:**
- **[README.md](docs/README.md)** - Complete reference guide
- **[ARCHITECTURE.md](docs/ARCHITECTURE.md)** - Technical architecture
- **[DESKTOP_APP.md](DESKTOP_APP.md)** - Desktop app guide
- **[DEPLOYMENT.md](docs/DEPLOYMENT.md)** - Production deployment

**Reference:**
- **[PROJECT_SUMMARY.md](docs/PROJECT_SUMMARY.md)** - Executive overview
- **[FILES.md](docs/FILES.md)** - File reference
- **[PROJECT_COMPLETE.md](docs/PROJECT_COMPLETE.md)** - Completion summary

## Project Structure

```
claude/
├── backend/           # Node.js/Express API
├── frontend/          # React UI
├── docs/              # Documentation
└── start.sh           # Quick start script
```

## First Time Setup

1. **Register** - Create your account
2. **Connect AWS** - Enter your Bedrock credentials
3. **Create Project** - Set up your first project
4. **Start Chatting** - Talk to Claude!

## Tech Stack

- **Backend**: Node.js, Express, SQLite, AWS Bedrock SDK
- **Frontend**: React, Vite, Zustand, React Router
- **Features**: JWT auth, real-time streaming, markdown rendering

## Support

- See [QUICKSTART.md](docs/QUICKSTART.md) for setup help
- See [README.md](docs/README.md) for detailed documentation
- See [ARCHITECTURE.md](docs/ARCHITECTURE.md) for technical details

---

**Built with Claude Code** 🤖
