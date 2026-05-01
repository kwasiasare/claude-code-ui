# Project Files Overview

Complete list of all files in the Claude Code UI project.

## Directory Structure

```
claude/
├── backend/                              # Node.js/Express backend
│   ├── server.js                         # Main server entry point
│   ├── database.js                       # SQLite setup and schema
│   ├── routes.js                         # API endpoint handlers
│   ├── auth.js                           # JWT auth and middleware
│   ├── bedrock-client.js                 # AWS Bedrock integration
│   ├── package.json                      # Backend dependencies
│   └── .env.example                      # Environment template
│
├── frontend/                             # React frontend
│   ├── src/
│   │   ├── components/                   # React components
│   │   │   ├── Login.jsx                 # Login/register page
│   │   │   ├── Login.css
│   │   │   ├── Dashboard.jsx             # Main dashboard container
│   │   │   ├── Dashboard.css
│   │   │   ├── Sidebar.jsx               # Project/conversation sidebar
│   │   │   ├── Sidebar.css
│   │   │   ├── ChatInterface.jsx         # Chat UI with streaming
│   │   │   ├── ChatInterface.css
│   │   │   ├── AwsSetup.jsx              # AWS credentials modal
│   │   │   └── AwsSetup.css
│   │   ├── store/
│   │   │   └── useStore.js               # Zustand state management
│   │   ├── services/
│   │   │   └── api.js                    # API client (axios + fetch)
│   │   ├── App.jsx                       # Root component with routing
│   │   ├── App.css
│   │   ├── main.jsx                      # React entry point
│   │   └── index.css                     # Global styles
│   ├── index.html                        # HTML template
│   ├── vite.config.js                    # Vite configuration
│   └── package.json                      # Frontend dependencies
│
├── README.md                             # Main documentation
├── QUICKSTART.md                         # 5-minute setup guide
├── ARCHITECTURE.md                       # Technical architecture
├── DEPLOYMENT.md                         # Production deployment guide
├── PROJECT_SUMMARY.md                    # Project overview
├── FILES.md                              # This file
├── .gitignore                            # Git ignore rules
├── start.sh                              # Quick start script
└── # Enhanced Workflow Orchestration & Task Management.md
```

## File Descriptions

### Backend Files

#### `backend/server.js` (32 lines)
- Express app initialization
- Middleware setup (CORS, JSON parsing)
- Route mounting
- Database initialization
- Error handling
- Server startup

**Key exports:** None (entry point)

#### `backend/database.js` (75 lines)
- SQLite3 connection setup
- Database schema definitions (5 tables)
- Promisified query methods
- Table creation on initialization

**Key exports:** `db`, `initDatabase()`

**Tables:**
- `users` - User accounts
- `aws_credentials` - AWS access keys
- `projects` - User projects
- `conversations` - Chat conversations
- `messages` - Individual messages

#### `backend/routes.js` (243 lines)
- API endpoint handlers
- Request validation
- Business logic

