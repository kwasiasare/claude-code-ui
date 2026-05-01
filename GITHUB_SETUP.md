# GitHub Repository Setup Guide

Complete guide to create a GitHub repository and push your Claude Code UI.

## Method 1: Using GitHub CLI (Recommended)

### Step 1: Install GitHub CLI

```bash
# Install gh CLI
curl -fsSL https://cli.github.com/packages/githubcli-archive-keyring.gpg | sudo dd of=/usr/share/keyrings/githubcli-archive-keyring.gpg
sudo chmod go+r /usr/share/keyrings/githubcli-archive-keyring.gpg
echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/githubcli-archive-keyring.gpg] https://cli.github.com/packages stable main" | sudo tee /etc/apt/sources.list.d/github-cli.list > /dev/null
sudo apt update
sudo apt install gh -y
```

### Step 2: Authenticate

```bash
gh auth login
```

Choose:
- GitHub.com
- HTTPS
- Login with browser

### Step 3: Create Repository

```bash
cd /home/kasare/claude/claude-code-ui

# Create public repository
gh repo create kwasiasare/claude-code-ui --public --source=. --remote=origin

# Or private repository
gh repo create kwasiasare/claude-code-ui --private --source=. --remote=origin
```

### Step 4: Add Files and Push

```bash
# Add all files
git add .

# Create first commit
git commit -m "Initial commit: Claude Code UI with AWS Bedrock integration

Features:
- Full-stack web and desktop application
- AWS SSO and IAM credential support
- Real-time chat with Claude via Bedrock
- Project and conversation management
- React frontend with Electron wrapper
- Express backend with SQLite database
- Cross-platform support (Linux, Windows, macOS)

Co-Authored-By: Claude Sonnet 4.5 (1M context) <noreply@anthropic.com>"

# Push to GitHub
git push -u origin main
```

---

## Method 2: Manual Setup (GitHub Website)

### Step 1: Create Repository on GitHub

1. Go to: https://github.com/new
2. Owner: `kwasiasare`
3. Repository name: `claude-code-ui`
4. Description: "Claude Code UI - Web and Desktop App with AWS Bedrock Integration"
5. Choose: Public or Private
6. **Don't** initialize with README (we have files already)
7. Click "Create repository"

### Step 2: Push Code

GitHub will show commands like this:

```bash
cd /home/kasare/claude/claude-code-ui

# Add remote
git remote add origin https://github.com/kwasiasare/claude-code-ui.git

# Add all files
git add .

# Create first commit
git commit -m "Initial commit: Claude Code UI with AWS Bedrock integration

Features:
- Full-stack web and desktop application
- AWS SSO and IAM credential support
- Real-time chat with Claude via Bedrock
- Project and conversation management
- React frontend with Electron wrapper
- Express backend with SQLite database
- Cross-platform support (Linux, Windows, macOS)

Co-Authored-By: Claude Sonnet 4.5 (1M context) <noreply@anthropic.com>"

# Push to GitHub
git push -u origin main
```

If prompted for credentials:
- Username: `kwasiasare`
- Password: Use a Personal Access Token (not your password!)

### Create Personal Access Token

