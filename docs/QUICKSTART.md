# Quick Start Guide

Get Claude Code UI running in 5 minutes!

## Step 1: Install Dependencies

```bash
cd backend
npm install

cd ../frontend
npm install
```

## Step 2: Configure Backend

```bash
cd backend
cp .env.example .env
```

Edit `.env` and set a secure JWT_SECRET:
```env
JWT_SECRET=your-very-secure-random-string-here
```

## Step 3: Start the Application

### Option A: Use the start script (Linux/Mac)

```bash
./start.sh
```

### Option B: Start manually

Terminal 1 (Backend):
```bash
cd backend
npm run dev
```

Terminal 2 (Frontend):
```bash
cd frontend
npm run dev
```

## Step 4: Open Your Browser

Navigate to: `http://localhost:3000`

## Step 5: First Time Setup

1. **Register** a new account (any username/password)
2. **Enter AWS Credentials**:
   - AWS Access Key ID
   - AWS Secret Access Key  
   - Region (select closest to you)

## Step 6: Create Your First Project

1. Click the **folder+** icon in the sidebar
2. Enter:
   - Name: "My First Project"
   - Folder Path: "/home/your-username/projects/my-project"
   - Description: (optional)
3. Click **Create**

## Step 7: Start Chatting

1. Click the **message+** icon to create a conversation
2. Type your message in the text box
3. Press **Enter** to send
4. Watch Claude respond in real-time!

## AWS Bedrock Prerequisites

Before using, ensure:

1. ✓ AWS account has Bedrock access
2. ✓ Claude models are enabled in Bedrock console:
   - Go to AWS Console → Bedrock → Model Access
   - Request access to Anthropic models
3. ✓ IAM user has `bedrock:InvokeModel` permission

### Minimal IAM Policy

```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Action": [
      "bedrock:InvokeModel",
      "bedrock:InvokeModelWithResponseStream"
    ],
    "Resource": "arn:aws:bedrock:*::foundation-model/anthropic.claude-*"
  }]
}
```

## Common Issues

### "AWS credentials not configured"
- Go to Settings (gear icon) and re-enter credentials
- Verify access keys are correct

### "No models available"
- Enable Claude models in AWS Bedrock console
- Wait 5-10 minutes for access to be granted

### Backend won't start
- Check if port 3001 is already in use
- Try: `lsof -ti:3001 | xargs kill -9` then restart

### Frontend won't connect
- Ensure backend is running first
- Check `http://localhost:3001/health` returns `{"status":"ok"}`

## Next Steps

- Explore different Claude models (Sonnet, Opus, Haiku)
- Create multiple projects for different workflows
- Organize conversations by topic
- Check out the full README.md for advanced features

## Tips

- Use **Shift+Enter** for multi-line messages
- Switch models mid-conversation using the dropdown
- Create separate conversations for different topics
- Messages are saved automatically

Happy coding with Claude! 🚀