**Endpoints:**
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/aws-credentials` - Save AWS credentials
- `GET /api/aws-credentials` - Check credentials status
- `POST /api/projects` - Create project
- `GET /api/projects` - List projects
- `PUT /api/projects/:id` - Update project
- `DELETE /api/projects/:id` - Delete project
- `POST /api/conversations` - Create conversation
- `GET /api/conversations/:projectId` - List conversations
- `GET /api/messages/:conversationId` - Get messages
- `POST /api/chat` - Stream chat responses (SSE)

**Key exports:** `router`

#### `backend/auth.js` (58 lines)
- User registration with password hashing
- Login with JWT generation
- Token verification
- Authentication middleware

**Key exports:** 
- `registerUser(username, password)`
- `loginUser(username, password)`
- `verifyToken(token)`
- `authMiddleware`

#### `backend/bedrock-client.js` (84 lines)
- AWS Bedrock SDK wrapper
- Streaming response handler
- Model invocation logic

**Key exports:** `BedrockClient`

**Methods:**
- `streamClaude(messages, onChunk, options)` - Stream responses
- `invokeClaude(messages, options)` - Non-streaming version

**Supported models:**
- `us.anthropic.claude-sonnet-4-5-20250929-v1:0`
- `us.anthropic.claude-opus-4-7-20250514-v1:0`
- `us.anthropic.claude-haiku-4-5-20251001-v1:0`

#### `backend/package.json`
Dependencies:
- `express` - Web framework
- `cors` - CORS middleware
- `dotenv` - Environment variables
- `sqlite3` - Database
- `uuid` - ID generation
- `bcryptjs` - Password hashing
- `jsonwebtoken` - JWT tokens
- `express-validator` - Input validation
- `@aws-sdk/client-bedrock-runtime` - AWS Bedrock client

#### `backend/.env.example`
Environment template with:
- `PORT` - Server port (3001)
- `NODE_ENV` - Environment
- `JWT_SECRET` - JWT signing secret
- `DATABASE_PATH` - SQLite file path
- `AWS_REGION` - Default AWS region

### Frontend Files

#### `frontend/src/main.jsx` (9 lines)
- React app bootstrap
- Root component mounting

#### `frontend/src/App.jsx` (22 lines)
- Root component
- React Router setup
- Protected route logic

**Routes:**
- `/login` - Login/register page
- `/` - Dashboard (protected)

#### `frontend/src/components/Login.jsx` (73 lines)
- Login and registration forms
- Form validation
- Error handling
- JWT storage

**State:**
- `username`, `password`
- `isRegister` - Toggle between login/register
- `error`, `loading`

#### `frontend/src/components/Dashboard.jsx` (51 lines)
- Main dashboard container
- AWS credentials check
- Project loading
- Sidebar and ChatInterface orchestration

**Effects:**
- Check AWS credentials on mount
- Load projects on mount

#### `frontend/src/components/Sidebar.jsx` (179 lines)
- Project CRUD interface
- Conversation list
- New project form
- Navigation between projects/conversations
- User info and logout

**Features:**
- Create/delete projects
- Create conversations
- Switch between projects/conversations
- Settings and logout buttons

#### `frontend/src/components/ChatInterface.jsx` (165 lines)
- Chat message display
- Text input with auto-resize
- Real-time streaming
- Model selection
- Markdown rendering with code highlighting

**Features:**
- Load messages on conversation change
- Send messages with Enter (Shift+Enter for newlines)
- Stream responses from backend
- Syntax highlighting for code blocks
- Auto-scroll to bottom

#### `frontend/src/components/AwsSetup.jsx` (94 lines)
- AWS credentials input modal
- Region selection
- Form validation
- Help text

**Fields:**
- AWS Access Key ID
- AWS Secret Access Key
- AWS Region (dropdown)

#### `frontend/src/store/useStore.js` (82 lines)
- Zustand store setup
- State management with persistence

**State:**
- `token`, `user` - Authentication
- `projects`, `currentProject` - Project management
- `conversations`, `currentConversation` - Conversation management
- `messages` - Message list
- `hasAwsCredentials` - AWS connection status
- `isLoading` - UI loading state

**Actions:**
- `setAuth`, `logout`
- `setProjects`, `setCurrentProject`, `addProject`, `updateProject`, `deleteProject`
- `setConversations`, `setCurrentConversation`, `addConversation`
- `setMessages`, `addMessage`, `appendToLastMessage`
- `setHasAwsCredentials`, `setIsLoading`

#### `frontend/src/services/api.js` (102 lines)
- Axios instance setup
- API client functions
- SSE streaming handler

**Functions:**
- `register`, `login` - Auth
- `saveAwsCredentials`, `getAwsCredentials` - AWS
- `createProject`, `getProjects`, `updateProject`, `deleteProject` - Projects
- `createConversation`, `getConversations`, `getMessages` - Conversations
- `streamChat` - Chat with streaming

#### `frontend/vite.config.js` (13 lines)
- Vite configuration
- React plugin
- Dev server proxy to backend

#### `frontend/package.json`
Dependencies:
- `react`, `react-dom` - React library
- `react-router-dom` - Routing
- `axios` - HTTP client
- `zustand` - State management
- `react-markdown` - Markdown rendering
- `react-syntax-highlighter` - Code highlighting
- `lucide-react` - Icons

Dev dependencies:
- `vite` - Build tool
- `@vitejs/plugin-react` - React support

### CSS Files

#### `frontend/src/index.css` (50 lines)
- Global styles
- CSS reset
- Scrollbar styling
- Base element styles

#### `frontend/src/App.css` (5 lines)
- Root app container styles

#### `frontend/src/components/Login.css` (95 lines)
- Login page layout
- Form styling
- Button styles
- Error/success messages

#### `frontend/src/components/Dashboard.css` (20 lines)
- Dashboard layout (flexbox)
- No-project placeholder

#### `frontend/src/components/Sidebar.css` (205 lines)
- Sidebar layout and styling
- Project/conversation lists
- Form elements
- Hover effects
- Active states

#### `frontend/src/components/ChatInterface.css` (147 lines)
- Chat interface layout
- Message bubbles
- Input area with auto-resize
- Markdown and code styling
- Model selector

#### `frontend/src/components/AwsSetup.css` (130 lines)
- Modal overlay and card
- Form styling
- Help text section
- Close button

### Documentation Files

#### `README.md` (520 lines)
Comprehensive documentation including:
- Feature overview
- Architecture diagram
- Prerequisites
- Installation instructions
- Usage guide
- AWS Bedrock setup
- API reference
- Database schema
- Security considerations
- Production deployment
- Troubleshooting

#### `QUICKSTART.md` (120 lines)
Fast-track setup guide:
- 5-minute installation
- Step-by-step first-time setup
- Common issues
- Tips and tricks

#### `ARCHITECTURE.md` (485 lines)
Technical architecture documentation:
- System overview diagram
- Component breakdown
- Data flow diagrams
- Database schema
- Security considerations
- Scalability path
- Tech stack summary
- Monitoring points
- Future enhancements

#### `DEPLOYMENT.md` (670 lines)
Production deployment guide:
- Simple deployment (PM2)
- Docker deployment
- AWS deployment (ECS/Fargate)
- Post-deployment checklist
- Monitoring commands
- Troubleshooting
- Scaling considerations
- Cost optimization

#### `PROJECT_SUMMARY.md` (350 lines)
Executive summary:
- What was built
- Key features
- Technical stack
- How to use
- API endpoints
- Security features
- Known limitations
- Success criteria

#### `FILES.md` (This file)
Complete file listing with descriptions

### Configuration Files

#### `.gitignore` (30 lines)
Ignore rules for:
- node_modules
- Environment files (.env)
- Database files (*.sqlite)
- Build outputs (dist/)
- IDE files
- OS files
- Logs

#### `start.sh` (35 lines)
Quick start script:
- Checks and installs dependencies
- Creates .env if missing
- Starts both backend and frontend
- Handles Ctrl+C cleanup

### Workflow Document

#### `# Enhanced Workflow Orchestration & Task Management.md` (55 lines)
Development workflow guidelines:
- Adaptive planning (3-step trigger)
- Subagent strategy
- Self-improvement loop
- Continuous verification
- Task management checklist
- Core principles

