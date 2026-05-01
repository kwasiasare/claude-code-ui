# AWS SSO Setup Guide

Complete guide for using Claude Code UI with AWS SSO credentials.

## What Changed?

The app now supports **both** authentication methods:
1. **AWS SSO** (recommended for SSO users) ✨ NEW
2. **IAM Access Keys** (traditional method)

## Option 1: Using AWS SSO (Recommended)

### Prerequisites

- AWS CLI v2 installed
- AWS SSO configured in your organization
- Bedrock access via SSO role

### Step 1: Configure AWS SSO

If you haven't already, configure SSO:

```bash
aws configure sso
```

Follow the prompts:
```
SSO session name: my-sso
SSO start URL: https://your-org.awsapps.com/start
SSO region: us-east-1
SSO registration scopes: sso:account:access
```

This creates a profile in `~/.aws/config`:

```ini
[profile default]
sso_session = my-sso
sso_account_id = 123456789012
sso_role_name = YourRoleName
region = us-east-1
output = json

[sso-session my-sso]
sso_start_url = https://your-org.awsapps.com/start
sso_region = us-east-1
sso_registration_scopes = sso:account:access
```

### Step 2: Login via SSO

Before starting the app:

```bash
aws sso login
```

Or with a specific profile:

```bash
aws sso login --profile your-profile-name
```

This opens your browser for authentication. Once complete, your credentials are cached.

### Step 3: Verify Bedrock Access

Test that your SSO role has Bedrock permissions:

```bash
aws bedrock list-foundation-models --region us-east-1
```

If this works, you're good to go!

### Step 4: Configure the App

1. Start the Claude Code UI
2. In the AWS Setup modal:
   - Click **"Use AWS SSO"**
   - Enter your profile name (usually `default`)
   - Select your region
   - Click **"Connect Account"**

That's it! The app will use your SSO credentials automatically.

## Option 2: Using IAM Access Keys

If you prefer traditional access keys or don't use SSO:

### Step 1: Create IAM User

```bash
# Via AWS Console or CLI
aws iam create-user --user-name claude-bedrock-user
```

### Step 2: Attach Bedrock Policy

Create a policy file `bedrock-policy.json`:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "bedrock:InvokeModel",
        "bedrock:InvokeModelWithResponseStream",
        "bedrock:ListFoundationModels"
      ],
      "Resource": "arn:aws:bedrock:*::foundation-model/anthropic.claude-*"
    }
  ]
}
```

Attach it:

```bash
aws iam create-policy --policy-name ClaudeBedrockAccess --policy-document file://bedrock-policy.json
aws iam attach-user-policy --user-name claude-bedrock-user --policy-arn arn:aws:iam::ACCOUNT_ID:policy/ClaudeBedrockAccess
```

### Step 3: Create Access Keys

```bash
aws iam create-access-key --user-name claude-bedrock-user
```

Save the output:
```json
{
  "AccessKey": {
    "AccessKeyId": "AKIAIOSFODNN7EXAMPLE",
    "SecretAccessKey": "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY"
  }
}
```

### Step 4: Configure the App

1. Start the Claude Code UI
2. In the AWS Setup modal:
   - Click **"Use IAM Credentials"**
   - Enter Access Key ID
   - Enter Secret Access Key
   - Select your region
   - Click **"Connect Account"**

## How It Works

### SSO Mode

When you select SSO:
- App uses the AWS SDK's default credential chain
- SDK automatically finds your SSO credentials in `~/.aws/`
- Credentials are refreshed automatically before they expire
- No credentials stored in the app database

### IAM Mode

When you use IAM keys:
- Credentials are stored in the app's database
- App explicitly uses these credentials
- You manage expiration/rotation manually

## Credential Refresh

### SSO Credentials

SSO credentials typically expire after 8-12 hours. When they expire:

1. You'll see authentication errors in the app
2. Run `aws sso login` again in your terminal
3. Continue using the app (no reconfiguration needed)

### IAM Access Keys

IAM access keys don't expire unless you rotate them. If you need to update:

1. Open AWS Setup in the app
2. Enter new credentials
3. Click "Connect Account"

## Troubleshooting

### "No credentials found"

**SSO Mode:**
```bash
# Check if you're logged in
aws sts get-caller-identity

# If error, login again
aws sso login
```

**IAM Mode:**
- Verify credentials are correct
- Check if access keys are active in IAM console

### "Access Denied" when calling Bedrock

**Check permissions:**
```bash
# Test Bedrock access
aws bedrock list-foundation-models --region us-east-1

