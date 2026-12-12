import { useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { requestPasswordReset, resetPassword } from '../services/authService';
import {
  BrandPanel,
  CheckEmailView,
  ForgotPasswordView,
  PasswordResetSuccessView,
  ResetPasswordView,
} from './PasswordRecoveryViews';
import './Login.css';
import './PasswordRecovery.css';

const EMAIL_STORAGE_KEY = 'password-recovery-email';

function getErrorMessage(error, fallback) {
  return error.response?.data?.error?.message || error.response?.data?.message || fallback;
}

function PasswordRecovery({ step }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [email, setEmail] = useState(
    () => location.state?.email || sessionStorage.getItem(EMAIL_STORAGE_KEY) || ''
  );
  const [loading, setLoading] = useState('');
  const [error, setError] = useState('');
  const [resendMessage, setResendMessage] = useState('');

  const handleForgotSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading('forgot');

    try {
      await requestPasswordReset(email);
      sessionStorage.setItem(EMAIL_STORAGE_KEY, email);
      navigate('/check-email', { state: { email } });
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not send the reset link. Please try again.'));
    } finally {
      setLoading('');
    }
  };

  const handleResend = async () => {
    setError('');
    setResendMessage('');
    setLoading('resend');

    try {
      await requestPasswordReset(email);
      setResendMessage('If an account exists for this email, a new link will be sent.');
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not resend the link. Please try again.'));
    } finally {
      setLoading('');
    }
  };

  const handleResetSubmit = async (password) => {
    setError('');

    if (!token) {
      setError('This reset link is invalid or expired. Request a new one.');
      return;
    }

    setLoading('reset');
    try {
      await resetPassword(token, password);
      sessionStorage.removeItem(EMAIL_STORAGE_KEY);
      navigate('/password-reset-success', { replace: true });
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not reset the password. Please try again.'));
    } finally {
      setLoading('');
    }
  };

  return (
    <div className="login-page password-recovery-page">
      <BrandPanel />
      <section className="login-form-section">
        {step === 'forgot' && (
          <ForgotPasswordView
            email={email}
            onEmailChange={setEmail}
            onSubmit={handleForgotSubmit}
            loading={loading === 'forgot'}
            error={error}
          />
        )}
        {step === 'email-sent' && (
          <CheckEmailView
            email={email}
            onResend={handleResend}
            loading={loading === 'resend'}
            error={error}
            message={resendMessage}
          />
        )}
        {step === 'reset' && (
          <ResetPasswordView
            onSubmit={handleResetSubmit}
            loading={loading === 'reset'}
            error={error}
          />
        )}
        {step === 'success' && <PasswordResetSuccessView />}
      </section>
    </div>
  );
}

export default PasswordRecovery;
