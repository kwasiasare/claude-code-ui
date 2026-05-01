# ✅ Setup Complete!

Your Claude Code UI is ready to use with AWS SSO support!

## What Just Happened

✅ Backend dependencies installed (including AWS SSO package)  
✅ Frontend dependencies installed  
✅ JWT_SECRET generated and configured  
✅ Start script fixed  
✅ Ready to run!  

## Quick Start

### Step 1: Login to AWS SSO

```bash
aws sso login
```

This will open your browser for SSO authentication.

### Step 2: Start the Application

```bash
cd /home/kasare/claude/claude-code-ui
./start.sh
```

The app will start on:
- **Frontend**: http://localhost:3000
- **Backend**: http://localhost:3001

### Step 3: Configure AWS Connection

1. Open http://localhost:3000 in your browser
2. **Register** a new account (any username/password)
3. In the AWS Setup modal:
   - Click **"Use AWS SSO"** ✨
   - Profile name: `default` (or your profile from `~/.aws/config`)
   - Region: `us-east-1` (or your preferred region)
   - Click **"Connect Account"**

### Step 4: Create Your First Project

1. Click the **folder+** icon in the sidebar
2. Enter:
   - Name: "My First Project"
   - Folder Path: "/path/to/your/project"
   - Description: (optional)
3. Click **"Create"**

### Step 5: Start Chatting!

1. Click the **message+** icon to create a conversation
2. Type your message
3. Press **Enter**
4. Watch Claude respond in real-time! 🎉

---

## AWS SSO Configuration

Your SSO profile should be in `~/.aws/config`:

```bash
cat ~/.aws/config
```

Should show something like:
```ini
[profile default]
sso_session = my-sso
sso_account_id = 123456789012
sso_role_name = YourRoleName
region = us-east-1
```

If not configured, run:
```bash
aws configure sso
```

---

## Verify Bedrock Access

Test that your SSO role has Bedrock permissions:

```bash
aws bedrock list-foundation-models --region us-east-1
```

If this works, you're good to go!

---

## Environment Configuration

Your `.env` file has been created at:
```
/home/kasare/claude/claude-code-ui/backend/.env
```

With:
- ✅ JWT_SECRET: Auto-generated secure random value
- ✅ PORT: 3001
- ✅ DATABASE_PATH: ./database.sqlite

---

## Troubleshooting

### SSO Session Expired

If you see authentication errors:
```bash
aws sso login
```

Then refresh the browser - no need to reconfigure!

### "No credentials found"

Make sure you ran:
```bash
aws sso login
```

Verify with:
```bash
aws sts get-caller-identity
```

### "Access Denied" to Bedrock

Your SSO role needs Bedrock permissions. Ask your AWS admin to add:
```json
{
  "Effect": "Allow",
  "Action": [
    "bedrock:InvokeModel",
    "bedrock:InvokeModelWithResponseStream"
  ],
  "Resource": "arn:aws:bedrock:*::foundation-model/anthropic.claude-*"
}
```

### Backend Won't Start

Check if port 3001 is available:
```bash
lsof -i :3001
```

If something is using it:
```bash
lsof -ti:3001 | xargs kill -9
```

### Frontend Won't Connect

Make sure backend started successfully. Check:
```bash
curl http://localhost:3001/health
```

Should return: `{"status":"ok"}`

---

## Alternative: Use IAM Keys Instead

If SSO isn't working or you prefer IAM keys:

1. In the AWS Setup modal, click **"Use IAM Credentials"**
2. Enter your AWS Access Key ID
3. Enter your AWS Secret Access Key
4. Select region
5. Click "Connect Account"

---

## Files & Locations

```
/home/kasare/claude/claude-code-ui/
├── backend/
│   ├── .env                    # Your configuration
│   └── database.sqlite         # Created on first run
├── frontend/
├── docs/
│   ├── SSO_SETUP.md           # Complete SSO guide
│   └── ...
├── start.sh                    # Start script
└── SSO_CHANGES.md             # What changed
```

---

## Documentation

📚 **Complete guides available:**

- **SSO Setup**: `docs/SSO_SETUP.md`
- **Quick Start**: `docs/QUICKSTART.md`
- **Full Reference**: `docs/README.md`
- **Architecture**: `docs/ARCHITECTURE.md`
- **Deployment**: `docs/DEPLOYMENT.md`

---

## Next Steps

1. ✅ Run `aws sso login`
2. ✅ Run `./start.sh`
3. ✅ Open http://localhost:3000
4. ✅ Select "Use AWS SSO"
5. ✅ Create a project
6. ✅ Start chatting with Claude!

---

## Support

For issues:
- Check `docs/SSO_SETUP.md` troubleshooting section
- Verify SSO login: `aws sts get-caller-identity`
- Test Bedrock access: `aws bedrock list-foundation-models`

---

**You're all set! Enjoy chatting with Claude! 🚀**
