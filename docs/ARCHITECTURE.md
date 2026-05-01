# Architecture Documentation

## System Overview

```
┌─────────────────────────────────────────────────────────────┐
│                         User Browser                         │
│  ┌───────────────────────────────────────────────────────┐  │
│  │              React Frontend (Port 3000)                │  │
│  │  ┌─────────────┐  ┌──────────────┐  ┌─────────────┐  │  │
│  │  │   Login/    │  │  Dashboard   │  │  Sidebar    │  │  │
│  │  │  Register   │  │              │  │  Projects   │  │  │
│  │  └─────────────┘  └──────────────┘  └─────────────┘  │  │
│  │  ┌─────────────┐  ┌──────────────┐  ┌─────────────┐  │  │
│  │  │    Chat     │  │  AWS Setup   │  │   Message   │  │  │
│  │  │  Interface  │  │              │  │   History   │  │  │
│  │  └─────────────┘  └──────────────┘  └─────────────┘  │  │
│  │                                                         │  │
│  │         Zustand State Management + Local Storage       │  │
│  └───────────────────────────────────────────────────────┘  │
└───────────────────────────┬─────────────────────────────────┘
                            │ HTTP/HTTPS + SSE
                            │ (axios + fetch)
┌───────────────────────────▼─────────────────────────────────┐
│                    Express Backend (Port 3001)               │
│  ┌───────────────────────────────────────────────────────┐  │
│  │                     API Routes                         │  │
│  │  /api/auth/*  /api/projects/*  /api/conversations/*   │  │
│  │  /api/aws-credentials/*         /api/chat             │  │
│  └───────────────────────────────────────────────────────┘  │
│  ┌─────────────┐  ┌──────────────┐  ┌─────────────────┐   │
│  │    Auth     │  │   Database   │  │  Bedrock Client │   │
│  │  Middleware │  │    Access    │  │                 │   │
│  │     JWT     │  │   SQLite     │  │  AWS SDK v3     │   │
│  └─────────────┘  └──────────────┘  └─────────────────┘   │
└───────────────────────────────────────┬─────────────────────┘
                                        │
                        ┌───────────────┼───────────────┐
                        │               │               │
                        ▼               ▼               ▼
              ┌──────────────┐  ┌──────────────┐  ┌──────────────┐
              │   SQLite DB  │  │  AWS Bedrock │  │  File System │
              │              │  │              │  │              │
              │ users        │  │ Claude API   │  │ Project      │
              │ projects     │  │ Streaming    │  │ Folders      │
              │ conversations│  │              │  │              │
              │ messages     │  │ Model:       │  │              │
              │ credentials  │  │ - Sonnet 4.5 │  │              │
              │              │  │ - Opus 4.7   │  │              │
              │              │  │ - Haiku 4.5  │  │              │
              └──────────────┘  └──────────────┘  └──────────────┘
```

## Component Breakdown

### Frontend (React + Vite)

#### Components

1. **Login.jsx**
   - User registration and authentication
   - Form validation
   - JWT token storage

2. **Dashboard.jsx**
   - Main application container
   - Orchestrates Sidebar and ChatInterface
   - Handles AWS credential check on mount

3. **Sidebar.jsx**
   - Project management (CRUD)
   - Conversation listing
   - User info and logout
   - Navigation between projects/conversations

4. **ChatInterface.jsx**
   - Message display with markdown rendering
   - Text input with auto-resize
   - Real-time streaming support
   - Model selection dropdown
   - Code syntax highlighting

5. **AwsSetup.jsx**
   - AWS credentials input form
   - Region selection
   - Help text and validation

#### State Management (Zustand)

```javascript
{
  // Auth
  token: string | null,
  user: { id, username } | null,
  
  // Projects
  projects: Project[],
  currentProject: Project | null,
  
  // Conversations
  conversations: Conversation[],
  currentConversation: Conversation | null,
  
  // Messages
  messages: Message[],
  
  // AWS
  hasAwsCredentials: boolean,
  
  // UI
  isLoading: boolean
}
```

#### API Client (axios + fetch)

- REST endpoints for CRUD operations
- SSE (Server-Sent Events) for streaming chat
- Automatic JWT token injection
- Error handling

### Backend (Node.js + Express)

#### Core Files

1. **server.js**
   - Express app initialization
   - Middleware setup (CORS, JSON parsing)
   - Database initialization
   - Error handling

2. **database.js**
   - SQLite connection and setup
   - Schema definitions
   - Promisified query methods

3. **routes.js**
   - All API endpoint handlers
   - Request validation
   - Business logic coordination

4. **auth.js**
   - JWT generation and verification
   - Password hashing (bcrypt)
   - Authentication middleware

5. **bedrock-client.js**
   - AWS Bedrock SDK wrapper
   - Streaming response handling
   - Model invocation logic

#### API Endpoints

**Authentication**
```
POST /api/auth/register
POST /api/auth/login
```

**AWS Credentials**
```
POST /api/aws-credentials
GET  /api/aws-credentials
```

**Projects**
```
POST   /api/projects
GET    /api/projects
PUT    /api/projects/:id
DELETE /api/projects/:id
```

**Conversations**
```
POST /api/conversations
GET  /api/conversations/:projectId
GET  /api/messages/:conversationId
```

**Chat**
```
POST /api/chat (SSE streaming)
```

### Database Schema

