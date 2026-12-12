import { useState } from 'react';
import {
  ArrowLeft,
  Check,
  CircleCheck,
  Eye,
  EyeOff,
  KeyRound,
  LockKeyhole,
  Mail,
} from 'lucide-react';
import { Link } from 'react-router-dom';

function BrandPanel() {
  return (
    <section className="login-brand-panel">
      <div className="brand-content">
        <div className="brand-logo">
          <div className="brand-logo-icon">A</div>
          <div>
            <h2>TEAMA</h2>
            <span>Admin</span>
          </div>
        </div>
        <div className="brand-message">
          <h1>
            Manage Your
            <br />
            Business Operations
            <br />
            in One Place
          </h1>
          <ul className="brand-features">
            <li>
              <span className="feature-check"><Check size={11} /></span>
              Merchants &amp; Customers
            </li>
            <li>
              <span className="feature-check"><Check size={11} /></span>
              Orders &amp; Settlements
            </li>
            <li>
              <span className="feature-check"><Check size={11} /></span>
              Reports &amp; Analytics
            </li>
          </ul>
        </div>
      </div>
      <div className="brand-wave brand-wave-one" />
      <div className="brand-wave brand-wave-two" />
    </section>
  );
}

function RecoveryError({ error }) {
  return error ? <p className="login-error" role="alert">{error}</p> : null;
}

function ForgotPasswordView({ email, onEmailChange, onSubmit, loading, error }) {
  return (
    <div className="login-card recovery-card">
      <div className="login-icon"><KeyRound size={18} /></div>
      <h2>Forgot Password</h2>
      <p className="login-subtitle">
        Enter your registered email address to receive a password reset link.
      </p>
      <form onSubmit={onSubmit}>
        <div className="form-group">
          <label htmlFor="recovery-email">Email Address</label>
          <div className="input-wrapper">
            <span className="input-icon"><Mail size={16} /></span>
            <input
              id="recovery-email"
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(event) => onEmailChange(event.target.value)}
              autoComplete="email"
              required
            />
          </div>
        </div>
        <RecoveryError error={error} />
        <button type="submit" className="login-button" disabled={loading}>
          {loading ? 'Sending...' : 'Send Reset Link'}
        </button>
      </form>
      <Link className="recovery-back-link" to="/login">
        <ArrowLeft size={12} /> Back to Login
      </Link>
    </div>
  );
}

function CheckEmailView({ email, onResend, loading, error, message }) {
  return (
    <div className="login-card recovery-card">
      <div className="login-icon"><Mail size={18} /></div>
      <h2>Check Your Email</h2>
      <p className="login-subtitle recovery-email-message">
        If an account exists for <strong>{email || 'your email address'}</strong>, we’ve sent a
        password reset link. Check your inbox and spam folder.
      </p>
      <button
        type="button"
        className="login-button"
        onClick={onResend}
        disabled={!email || loading}
      >
        {loading ? 'Sending...' : 'Resend Link'}
      </button>
      <RecoveryError error={error} />
      {message && <p className="recovery-resend-message" role="status">{message}</p>}
      <Link className="recovery-back-link" to="/login">
        <ArrowLeft size={12} /> Back to Login
      </Link>
    </div>
  );
}

function ResetPasswordView({ onSubmit, loading, error }) {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [validationError, setValidationError] = useState('');

  const handleSubmit = (event) => {
    event.preventDefault();
    setValidationError('');

    if (password.length < 8) {
      setValidationError('Password must be at least 8 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setValidationError('Passwords do not match.');
      return;
    }

    onSubmit(password);
  };

  return (
    <div className="login-card recovery-card">
      <div className="login-icon"><LockKeyhole size={18} /></div>
      <h2>Create New Password</h2>
      <p className="login-subtitle">Please enter your new password below.</p>
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="new-password">New Password</label>
          <div className="input-wrapper">
            <span className="input-icon"><LockKeyhole size={16} /></span>
            <input
              id="new-password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Enter new password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="new-password"
              minLength={8}
              required
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword((shown) => !shown)}
              aria-label={showPassword ? 'Hide new password' : 'Show new password'}
            >
              {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
        </div>
        <div className="form-group">
          <label htmlFor="confirm-password">Confirm New Password</label>
          <div className="input-wrapper">
            <span className="input-icon"><LockKeyhole size={16} /></span>
            <input
              id="confirm-password"
              type={showConfirmPassword ? 'text' : 'password'}
              placeholder="Re-enter new password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              autoComplete="new-password"
              minLength={8}
              required
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowConfirmPassword((shown) => !shown)}
              aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
            >
              {showConfirmPassword ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
        </div>
        <p className="recovery-password-hint">Password must be at least 8 characters.</p>
        <RecoveryError error={validationError || error} />
        <button type="submit" className="login-button" disabled={loading}>
          {loading ? 'Resetting...' : 'Reset Password'}
        </button>
      </form>
      <Link className="recovery-back-link" to="/login">
        <ArrowLeft size={12} /> Back to Login
      </Link>
    </div>
  );
}

function PasswordResetSuccessView() {
  return (
    <div className="login-card recovery-card recovery-success-card">
      <div className="recovery-success-icon"><CircleCheck size={20} /></div>
      <h2>Password Reset Successful!</h2>
      <p className="login-subtitle">
        Your password has been reset successfully. You can now log in with your new password.
      </p>
      <Link className="login-button recovery-login-button" to="/login">
        Back to Login
      </Link>
    </div>
  );
}

export {
  BrandPanel,
  CheckEmailView,
  ForgotPasswordView,
  PasswordResetSuccessView,
  ResetPasswordView,
};
