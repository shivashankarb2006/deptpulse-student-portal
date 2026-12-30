import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Mail,
  MapPin,
  HardDrive,
  Send,
  Trash2,
  Info
} from 'lucide-react';
import {
  deleteContactMessage,
  getContactMessages,
  saveContactMessage
} from '../services/contactService.js';
import { useToast } from '../context/ToastContext.jsx';
import { Spinner } from '../components/Spinner.jsx';

export const ContactPage = () => {
  const toast = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [savedNotice, setSavedNotice] = useState(null);
  const [savedMessages, setSavedMessages] = useState(() => getContactMessages());

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    setSavedNotice(null);

    if (name.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (subject.trim().length < 2) {
      setError('Please enter a subject (at least 2 characters).');
      return;
    }
    if (message.trim().length < 5) {
      setError('Please enter a message (at least 5 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const record = saveContactMessage({ name, email, subject, message });
      setSavedMessages((prev) => [record, ...prev]);
      setSavedNotice(record);
      toast.success('Message saved locally in this browser (Demo Mode).');
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setError(err.message || 'Could not save message locally.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteMessage = (id) => {
    const next = deleteContactMessage(id);
    setSavedMessages(next);
    toast.info('Removed saved demo message.');
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Contact Form</h1>
          <p className="page-subtitle">
            Frontend demonstration form saving submissions locally in this browser.
          </p>
        </div>
      </div>

      <div className="contact-layout">
        <div className="contact-hero">
          <h2>DeptPulse Support &amp; Inquiries</h2>
          <p>
            Use this form to try the validation and submission workflow. All messages are stored
            only in your browser&apos;s <code>localStorage</code> and persist across page refreshes.
          </p>

          <ul className="contact-info-list">
            <li>
              <Mail size={18} />
              <span>student-records@deptpulse.edu</span>
            </li>
            <li>
              <MapPin size={18} />
              <span>Department of Information Science, Block B</span>
            </li>
            <li>
              <HardDrive size={18} />
              <span>Local browser demo storage (no external email sent)</span>
            </li>
          </ul>
        </div>

        <div className="card card-padded">
          <div className="alert alert-info" role="status">
            <Info size={18} style={{ flexShrink: 0, marginTop: '0.1rem' }} />
            <div>
              <strong>Demo notice:</strong> Messages submitted here are saved locally in this
              browser for demonstration and are <strong>not</strong> sent to an email inbox.
            </div>
          </div>

          {error && (
            <div className="alert alert-error" role="alert">
              <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '0.1rem' }} />
              <div>{error}</div>
            </div>
          )}

          {savedNotice && (
            <div className="alert alert-success" role="status">
              <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: '0.1rem' }} />
              <div>
                <strong>Saved locally in this browser!</strong> Your message &ldquo;
                {savedNotice.subject}&rdquo; was recorded below for demonstration (no email was
                sent).
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-grid">
              <div className="form-field">
                <label htmlFor="contact-name" className="form-label">
                  Name<span className="form-required">*</span>
                </label>
                <input
                  id="contact-name"
                  type="text"
                  className="form-input"
                  placeholder="Your full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="form-field">
                <label htmlFor="contact-email" className="form-label">
                  Email<span className="form-required">*</span>
                </label>
                <input
                  id="contact-email"
                  type="email"
                  className="form-input"
                  placeholder="you@college.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="form-field full-width">
                <label htmlFor="contact-subject" className="form-label">
                  Subject<span className="form-required">*</span>
                </label>
                <input
                  id="contact-subject"
                  type="text"
                  className="form-input"
                  placeholder="e.g., Marks sheet update request"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  required
                />
              </div>

              <div className="form-field full-width">
                <label htmlFor="contact-message" className="form-label">
                  Message<span className="form-required">*</span>
                </label>
                <textarea
                  id="contact-message"
                  className="form-textarea"
                  placeholder="Write your message..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-footer">
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? <Spinner small /> : <Send size={16} />}
                {submitting ? 'Saving...' : 'Save Message Locally'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Saved Local Messages */}
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <div className="card-header">
          <h2 className="card-title">Saved Demo Messages ({savedMessages.length})</h2>
          <span className="roll-chip">localStorage</span>
        </div>
        <div className="card-padded">
          {savedMessages.length === 0 ? (
            <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.92rem' }}>
              No local messages saved yet. Submit the form above to see demo persistence across
              browser refreshes.
            </p>
          ) : (
            <div className="saved-messages-list">
              {savedMessages.map((entry) => (
                <article key={entry.id} className="saved-message-item">
                  <div className="saved-message-head">
                    <div style={{ minWidth: 0 }}>
                      <h3 className="saved-message-subject">{entry.subject}</h3>
                      <p className="saved-message-meta">
                        {entry.name} · {entry.email} ·{' '}
                        {new Date(entry.submittedAt).toLocaleString()}
                      </p>
                    </div>
                    <button
                      type="button"
                      className="btn btn-ghost-danger btn-icon"
                      aria-label={`Delete message ${entry.subject}`}
                      title="Delete saved message"
                      onClick={() => handleDeleteMessage(entry.id)}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                  <p className="saved-message-body">{entry.message}</p>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
