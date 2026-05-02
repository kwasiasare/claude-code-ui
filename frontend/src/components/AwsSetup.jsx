import React, { useState } from 'react';
import { saveAwsCredentials } from '../services/api';
import { X } from 'lucide-react';
import './AwsSetup.css';

function AwsSetup({ onComplete, onClose }) {
  const [useSSO, setUseSSO] = useState(true);
  const [ssoProfile, setSsoProfile] = useState('default');
  const [accessKeyId, setAccessKeyId] = useState('');
  const [secretAccessKey, setSecretAccessKey] = useState('');
  const [region, setRegion] = useState('us-east-1');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (useSSO) {
        await saveAwsCredentials(true, ssoProfile, null, null, region);
      } else {
        await saveAwsCredentials(false, null, accessKeyId, secretAccessKey, region);
      }
      onComplete();
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Failed to save credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="aws-setup-overlay">
      <div className="aws-setup-modal">
        {onClose && (
          <button className="close-button" onClick={onClose}>
            <X size={20} />
          </button>
        )}

        <h2>Connect AWS Bedrock Account</h2>
        <p className="description">
          Choose how to connect to AWS Bedrock. Use SSO if you login with <code>aws sso login</code>,
          or provide IAM credentials for programmatic access.
        </p>

        {error && <div className="error-message">{error}</div>}

        <div className="credential-type-toggle">
          <button
            type="button"
            className={`toggle-button ${useSSO ? 'active' : ''}`}
            onClick={() => setUseSSO(true)}
          >
            Use AWS SSO
          </button>
          <button
            type="button"
            className={`toggle-button ${!useSSO ? 'active' : ''}`}
            onClick={() => setUseSSO(false)}
          >
            Use IAM Credentials
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {useSSO ? (
            <>
              <div className="info-box">
                <strong>Using AWS SSO</strong>
                <p>Make sure you've run <code>aws sso login</code> in your terminal before using the app.</p>
              </div>

              <div className="form-group">
                <label>SSO Profile Name</label>
                <input
                  type="text"
                  value={ssoProfile}
                  onChange={(e) => setSsoProfile(e.target.value)}
                  placeholder="default"
                />
                <small>The profile name from your <code>~/.aws/config</code> file</small>
              </div>
            </>
          ) : (
            <>
              <div className="form-group">
                <label>AWS Access Key ID</label>
                <input
                  type="text"
                  value={accessKeyId}
                  onChange={(e) => setAccessKeyId(e.target.value)}
                  required
                  placeholder="AKIAIOSFODNN7EXAMPLE"
                />
              </div>

              <div className="form-group">
                <label>AWS Secret Access Key</label>
                <input
                  type="password"
                  value={secretAccessKey}
                  onChange={(e) => setSecretAccessKey(e.target.value)}
                  required
                  placeholder="wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY"
                />
              </div>
            </>
          )}

          <div className="form-group">
            <label>AWS Region</label>
            <select value={region} onChange={(e) => setRegion(e.target.value)}>
              <option value="us-east-1">US East (N. Virginia)</option>
              <option value="us-west-2">US West (Oregon)</option>
              <option value="eu-west-1">EU (Ireland)</option>
              <option value="ap-southeast-1">Asia Pacific (Singapore)</option>
            </select>
          </div>

          <button type="submit" disabled={loading} className="submit-button">
            {loading ? 'Saving...' : 'Connect Account'}
          </button>
        </form>

        <div className="help-text">
          <strong>Need help?</strong>
          <ul>
            {useSSO ? (
              <>
                <li>Run <code>aws sso login</code> in your terminal first</li>
                <li>Your SSO role needs the <code>bedrock:InvokeModel</code> permission</li>
                <li>The profile name should match your <code>~/.aws/config</code> file</li>
              </>
            ) : (
              <>
                <li>Create an IAM user with programmatic access</li>
                <li>Attach the <code>bedrock:InvokeModel</code> permission</li>
                <li>Generate access keys for the IAM user</li>
              </>
            )}
            <li>Ensure Claude models are enabled in your Bedrock console</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

export default AwsSetup;
