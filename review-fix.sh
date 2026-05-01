#!/bin/bash

echo "═══════════════════════════════════════════════════════════"
echo "🔍 Code Review - Post-Fix Analysis"
echo "═══════════════════════════════════════════════════════════"
echo ""

# Color codes
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 1. Check for debugging code
echo "1. Checking for debugging artifacts..."
if grep -r "console.log\|debugger\|console.debug" --include="*.js" --include="*.jsx" electron/ backend/ frontend/src/ 2>/dev/null | grep -v "node_modules" | grep -v "dist"; then
    echo -e "${YELLOW}⚠️  Found console.log or debugger statements${NC}"
else
    echo -e "${GREEN}✓ Clean - no debugging code${NC}"
fi

# 2. Check for TODO/FIXME
echo ""
echo "2. Checking for unresolved TODOs..."
if grep -r "TODO\|FIXME\|HACK\|XXX" --include="*.js" --include="*.jsx" electron/ backend/ frontend/src/ 2>/dev/null | grep -v "node_modules" | grep -v "dist"; then
    echo -e "${YELLOW}⚠️  Found TODO/FIXME comments${NC}"
else
    echo -e "${GREEN}✓ No unresolved TODOs${NC}"
fi

# 3. Check for hardcoded secrets
echo ""
echo "3. Checking for hardcoded secrets..."
if grep -ri "password\s*=\s*[\"']\|apikey\s*=\s*[\"']\|secret\s*=\s*[\"']" --include="*.js" --include="*.jsx" electron/ backend/ frontend/src/ 2>/dev/null | grep -v "node_modules" | grep -v "JWT_SECRET" | grep -v "secretAccessKey" | grep -v "password_hash"; then
    echo -e "${RED}❌ Found potential hardcoded secrets!${NC}"
else
    echo -e "${GREEN}✓ No hardcoded secrets found${NC}"
fi

# 4. Check for .env in git
echo ""
echo "4. Checking for tracked secrets..."
if [ -d ".git" ]; then
    if git ls-files | grep -E "\.env$|credentials|secrets" 2>/dev/null; then
        echo -e "${RED}❌ Secret files are tracked in git!${NC}"
    else
        echo -e "${GREEN}✓ No secret files tracked${NC}"
    fi
else
    echo -e "${YELLOW}⚠️  Not a git repository${NC}"
fi

# 5. Check file sizes
echo ""
echo "5. Checking for large files..."
if find . -type f -size +5M -not -path "*/node_modules/*" -not -path "*/.git/*" -not -path "*/dist/*" 2>/dev/null; then
    echo -e "${YELLOW}⚠️  Found large files (>5MB)${NC}"
else
    echo -e "${GREEN}✓ No large files${NC}"
fi

# 6. Check for common vulnerabilities
echo ""
echo "6. Checking for common security issues..."
ISSUES=0

if grep -r "eval(" --include="*.js" --include="*.jsx" electron/ backend/ frontend/src/ 2>/dev/null | grep -v "node_modules"; then
    echo -e "${RED}  ❌ Found eval() usage${NC}"
    ISSUES=$((ISSUES+1))
fi

if grep -r "innerHTML\s*=" --include="*.js" --include="*.jsx" frontend/src/ 2>/dev/null | grep -v "node_modules"; then
    echo -e "${YELLOW}  ⚠️  Found innerHTML usage (potential XSS)${NC}"
    ISSUES=$((ISSUES+1))
fi

if grep -r "dangerouslySetInnerHTML" --include="*.jsx" frontend/src/ 2>/dev/null | grep -v "node_modules"; then
    echo -e "${YELLOW}  ⚠️  Found dangerouslySetInnerHTML${NC}"
    ISSUES=$((ISSUES+1))
fi

if [ $ISSUES -eq 0 ]; then
    echo -e "${GREEN}✓ No obvious security issues${NC}"
fi

# 7. Check dependencies
echo ""
echo "7. Checking for outdated dependencies..."
if command -v npm &> /dev/null; then
    cd backend 2>/dev/null && npm outdated 2>/dev/null | head -10
    cd ../frontend 2>/dev/null && npm outdated 2>/dev/null | head -10
    cd ../electron 2>/dev/null && npm outdated 2>/dev/null | head -10
    cd ..
fi

# 8. Summary
echo ""
echo "═══════════════════════════════════════════════════════════"
echo "📋 Manual Review Checklist"
echo "═══════════════════════════════════════════════════════════"
echo ""
echo "[ ] Does the fix solve the original problem?"
echo "[ ] Are there any unintended side effects?"
echo "[ ] Is error handling appropriate?"
echo "[ ] Are edge cases handled?"
echo "[ ] Is the code clear and maintainable?"
echo "[ ] Have you tested locally?"
echo "[ ] Is documentation updated?"
echo "[ ] Are there any breaking changes?"
echo ""
echo "═══════════════════════════════════════════════════════════"
echo "✅ Automated checks complete"
echo ""
echo "Next steps:"
echo "  1. Review any warnings above"
echo "  2. Complete manual checklist"
echo "  3. Test changes locally"
echo "  4. Commit with descriptive message"
echo "═══════════════════════════════════════════════════════════"