## File Statistics

**Total files:** 33
**Total lines:** ~5,000+

### By Type
- JavaScript/JSX: 17 files
- CSS: 7 files
- Markdown: 6 files
- JSON: 2 files
- Other: 1 file (start.sh)

### By Category
- Backend: 6 files
- Frontend: 17 files
- Documentation: 6 files
- Configuration: 4 files

### Lines of Code
- Backend: ~500 lines
- Frontend: ~1,400 lines
- CSS: ~650 lines
- Documentation: ~2,200 lines
- Configuration: ~150 lines

## Dependencies Summary

### Backend (8 packages)
- express
- cors
- dotenv
- sqlite3
- uuid
- bcryptjs
- jsonwebtoken
- express-validator
- @aws-sdk/client-bedrock-runtime

### Frontend (7 packages)
- react, react-dom
- react-router-dom
- axios
- zustand
- react-markdown
- react-syntax-highlighter
- lucide-react

### Dev Dependencies (2 packages)
- nodemon (backend)
- vite, @vitejs/plugin-react (frontend)

## Quick File Access

### Need to modify...

**Authentication?**
- `backend/auth.js`
- `frontend/src/components/Login.jsx`

**Database schema?**
- `backend/database.js`

**API endpoints?**
- `backend/routes.js`

**AWS Bedrock integration?**
- `backend/bedrock-client.js`

**UI components?**
- `frontend/src/components/`

**State management?**
- `frontend/src/store/useStore.js`

**Styling?**
- `frontend/src/components/*.css`

**Configuration?**
- `backend/.env`
- `frontend/vite.config.js`

**Documentation?**
- `README.md` - Main docs
- `QUICKSTART.md` - Fast setup
- `ARCHITECTURE.md` - Technical details
- `DEPLOYMENT.md` - Production guide
