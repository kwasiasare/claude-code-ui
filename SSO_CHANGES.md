# ✨ AWS SSO Support Added!

The Claude Code UI now supports **AWS SSO authentication**! You can now use `aws sso login` instead of managing IAM access keys.

## What's New?

### ✅ Dual Authentication Support

Choose how you want to authenticate:
1. **AWS SSO** - Use your SSO credentials (NEW!)
2. **IAM Access Keys** - Traditional programmatic access

### ✅ Better Security

- SSO credentials managed by AWS CLI
- Automatic credential rotation
- No access keys stored in database (SSO mode)
- MFA support through SSO

### ✅ Easier Setup for SSO Users

If you already use `aws sso login`:
1. Login via SSO: `aws sso login`
2. Start the app
3. Select "Use AWS SSO"
4. Enter your profile name
5. Done!

## Quick Start (SSO)

```bash
# 1. Login via SSO
aws sso login

# 2. Install dependencies (if not done)
cd backend && npm install

# 3. Start the app
./start.sh

# 4. In the browser:
#    - Click "Use AWS SSO"
#    - Profile: "default"
#    - Region: your region
#    - Connect!
```

## What Changed?

### Backend Changes

**Files Modified:**
- ✅ `backend/bedrock-client.js` - Added SSO credential support
- ✅ `backend/database.js` - Added SSO fields to schema
- ✅ `backend/routes.js` - Updated to handle SSO config
- ✅ `backend/package.json` - Added `@aws-sdk/credential-providers`

**New Features:**
- Supports AWS credential provider chain
- Falls back to environment variables
- Handles SSO profile configuration

### Frontend Changes

**Files Modified:**
- ✅ `frontend/src/components/AwsSetup.jsx` - Added SSO toggle UI
- ✅ `frontend/src/components/AwsSetup.css` - New toggle button styles
- ✅ `frontend/src/services/api.js` - Updated API signature

**New UI:**
- Toggle between SSO and IAM modes
- SSO profile name input
- Context-aware help text

### Documentation

**New Files:**
- ✅ `docs/SSO_SETUP.md` - Complete SSO setup guide

## How to Use

### For SSO Users

```bash
# Step 1: Configure SSO (first time only)
aws configure sso

# Step 2: Login
aws sso login

# Step 3: Use the app
# Select "Use AWS SSO" in the setup modal
```

### For IAM Users

Nothing changed! Continue using access keys as before:
- Select "Use IAM Credentials"
- Enter your access key and secret
- Connect

## Installation

```bash
# Backend - install new dependency
cd backend
npm install

# Frontend - no new dependencies needed
cd frontend
# (already installed)
```

## Troubleshooting

### "No credentials found"
```bash
# Make sure you're logged in
aws sso login

# Verify credentials work
aws sts get-caller-identity
```

### "Access Denied"
```bash
# Test Bedrock access
aws bedrock list-foundation-models --region us-east-1

# If this fails, your SSO role needs Bedrock permissions
```

### "Profile not found"
```bash
# Check your profiles
aws configure list-profiles

# View your config
cat ~/.aws/config

# Use the profile name from your config
```

## Migration Guide

### Switching from IAM Keys to SSO

1. Configure AWS SSO: `aws configure sso`
2. Login: `aws sso login`
3. Open the app's AWS Setup
4. Click "Use AWS SSO"
5. Enter profile name (usually "default")
6. Click "Connect Account"

Your old IAM credentials will be removed automatically.

## Technical Details

### Database Schema

New fields in `aws_credentials` table:

```sql
use_sso BOOLEAN DEFAULT 0
sso_profile TEXT
```

IAM fields now optional:
```sql
aws_access_key_id TEXT  -- Optional if using SSO
aws_secret_access_key TEXT  -- Optional if using SSO
```

### Bedrock Client API

New constructor signature:

```javascript
// Old (still works)
new BedrockClient(accessKeyId, secretAccessKey, region)

// New SSO support
new BedrockClient(null, null, region, ssoProfile)

// Default credential chain
new BedrockClient(null, null, region)
```

### Credential Resolution Order

1. Explicit IAM credentials (if provided)
2. SSO profile (if specified)
3. Environment variables (AWS_ACCESS_KEY_ID, etc.)
4. AWS CLI credentials (~/.aws/credentials)
5. SSO credentials (~/.aws/sso/cache/)
6. EC2 instance profile (if running on EC2)

## Security Improvements

### SSO Mode (Recommended)
- ✅ Credentials managed by AWS CLI
- ✅ Automatic expiration/rotation
- ✅ MFA enforcement possible
- ✅ Centralized access management
- ✅ Audit trails via CloudTrail

### IAM Mode
- ⚠️ Manual credential management
- ⚠️ Stored in database
- ⚠️ No automatic expiration

## Documentation

**Complete guide:** [docs/SSO_SETUP.md](docs/SSO_SETUP.md)

Includes:
- Step-by-step SSO configuration
- IAM vs SSO comparison
- Troubleshooting guide
- Security best practices
- Multiple account setup
- Migration instructions

## Testing

Test both modes:

### Test SSO Mode
```bash
# Login
aws sso login

# Start app
./start.sh

# Select "Use AWS SSO" in browser
# Create project and send message
```

### Test IAM Mode
```bash
# Start app
./start.sh

# Select "Use IAM Credentials"
# Enter access keys
# Create project and send message
```

## Compatibility

- ✅ Backward compatible with existing IAM credentials
- ✅ No breaking changes to existing deployments
- ✅ Can switch between modes anytime
- ✅ Works with all AWS regions

## Performance

No performance impact:
- SSO credential resolution is cached
- Same API calls to Bedrock
- No additional network requests

## Dependencies

**New Backend Dependency:**
```json
{
  "@aws-sdk/credential-providers": "^3.540.0"
}
```

**Frontend:** No new dependencies

## Rollback

If you encounter issues:

1. **Frontend:** Use "IAM Credentials" mode instead
2. **Backend:** App falls back to environment variables if SSO fails
3. **Database:** New fields are optional, backward compatible

## Future Enhancements

Potential additions:
- [ ] Assume role support
- [ ] Multiple profile management per user
- [ ] Credential refresh indicator
- [ ] SSO session status display
- [ ] Role switching UI

## Support

For issues:
1. Check [docs/SSO_SETUP.md](docs/SSO_SETUP.md) troubleshooting section
2. Verify AWS CLI SSO configuration
3. Test credentials: `aws sts get-caller-identity`
4. Check Bedrock access: `aws bedrock list-foundation-models`

## Summary

| Before | After |
|--------|-------|
| IAM keys only | IAM keys OR SSO |
| Manual credential management | Automatic via AWS CLI |
| Keys in database | SSO via AWS CLI cache |
| Manual rotation | Automatic expiration |

**Recommendation:** Use SSO for better security and convenience!

---

**Ready to try it?**

```bash
aws sso login
./start.sh
```

Select "Use AWS SSO" in the app and you're good to go! 🚀