# Check your identity
aws sts get-caller-identity
```

**SSO Mode:**
- Verify your SSO role has Bedrock permissions
- Ask your AWS admin to grant `bedrock:InvokeModel` permission

**IAM Mode:**
- Check the IAM policy is attached to your user
- Verify the policy allows `bedrock:InvokeModel`

### "Profile not found"

**Check your AWS config:**
```bash
# List profiles
aws configure list-profiles

# View config
cat ~/.aws/config
```

Make sure the profile name in the app matches your config.

### SSO session expired

```bash
# Login again
aws sso login

# Or with profile
aws sso login --profile your-profile
```

The app will automatically use the refreshed credentials.

## Backend Changes

For developers, here's what changed:

### 1. Database Schema

Added SSO support to `aws_credentials` table:

```sql
CREATE TABLE aws_credentials (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  use_sso BOOLEAN DEFAULT 0,      -- NEW
  sso_profile TEXT,                 -- NEW
  aws_access_key_id TEXT,          -- Now optional
  aws_secret_access_key TEXT,      -- Now optional
  aws_region TEXT DEFAULT 'us-east-1',
  ...
);
```

### 2. Bedrock Client

Updated to support credential provider chain:

```javascript
// bedrock-client.js
import { fromSSO } from '@aws-sdk/credential-providers';

export class BedrockClient {
  constructor(accessKeyId = null, secretAccessKey = null, region = 'us-east-1', ssoProfile = null) {
    const clientConfig = { region };

    if (accessKeyId && secretAccessKey) {
      // Use explicit credentials
      clientConfig.credentials = { accessKeyId, secretAccessKey };
    } else if (ssoProfile) {
      // Use SSO credentials
      clientConfig.credentials = fromSSO({ profile: ssoProfile });
    }
    // Otherwise use default chain (environment, SSO, instance profile)

    this.client = new BedrockRuntimeClient(clientConfig);
  }
}
```

### 3. Dependencies

Added credential provider:

```json
{
  "dependencies": {
    "@aws-sdk/credential-providers": "^3.540.0"
  }
}
```

## Security Considerations

### SSO (More Secure)
- ✅ Credentials stored by AWS CLI, not in app database
- ✅ Automatic rotation/expiration
- ✅ Centralized access management
- ✅ Audit trails via AWS CloudTrail
- ✅ MFA enforcement possible

### IAM Keys (Less Secure)
- ⚠️ Credentials stored in app database
- ⚠️ Manual rotation required
- ⚠️ No automatic expiration
- ⚠️ Risk if database is compromised

**Recommendation:** Use SSO for production deployments.

## Multiple AWS Accounts

### SSO with Multiple Accounts

Configure multiple profiles:

```ini
[profile account1]
sso_session = my-sso
sso_account_id = 111111111111
sso_role_name = BedrockUser
region = us-east-1

[profile account2]
sso_session = my-sso
sso_account_id = 222222222222
sso_role_name = BedrockUser
region = us-west-2
```

Switch accounts in the app by changing the profile name.

### IAM with Multiple Accounts

Create separate users in each account and switch credentials in the app.

## Migration from IAM to SSO

If you're currently using IAM keys and want to switch to SSO:

1. Configure AWS SSO (see Step 1 above)
2. Run `aws sso login`
3. Open the app's AWS Setup
4. Click "Use AWS SSO"
5. Enter your profile name
6. Click "Connect Account"

The app will delete your old IAM credentials and use SSO going forward.

## Environment Variables (Alternative)

For server deployments, you can also use environment variables:

```bash
# Set these before starting the backend
export AWS_ACCESS_KEY_ID=AKIA...
export AWS_SECRET_ACCESS_KEY=...
export AWS_REGION=us-east-1
```

The app will use these if no user-specific credentials are configured.

## Production Best Practices

1. **Use SSO** for all production deployments
2. **Enable MFA** on SSO accounts
3. **Rotate IAM keys** if you must use them (every 90 days)
4. **Use least privilege** - only grant Bedrock permissions
5. **Monitor usage** via CloudTrail
6. **Set up billing alerts** for unexpected Bedrock costs

## Summary

| Feature | SSO | IAM Keys |
|---------|-----|----------|
| **Setup Complexity** | Medium | Simple |
| **Security** | High | Medium |
| **Credential Storage** | AWS CLI | App Database |
| **Expiration** | Automatic | Manual |
| **MFA Support** | Yes | No |
| **Best For** | Organizations, Production | Development, Testing |

**Recommendation:** Use SSO if your organization supports it. Otherwise, use IAM keys with regular rotation.

## Next Steps

After setup:
1. Create your first project
2. Start a conversation
3. Begin chatting with Claude!

For issues, see the main [README.md](README.md) troubleshooting section.
