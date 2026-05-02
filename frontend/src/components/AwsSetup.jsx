import React, { useEffect, useRef, useState } from 'react';
import { saveAwsCredentials, listAwsProfiles, startAwsSsoLogin } from '../services/api';
import { X } from 'lucide-react';
import './AwsSetup.css';

/**
 * AWS SSO connect dialog.
 *
 * The user picks an SSO profile from their ~/.aws/config, the app spawns
 * `aws sso login --profile <name>` (the AWS CLI handles the browser flow +
 * token caching), and we surface its stdout live so they see the verification
 * URL and "Successfully logged in" message inside the app.
 *
 * After success we record the profile + region in the local DB so chat can
 * pass them to the Claude Code CLI via env vars.
 */
function AwsSetup({ onComplete, onClose }) {
  const [profiles, setProfiles] = useState([]);
  const [profilesError, setProfilesError] = useState(null);
  const [ssoProfile, setSsoProfile] = useState('');
  const [region, setRegion] = useState('us-east-1');
  const [step, setStep] = useState('idle'); // 'idle' | 'logging-in' | 'saving' | 'done'
  const [logLines, setLogLines] = useState([]);
  const [error, setError] = useState('');
  const logRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    listAwsProfiles()
      .then((rows) => {
        if (cancelled) return;
        setProfiles(rows);
        if (rows.length > 0) {
          setSsoProfile(rows[0].name);
          if (rows[0].region) setRegion(rows[0].region);
        }
      })
      .catch((err) => { if (!cancelled) setProfilesError(err.message); });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [logLines]);

  const handleConnect = async () => {
    setError('');
    setLogLines([]);
    setStep('logging-in');
    await startAwsSsoLogin(
      ssoProfile,
      (line, kind) => setLogLines((prev) => [...prev, { line, kind }]),
      async () => {
        setStep('saving');
        try {
          await saveAwsCredentials(true, ssoProfile, null, null, region);
          setStep('done');
          onComplete();
        } catch (err) {
          setError(err.message || 'Failed to save profile selection');
          setStep('idle');
        }
      },
      (err) => {
        setError(err);
        setStep('idle');
      }
    );
  };

  const noProfiles = !profilesError && profiles.length === 0;
  const busy = step === 'logging-in' || step === 'saving';

  return (
    <div className="aws-setup-overlay">
      <div className="aws-setup-modal">
        {onClose && !busy && (
          <button className="close-button" onClick={onClose}>
            <X size={20} />
          </button>
        )}

        <h2>Connect AWS Bedrock</h2>
        <p className="description">
          Sign in to AWS so Claude Code can talk to Bedrock. We'll run
          <code> aws sso login </code> for you and open your browser.
        </p>

        {error && <div className="error-message">{error}</div>}

        {profilesError && (
          <div className="error-message">
            Couldn't read AWS config: {profilesError}
          </div>
        )}

        {noProfiles && (
          <div className="info-box">
            <strong>No SSO profiles found in <code>~/.aws/config</code>.</strong>
            <p>
              Run <code>aws configure sso</code> in a terminal once to set up a profile,
              then come back here.
            </p>
          </div>
        )}

        {profiles.length > 0 && (
          <>
            <div className="form-group">
              <label>AWS SSO Profile</label>
              <select
                value={ssoProfile}
                onChange={(e) => {
                  setSsoProfile(e.target.value);
                  const match = profiles.find((p) => p.name === e.target.value);
                  if (match?.region) setRegion(match.region);
                }}
                disabled={busy}
              >
                {profiles.map((p) => (
                  <option key={p.name} value={p.name}>
                    {p.name}{p.region ? ` (${p.region})` : ''}
                  </option>
                ))}
              </select>
              <small>From your <code>~/.aws/config</code></small>
            </div>

            <div className="form-group">
              <label>Region</label>
              <select value={region} onChange={(e) => setRegion(e.target.value)} disabled={busy}>
                <option value="us-east-1">US East (N. Virginia)</option>
                <option value="us-west-2">US West (Oregon)</option>
                <option value="eu-west-1">EU (Ireland)</option>
                <option value="eu-central-1">EU (Frankfurt)</option>
                <option value="ap-southeast-1">Asia Pacific (Singapore)</option>
              </select>
            </div>

            <button
              type="button"
              onClick={handleConnect}
              disabled={busy || !ssoProfile}
              className="submit-button"
            >
              {step === 'logging-in' && 'Logging in…'}
              {step === 'saving'     && 'Saving…'}
              {step === 'idle'       && 'Connect'}
              {step === 'done'       && 'Connected'}
            </button>
          </>
        )}

        {logLines.length > 0 && (
          <div className="sso-log" ref={logRef}>
            {logLines.map((entry, i) => (
              <div key={i} className={`log-line ${entry.kind}`}>{entry.line}</div>
            ))}
          </div>
        )}

        <div className="help-text">
          <strong>What happens when you click Connect:</strong>
          <ul>
            <li>The app runs <code>aws sso login --profile {ssoProfile || '<profile>'}</code>.</li>
            <li>Your browser opens to AWS so you can approve the device code.</li>
            <li>AWS CLI caches the tokens in <code>~/.aws/sso/cache/</code>.</li>
            <li>Claude Code picks them up automatically on every chat turn.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

export default AwsSetup;