1. Go to: https://github.com/settings/tokens
2. Click "Generate new token (classic)"
3. Name: "Claude Code UI"
4. Select scopes: `repo` (full control)
5. Click "Generate token"
6. **Copy the token** (you won't see it again!)
7. Use this token as your password

---

## Method 3: Using SSH (Most Secure)

### Step 1: Generate SSH Key

```bash
# Generate key
ssh-keygen -t ed25519 -C "your-email@example.com"

# Start SSH agent
eval "$(ssh-agent -s)"

# Add key
ssh-add ~/.ssh/id_ed25519

# Copy public key
cat ~/.ssh/id_ed25519.pub
```

### Step 2: Add Key to GitHub

1. Go to: https://github.com/settings/keys
2. Click "New SSH key"
3. Title: "Linux Machine"
4. Paste your public key
5. Click "Add SSH key"

### Step 3: Create Repo and Push

```bash
# Create repo (manually on github.com first)
# Then:

cd /home/kasare/claude/claude-code-ui

git remote add origin git@github.com:kwasiasare/claude-code-ui.git
git add .
git commit -m "Initial commit: Claude Code UI

- Full-stack web and desktop application
- AWS SSO and IAM credential support
- Real-time chat with Claude via Bedrock
- Cross-platform support

Co-Authored-By: Claude Sonnet 4.5 (1M context) <noreply@anthropic.com>"

git push -u origin main
```

---

## Quick Commands (After Setup)

### Daily Workflow

```bash
# Check status
git status

# Add changes
git add .

# Commit
git commit -m "Description of changes"

# Push
git push

# Pull latest
git pull
```

### Create Branches

```bash
# Create feature branch
git checkout -b feature/new-feature

# Push branch
git push -u origin feature/new-feature

# Switch back to main
git checkout main
```

---

## What Will Be Pushed

All files except those in `.gitignore`:

```
✅ backend/ (source code)
✅ frontend/ (source code)
✅ electron/ (electron wrapper)
✅ docs/ (documentation)
✅ All build scripts
✅ All documentation files
✅ Configuration files

❌ node_modules/ (ignored)
❌ .env (ignored)
❌ database.sqlite (ignored)
❌ dist/ builds (ignored)
```

Users will clone and run:
```bash
git clone https://github.com/kwasiasare/claude-code-ui.git
cd claude-code-ui
./start.sh  # or ./start-desktop.sh
```

---

## Repository Settings

### After Pushing

1. **Add Description**
   - Settings → General → Description
   - "Claude Code UI - Web and Desktop App with AWS Bedrock Integration"

2. **Add Topics**
   - claude, bedrock, aws, electron, react, ai, chatbot

3. **Add README Preview**
   - Your README.md will auto-display

4. **Enable Issues** (optional)
   - For bug reports and feature requests

5. **Add License**
   - Already MIT in package.json

---

## Sharing the Repository

### Public Repository

Share the URL:
```
https://github.com/kwasiasare/claude-code-ui
```

Others can:
```bash
git clone https://github.com/kwasiasare/claude-code-ui.git
cd claude-code-ui
# Follow README.md or QUICKSTART.md
```

### Private Repository

Add collaborators:
1. Settings → Collaborators
2. Add GitHub usernames
3. They'll get email invitation

---

## Repository Structure on GitHub

```
kwasiasare/claude-code-ui
│
├── 📄 README.md (auto-displayed)
├── 📁 backend/
├── 📁 frontend/
├── 📁 electron/
├── 📁 docs/
├── 📜 Various .md files
└── 🔧 Build scripts
```

---

## Best Practices

### Commit Messages

Use descriptive messages:
```bash
# Good
git commit -m "Fix: Frontend loading in packaged Electron app"
git commit -m "Add: Windows installer build script"
git commit -m "Update: AWS SSO support for all platforms"

# Bad
git commit -m "fix"
git commit -m "updates"
git commit -m "wip"
```

### Branch Strategy

```bash
main        # Stable, working code
develop     # Integration branch
feature/*   # New features
fix/*       # Bug fixes
```

### Tags for Releases

```bash
# Tag a release
git tag -a v1.0.0 -m "Version 1.0.0 - Initial release"
git push origin v1.0.0

# List tags
git tag
```

---

## Troubleshooting

### Authentication Failed

**HTTPS:**
- Use Personal Access Token, not password
- Token needs `repo` scope

**SSH:**
- Verify key added to GitHub
- Test: `ssh -T git@github.com`

### Push Rejected

```bash
# Pull first
git pull origin main --rebase

# Then push
git push origin main
```

### Large Files

```bash
# If files >100MB
git lfs install
git lfs track "*.AppImage"
git add .gitattributes
```

---

## Quick Start Script

Save as `push-to-github.sh`:

```bash
#!/bin/bash

echo "Pushing Claude Code UI to GitHub..."

# Create repo (replace with actual command after gh auth)
gh repo create kwasiasare/claude-code-ui --public --source=. --remote=origin --push

echo "✅ Repository created and code pushed!"
echo ""
echo "URL: https://github.com/kwasiasare/claude-code-ui"
```

---

## Summary

**Easiest Method:** GitHub CLI
```bash
gh auth login
gh repo create kwasiasare/claude-code-ui --public --source=. --remote=origin
git add .
git commit -m "Initial commit"
git push -u origin main
```

**Manual Method:** Create on GitHub.com, then push
```bash
# Create repo on website first, then:
git remote add origin https://github.com/kwasiasare/claude-code-ui.git
git add .
git commit -m "Initial commit"
git push -u origin main
```

**After Pushing:**
- View at: https://github.com/kwasiasare/claude-code-ui
- Share with others
- Enable issues for feedback
- Add topics for discoverability

---

**Ready to push? Follow Method 1 or 2 above!**
