import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, GraduationCap, LogIn, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { Spinner } from '../components/Spinner.jsx';
import { DEMO_ACCOUNT } from '../data/demoData.js';

export const LoginPage = () => {
  const { login, loginDemo, isAuthenticated } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectPath = location.state?.from || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (isAuthenticated) {
    return <Navigate to={redirectPath} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      const session = await login({ email: email.trim().toLowerCase(), password });
      toast.success(`Signed in (Demo Mode) as ${session.user.name}.`);
      navigate(redirectPath, { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to start demo session.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickDemo = () => {
    const session = loginDemo();
    toast.success(`Signed in (Demo Mode) as ${session.user.name}.`);
    navigate(redirectPath, { replace: true });
  };

  return (
    <div className="auth-wrapper">
      <div className="card auth-card">
        <div className="auth-header">
          <div className="brand-mark" style={{ margin: '0 auto 1rem', width: 46, height: 46 }}>
            <GraduationCap size={24} />
          </div>
          <h1>Sign in to DeptPulse</h1>
          <p>Simulated demo session stored locally in your browser</p>
        </div>

        <div className="demo-account-box">
          <div className="demo-account-title">
            <Sparkles size={15} /> Quick Demo Access
          </div>
          <p className="demo-account-copy">
            Use <code>{DEMO_ACCOUNT.email}</code> with any password, or click below to jump straight
            into the dashboard. This is a frontend-only demo session, not secure authentication.
          </p>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            style={{ width: '100%' }}
            onClick={handleQuickDemo}
          >
            <Sparkles size={15} />
            Continue with Demo Account
          </button>
        </div>

        {error && (
          <div className="alert alert-error" role="alert">
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '0.1rem' }} />
            <div>{error}</div>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-field" style={{ marginBottom: '1rem' }}>
            <label htmlFor="login-email" className="form-label">
              Email address
            </label>
            <input
              id="login-email"
              type="email"
              className="form-input"
              placeholder={DEMO_ACCOUNT.email}
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-field" style={{ marginBottom: '1.35rem' }}>
            <label htmlFor="login-password" className="form-label">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              className="form-input"
              placeholder="Enter your password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%' }}
            disabled={submitting}
          >
            {submitting ? <Spinner small /> : <LogIn size={17} />}
            {submitting ? 'Starting demo session...' : 'Sign In (Demo)'}
          </button>
        </form>

        <p className="auth-footer">
          Don&apos;t have a demo account? <Link to="/register">Create one</Link>
        </p>
        <p className="auth-footer" style={{ marginTop: '0.5rem' }}>
          Want to try the intake form? <Link to="/contact">Open Contact Form</Link>
        </p>
      </div>
    </div>
  );
};
