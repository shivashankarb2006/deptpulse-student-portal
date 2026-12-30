import { useState } from 'react';
import { Plus, Trash2, AlertCircle } from 'lucide-react';
import { Spinner } from './Spinner.jsx';

const toDateInput = (isoString) => {
  if (!isoString) {
    return new Date().toISOString().slice(0, 10);
  }
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return new Date().toISOString().slice(0, 10);
  }
  return date.toISOString().slice(0, 10);
};

export const StudentForm = ({
  initialValues,
  onSubmit,
  onCancel,
  submitLabel = 'Save Student',
  submitting = false,
  serverError = '',
  serverFieldErrors = []
}) => {
  const [name, setName] = useState(initialValues?.name || '');
  const [rollNumber, setRollNumber] = useState(initialValues?.rollNumber || '');
  const [email, setEmail] = useState(initialValues?.email || '');
  const [department, setDepartment] = useState(initialValues?.department || '');
  const [enrolledAt, setEnrolledAt] = useState(toDateInput(initialValues?.enrolledAt));
  const [isActive, setIsActive] = useState(
    initialValues?.isActive !== undefined ? Boolean(initialValues.isActive) : true
  );
  const [message, setMessage] = useState(initialValues?.message || '');
  const [marks, setMarks] = useState(
    Array.isArray(initialValues?.marks)
      ? initialValues.marks.map((m) => ({
          subject: m.subject || '',
          score: m.score !== undefined ? String(m.score) : ''
        }))
      : [{ subject: '', score: '' }]
  );
  const [clientErrors, setClientErrors] = useState({});

  const addMarkRow = () => {
    setMarks((prev) => [...prev, { subject: '', score: '' }]);
  };

  const removeMarkRow = (index) => {
    setMarks((prev) => prev.filter((_, idx) => idx !== index));
  };

  const updateMarkRow = (index, key, value) => {
    setMarks((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [key]: value } : row))
    );
  };

  const getFieldError = (field) => {
    if (clientErrors[field]) {
      return clientErrors[field];
    }
    const found = serverFieldErrors.find((err) => err.field === field);
    return found?.message || '';
  };

  const validateAndSubmit = async (e) => {
    e.preventDefault();
    const errs = {};

    if (!name.trim() || name.trim().length < 2) {
      errs.name = 'Name must be at least 2 characters long.';
    }
    if (!rollNumber.trim() || rollNumber.trim().length < 2) {
      errs.rollNumber = 'Roll number must be at least 2 characters long.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errs.email = 'Please enter a valid email address.';
    }

    const cleanedMarks = [];
    marks.forEach((row, idx) => {
      const hasSubject = row.subject.trim().length > 0;
      const hasScore = row.score !== '';
      if (!hasSubject && !hasScore) {
        return;
      }
      if (!hasSubject) {
        errs[`marks.${idx}.subject`] = 'Subject is required.';
        return;
      }
      const numScore = Number(row.score);
      if (!hasScore || Number.isNaN(numScore) || numScore < 0 || numScore > 100) {
        errs[`marks.${idx}.score`] = 'Score must be 0–100.';
        return;
      }
      cleanedMarks.push({
        subject: row.subject.trim(),
        score: numScore
      });
    });

    setClientErrors(errs);
    if (Object.keys(errs).length > 0) {
      return;
    }

    await onSubmit({
      name: name.trim(),
      rollNumber: rollNumber.trim().toUpperCase(),
      email: email.trim().toLowerCase(),
      department: department.trim(),
      enrolledAt: enrolledAt ? new Date(`${enrolledAt}T00:00:00.000Z`).toISOString() : undefined,
      isActive,
      message: message.trim(),
      marks: cleanedMarks
    });
  };

  return (
    <form onSubmit={validateAndSubmit} noValidate>
      {serverError && (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '0.1rem' }} />
          <div>{serverError}</div>
        </div>
      )}

      <div className="form-grid">
        <div className="form-field">
          <label htmlFor="student-name" className="form-label">
            Full Name<span className="form-required">*</span>
          </label>
          <input
            id="student-name"
            type="text"
            className={`form-input${getFieldError('name') ? ' error' : ''}`}
            placeholder="e.g., Aarav Sharma"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          {getFieldError('name') && <span className="form-error">{getFieldError('name')}</span>}
        </div>

        <div className="form-field">
          <label htmlFor="student-roll" className="form-label">
            Roll Number<span className="form-required">*</span>
          </label>
          <input
            id="student-roll"
            type="text"
            className={`form-input${getFieldError('rollNumber') ? ' error' : ''}`}
            placeholder="e.g., CS2026001"
            value={rollNumber}
            onChange={(e) => setRollNumber(e.target.value)}
            required
          />
          {getFieldError('rollNumber') && (
            <span className="form-error">{getFieldError('rollNumber')}</span>
          )}
        </div>

        <div className="form-field">
          <label htmlFor="student-email" className="form-label">
            Email Address<span className="form-required">*</span>
          </label>
          <input
            id="student-email"
            type="email"
            className={`form-input${getFieldError('email') ? ' error' : ''}`}
            placeholder="student@college.edu"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          {getFieldError('email') && <span className="form-error">{getFieldError('email')}</span>}
        </div>

        <div className="form-field">
          <label htmlFor="student-department" className="form-label">
            Department
          </label>
          <input
            id="student-department"
            type="text"
            className="form-input"
            placeholder="e.g., Computer Science"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
          />
        </div>

        <div className="form-field">
          <label htmlFor="student-enrolled" className="form-label">
            Enrollment Date
          </label>
          <input
            id="student-enrolled"
            type="date"
            className="form-input"
            value={enrolledAt}
            onChange={(e) => setEnrolledAt(e.target.value)}
          />
        </div>

        <div className="form-field" style={{ justifyContent: 'center' }}>
          <label className="checkbox-row" style={{ marginTop: '1.35rem' }}>
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
            />
            Active enrollment status
          </label>
        </div>

        <div className="form-field full-width">
          <div className="marks-section">
            <div className="marks-header">
              <div>
                <span className="form-label">Subject Marks (0–100)</span>
                <p className="form-hint" style={{ margin: '0.15rem 0 0' }}>
                  Empty rows are ignored. Scores are averaged automatically for sorting.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={addMarkRow}
                disabled={marks.length >= 50}
              >
                <Plus size={14} />
                Add Subject
              </button>
            </div>

            {marks.length === 0 && (
              <p className="form-hint">No subjects added yet. Click &quot;Add Subject&quot; to add scores.</p>
            )}

            {marks.map((row, index) => (
              <div key={index} className="mark-row">
                <div>
                  <input
                    type="text"
                    className={`form-input${clientErrors[`marks.${index}.subject`] ? ' error' : ''}`}
                    placeholder="Subject name (e.g., Database Systems)"
                    value={row.subject}
                    aria-label={`Subject name row ${index + 1}`}
                    onChange={(e) => updateMarkRow(index, 'subject', e.target.value)}
                  />
                  {clientErrors[`marks.${index}.subject`] && (
                    <span className="form-error">{clientErrors[`marks.${index}.subject`]}</span>
                  )}
                </div>
                <div>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.5"
                    className={`form-input${clientErrors[`marks.${index}.score`] ? ' error' : ''}`}
                    placeholder="Score"
                    value={row.score}
                    aria-label={`Score row ${index + 1}`}
                    onChange={(e) => updateMarkRow(index, 'score', e.target.value)}
                  />
                  {clientErrors[`marks.${index}.score`] && (
                    <span className="form-error">{clientErrors[`marks.${index}.score`]}</span>
                  )}
                </div>
                <button
                  type="button"
                  className="btn btn-ghost-danger btn-icon"
                  onClick={() => removeMarkRow(index)}
                  aria-label={`Remove subject row ${index + 1}`}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="form-field full-width">
          <label htmlFor="student-message" className="form-label">
            Notes / Message
          </label>
          <textarea
            id="student-message"
            className="form-textarea"
            placeholder="Optional notes about this student record..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
        </div>
      </div>

      <div className="form-footer">
        <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={submitting}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting && <Spinner small />}
          {submitting ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  );
};
