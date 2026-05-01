#!/bin/bash

echo "═══════════════════════════════════════════════════════════"
echo "📤 Pushing Claude Code UI to GitHub"
echo "═══════════════════════════════════════════════════════════"
echo ""

# Check if gh is installed
if ! command -v gh &> /dev/null; then
    echo "❌ GitHub CLI (gh) not installed"
    echo ""
    echo "Please install it first:"
    echo "  See GITHUB_SETUP.md for instructions"
    echo ""
    echo "Or create repo manually on GitHub.com"
    exit 1
fi

# Check if authenticated
if ! gh auth status &> /dev/null; then
    echo "🔐 Not authenticated with GitHub"
    echo ""
    echo "Running authentication..."
    gh auth login
fi

echo "📝 Adding files to git..."
git add .

echo ""
echo "💬 Creating commit..."
git commit -m "Initial commit: Claude Code UI with AWS Bedrock integration

Features:
- Full-stack web and desktop application
- AWS SSO and IAM credential support
- Real-time chat with Claude via Bedrock
- Project and conversation management
- React frontend with Electron desktop wrapper
- Express backend with SQLite database
- Cross-platform support (Linux, Windows, macOS)
- Comprehensive documentation (4000+ lines)

Tech Stack:
- Backend: Node.js, Express, AWS Bedrock SDK
- Frontend: React, Vite, Zustand
- Desktop: Electron, electron-builder
- Database: SQLite

Co-Authored-By: Claude Sonnet 4.5 (1M context) <noreply@anthropic.com>"

echo ""
echo "🚀 Creating repository on GitHub..."
gh repo create kwasiasare/claude-code-ui \
    --public \
    --source=. \
    --remote=origin \
    --description="Claude Code UI - Web and Desktop App with AWS Bedrock Integration" \
    --push

echo ""
echo "═══════════════════════════════════════════════════════════"
echo "✅ Success! Repository created and code pushed!"
echo ""
echo "🔗 Repository URL:"
echo "   https://github.com/kwasiasare/claude-code-ui"
echo ""
echo "📋 Next steps:"
echo "   - View repo: gh repo view kwasiasare/claude-code-ui --web"
echo "   - Add topics/description on GitHub"
echo "   - Share with collaborators"
echo "═══════════════════════════════════════════════════════════"
