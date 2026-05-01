# Claude Code UI

A full-stack web application that provides a user interface for Claude Code with AWS Bedrock integration. Users can chat with Claude, organize projects in folders, and connect their own AWS Bedrock accounts.

## Features

- **Chat Interface**: Clean, intuitive UI for conversing with Claude
- **Project Management**: Organize your work into projects with folder paths
- **Conversation History**: Multiple conversations per project with persistent storage
- **AWS Bedrock Integration**: Connect your own AWS account for direct Claude access
- **Model Selection**: Choose between Claude Sonnet 4.5, Opus 4.7, and Haiku 4.5
- **Markdown Support**: Rich text rendering with code syntax highlighting
- **Real-time Streaming**: See Claude's responses as they're generated
- **User Authentication**: Secure login and registration system

## Architecture

```
claude-code-ui/
├── backend/           # Node.js/Express API server
│   ├── server.js
│   ├── database.js    # SQLite database setup
│   ├── routes.js      # API endpoints
│   ├── auth.js        # Authentication logic
│   └── bedrock-client.js  # AWS Bedrock integration
└── frontend/          # React UI
    └── src/
        ├── components/
        │   ├── Login.jsx
        │   ├── Dashboard.jsx
        │   ├── Sidebar.jsx
        │   ├── ChatInterface.jsx
        │   └── AwsSetup.jsx
        ├── store/
        │   └── useStore.js    # Zustand state management
        └── services/
            └── api.js         # API client
```

## Prerequisites

- **Node.js** 18+ and npm
- **AWS Account** with Bedrock access enabled
- **AWS IAM User** with `bedrock:InvokeModel` permission
- **Claude Models** enabled in your AWS Bedrock console

## Installation

### 1. Clone and Setup

```bash
cd claude
```

### 2. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
```

Edit `.env` and set your configuration:

```env
PORT=3001
NODE_ENV=development
JWT_SECRET=your-secure-random-secret-key
DATABASE_PATH=./database.sqlite
AWS_REGION=us-east-1
```

### 3. Frontend Setup

```bash
cd ../frontend
npm install
```

## Running the Application

### Start Backend Server

```bash
cd backend
npm run dev
```

The backend will start on `http://localhost:3001`

### Start Frontend Development Server

```bash
cd frontend
npm run dev
```

The frontend will start on `http://localhost:3000`

## Usage

### First Time Setup

1. **Register an Account**
   - Open `http://localhost:3000`
   - Click "Register" and create your account

2. **Connect AWS Bedrock**
   - Enter your AWS credentials:
     - AWS Access Key ID
     - AWS Secret Access Key
     - AWS Region (default: us-east-1)
   - Click "Connect Account"

3. **Create a Project**
   - Click the folder+ icon in the sidebar
   - Enter project name and folder path
   - Add optional description
   - Click "Create"

4. **Start Chatting**
   - Click the message+ icon to create a new conversation
   - Type your message and press Enter
   - Claude will respond via AWS Bedrock

### AWS Bedrock Setup

#### Enable Bedrock Access

1. Go to AWS Console → Bedrock
2. Navigate to "Model access"
3. Request access to Claude models:
   - Claude Sonnet 4.5
   - Claude Opus 4.7
   - Claude Haiku 4.5

#### Create IAM User

Create an IAM user with this policy:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "bedrock:InvokeModel",
        "bedrock:InvokeModelWithResponseStream"
      ],
      "Resource": "arn:aws:bedrock:*::foundation-model/anthropic.claude-*"
    }
  ]
}
```

Generate access keys for this user and use them in the AWS Setup screen.

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user

### AWS Credentials
- `POST /api/aws-credentials` - Save AWS credentials
- `GET /api/aws-credentials` - Check if credentials exist

### Projects
- `POST /api/projects` - Create project
- `GET /api/projects` - List all projects
- `PUT /api/projects/:id` - Update project
- `DELETE /api/projects/:id` - Delete project

### Conversations
- `POST /api/conversations` - Create conversation
- `GET /api/conversations/:projectId` - List conversations for project
- `GET /api/messages/:conversationId` - Get messages in conversation

### Chat
- `POST /api/chat` - Send message and stream response (SSE)

## Database Schema

### Users
- `id` - UUID primary key
- `username` - Unique username
- `password_hash` - Bcrypt hashed password
- `created_at` - Timestamp

### AWS Credentials
- `id` - UUID primary key
- `user_id` - Foreign key to users
- `aws_access_key_id` - Encrypted access key
- `aws_secret_access_key` - Encrypted secret key
- `aws_region` - AWS region
- `created_at` - Timestamp

### Projects
- `id` - UUID primary key
- `user_id` - Foreign key to users
- `name` - Project name
- `folder_path` - File system path
- `description` - Optional description
- `created_at` - Timestamp
- `updated_at` - Timestamp

### Conversations
- `id` - UUID primary key
- `project_id` - Foreign key to projects
- `user_id` - Foreign key to users
- `title` - Conversation title
- `created_at` - Timestamp
- `updated_at` - Timestamp

### Messages
- `id` - UUID primary key
- `conversation_id` - Foreign key to conversations
- `role` - 'user' or 'assistant'
- `content` - Message text
- `created_at` - Timestamp

## Security Considerations

1. **Change JWT_SECRET** in production to a strong random value
2. **Use HTTPS** in production environments
3. **Encrypt credentials** at rest (current implementation stores in plaintext)
4. **Rate limiting** should be added for production
5. **Input validation** is basic - enhance for production use
6. **CORS** is wide open - restrict in production

## Production Deployment

### Backend

1. Set `NODE_ENV=production`
2. Use PostgreSQL instead of SQLite for better concurrency
3. Add SSL/TLS certificates
4. Implement rate limiting with `express-rate-limit`
5. Add helmet.js for security headers
6. Use a proper secrets manager for AWS credentials

### Frontend

```bash
cd frontend
npm run build
```

Serve the `dist/` folder with nginx or a CDN.

### Environment Variables (Production)

```env
NODE_ENV=production
PORT=3001
JWT_SECRET=<strong-random-secret>
DATABASE_URL=postgresql://user:pass@host:5432/dbname
AWS_REGION=us-east-1
CORS_ORIGIN=https://your-domain.com
```

## Troubleshooting

### Backend won't start
- Check if port 3001 is available
- Verify Node.js version (18+)
- Check database file permissions

### Frontend won't connect
- Ensure backend is running on port 3001
- Check browser console for errors
- Verify proxy configuration in `vite.config.js`

### AWS Bedrock errors
- Verify model access is enabled in AWS console
- Check IAM permissions for the user
- Ensure correct region is selected
- Verify access keys are valid

### Messages not streaming
- Check network tab for SSE connection
- Verify AWS credentials are saved
- Check backend logs for errors

## Development

### Backend Development

```bash
cd backend
npm run dev  # Uses nodemon for auto-reload
```

### Frontend Development

```bash
cd frontend
npm run dev  # Vite dev server with HMR
```

## Contributing

This project follows the workflow defined in `# Enhanced Workflow Orchestration & Task Management.md`:

- Enter Plan Mode for tasks with 3+ steps
- Write tests before fixes (TDE)
- Update `tasks/lessons.md` after corrections
- Follow the Rule of Three for abstractions

## License

MIT

## Support

For issues or questions:
- Check the troubleshooting section
- Review AWS Bedrock documentation
- Verify your AWS account has proper access