```sql
-- Users table
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- AWS credentials (one per user)
CREATE TABLE aws_credentials (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  aws_access_key_id TEXT NOT NULL,
  aws_secret_access_key TEXT NOT NULL,
  aws_region TEXT DEFAULT 'us-east-1',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Projects
CREATE TABLE projects (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  name TEXT NOT NULL,
  folder_path TEXT NOT NULL,
  description TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Conversations (many per project)
CREATE TABLE conversations (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  title TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Messages
CREATE TABLE messages (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL,
  role TEXT NOT NULL,  -- 'user' | 'assistant'
  content TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
);
```

## Data Flow

### Authentication Flow

```
User → Frontend (Login) → POST /api/auth/login → Backend
                                                    ↓
                                                 Verify password
                                                    ↓
                                                 Generate JWT
                                                    ↓
Frontend ← JWT token + user info ←─────────────────┘
    ↓
Store in localStorage + Zustand
    ↓
Include in all subsequent requests (Authorization: Bearer <token>)
```

### Chat Flow

```
User types message → Frontend
                        ↓
                    Add to local state (optimistic UI)
                        ↓
                    POST /api/chat with conversationId
                        ↓
                    Backend
                        ↓
                    ├─ Validate JWT
                    ├─ Load AWS credentials from DB
                    ├─ Load conversation history
                    ├─ Add user message to DB
                    └─ Initialize Bedrock client
                        ↓
                    AWS Bedrock API (streaming)
                        ↓
                    Stream chunks back via SSE
                        ↓
Frontend receives chunks → Append to assistant message
                        ↓
                    Display in real-time
                        ↓
                    On completion → Save assistant message to DB
```

### Project Creation Flow

```
User → Sidebar (New Project Form) → Fill details
                                        ↓
                                    POST /api/projects
                                        ↓
                                    Backend
                                        ↓
                                    Insert into projects table
                                        ↓
Frontend ← New project object ←─────────┘
    ↓
Add to Zustand store
    ↓
Update UI (project appears in sidebar)
```

## Security Considerations

### Current Implementation

1. **JWT Authentication**: 7-day expiration
2. **Password Hashing**: bcrypt with salt rounds
3. **CORS**: Enabled (currently wide open)
4. **Input Validation**: Basic express-validator rules

### Production Requirements

1. **Encrypt AWS credentials** at rest (use encryption library)
2. **HTTPS only** in production
3. **Rate limiting** on all endpoints
4. **CSRF protection** for state-changing operations
5. **Input sanitization** to prevent SQL injection
6. **Secrets management** (AWS Secrets Manager, HashiCorp Vault)
7. **Restrict CORS** to specific origins
8. **Add security headers** (helmet.js)
9. **Session management** (Redis for token blacklisting)
10. **Audit logging** for sensitive operations

## Scalability Considerations

### Current Limitations

- SQLite (single-writer, no horizontal scaling)
- In-memory session (no distributed state)
- No caching layer
- No load balancing

### Production Scaling Path

1. **Database**: Migrate to PostgreSQL with connection pooling
2. **Caching**: Add Redis for session storage and query caching
3. **Load Balancing**: nginx or AWS ALB for multiple backend instances
4. **CDN**: Serve static frontend assets from CloudFront
5. **Message Queue**: Bull/BullMQ for async job processing
6. **Monitoring**: Prometheus + Grafana for metrics
7. **Logging**: ELK stack or CloudWatch
8. **Auto-scaling**: Kubernetes or AWS ECS

## Tech Stack Summary

### Frontend
- React 18
- Vite (build tool)
- Zustand (state management)
- React Router (routing)
- Axios (HTTP client)
- React Markdown (rendering)
- React Syntax Highlighter (code highlighting)
- Lucide React (icons)

### Backend
- Node.js 18+
- Express 4
- SQLite3 (database)
- AWS SDK v3 (Bedrock client)
- jsonwebtoken (JWT)
- bcryptjs (password hashing)
- express-validator (input validation)
- dotenv (environment variables)

### Development
- nodemon (auto-reload)
- Vite HMR (hot module replacement)

## Deployment Architecture (Recommended)

```
         Internet
            │
            ▼
    ┌───────────────┐
    │  CloudFront   │  (CDN for frontend)
    │   + Route53   │  (DNS)
    └───────┬───────┘
            │
            ▼
    ┌───────────────┐
    │   AWS ALB     │  (Load balancer)
    └───────┬───────┘
            │
       ┌────┴────┐
       │         │
       ▼         ▼
  ┌────────┐ ┌────────┐
  │ ECS/EC2│ │ ECS/EC2│  (Backend instances)
  └────┬───┘ └───┬────┘
       │         │
       └────┬────┘
            │
       ┌────┴────┐
       │         │
       ▼         ▼
  ┌────────┐ ┌────────┐
  │  RDS   │ │ Bedrock│  (Managed services)
  │Postgres│ │  API   │
  └────────┘ └────────┘
```

## Monitoring Points

1. **API Response Times**: Track latency per endpoint
2. **Bedrock Streaming**: Monitor stream success/failure rates
3. **Database Queries**: Slow query log
4. **Error Rates**: 4xx and 5xx by endpoint
5. **User Sessions**: Active users, session duration
6. **AWS Costs**: Bedrock API usage by model
7. **Memory/CPU**: Backend instance health
8. **Disk Usage**: Database size growth

## Future Enhancements

1. **File Upload**: Support document analysis via Claude
2. **Multi-user Projects**: Shared workspaces
3. **Export/Import**: Conversation backups
4. **Custom System Prompts**: Per-project configurations
5. **Code Execution**: Sandboxed environment for running code
6. **Voice Input**: Speech-to-text integration
7. **Mobile App**: React Native version
8. **Plugins**: Extension system for custom tools
9. **Analytics**: Usage statistics and insights
10. **Collaboration**: Real-time co-editing with WebSockets
