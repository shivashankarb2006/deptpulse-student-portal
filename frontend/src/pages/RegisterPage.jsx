import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AlertCircle, Check, GraduationCap, Info, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { Spinner } from '../components/Spinner.jsx';

export const RegisterPage = () => {
  const { register, isAuthenticated } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const rules = {
    length: password.length >= 8,
    lower: /[a-z]/.test(password),
    upper: /[A-Z]/.test(password),
    number: /[0-9]/.test(password)
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (name.trim().length < 2) {
      setError('Full name must be at least 2 characters long.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!Object.values(rules).every(Boolean)) {
      setError('Please satisfy all password strength requirements.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const session = await register({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password
      });
      toast.success(`Demo account created! Welcome, ${session.user.name}.`);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message || 'Could not create demo account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="card auth-card">
        <div className="auth-header">
          <div className="brand-mark" style={{ margin: '0 auto 1rem', width: 46, height: 46 }}>
            <GraduationCap size={24} />
          </div>
          <h1>Create your demo account</h1>
          <p>Try registration and student management entirely in your browser</p>
        </div>

        <div className="alert alert-info" style={{ fontSize: '0.82rem', padding: '0.7rem 0.85rem' }}>
          <Info size={16} style={{ flexShrink: 0, marginTop: '0.1rem' }} />
          <span>
            Demo Mode only — accounts stay in this browser&apos;s storage. Plaintext passwords are
            never saved, and this is not secure production authentication.
          </span>
        </div>

        {error && (
          <div className="alert alert-error" role="alert">
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '0.1rem' }} />
            <div>{error}</div>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-field" style={{ marginBottom: '0.9rem' }}>
            <label htmlFor="register-name" className="form-label">
              Full name
            </label>
            <input
              id="register-name"
              type="text"
              className="form-input"
              placeholder="Your name"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="form-field" style={{ marginBottom: '0.9rem' }}>
            <label htmlFor="register-email" className="form-label">
              Email address
            </label>
            <input
              id="register-email"
              type="email"
              className="form-input"
              placeholder="you@college.edu"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-field" style={{ marginBottom: '0.9rem' }}>
            <label htmlFor="register-password" className="form-label">
              Password
            </label>
            <input
              id="register-password"
              type="password"
              className="form-input"
              placeholder="Create a strong password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <div className="pw-rules" aria-live="polite">
              <span className={`pw-rule${rules.length ? ' met' : ''}`}>
                {rules.length && <Check size={12} style={{ marginRight: 3 }} />}8+ characters
              </span>
              <span className={`pw-rule${rules.upper ? ' met' : ''}`}>
                {rules.upper && <Check size={12} style={{ marginRight: 3 }} />}Uppercase letter
              </span>
              <span className={`pw-rule${rules.lower ? ' met' : ''}`}>
                {rules.lower && <Check size={12} style={{ marginRight: 3 }} />}Lowercase letter
              </span>
              <span className={`pw-rule${rules.number ? ' met' : ''}`}>
                {rules.number && <Check size={12} style={{ marginRight: 3 }} />}Number (0–9)
              </span>
            </div>
          </div>

          <div className="form-field" style={{ marginBottom: '1.35rem' }}>
            <label htmlFor="register-confirm" className="form-label">
              Confirm password
            </label>
            <input
              id="register-confirm"
              type="password"
              className="form-input"
              placeholder="Re-enter your password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%' }}
            disabled={submitting}
          >
            {submitting ? <Spinner small /> : <UserPlus size={17} />}
            {submitting ? 'Creating demo account...' : 'Create Demo Account'}
          </button>
        </form>

        <p className="auth-footer">
          Already have a demo account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
};
