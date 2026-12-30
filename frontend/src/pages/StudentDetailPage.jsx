import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Pencil,
  Trash2,
  Zap,
  Award,
  MessageSquare
} from 'lucide-react';
import {
  computeAverageMarks,
  deleteStudent,
  getStudentById,
  patchStudent
} from '../api/studentService.js';
import { useToast } from '../context/ToastContext.jsx';
import { Spinner } from '../components/Spinner.jsx';
import { ScoreBadge } from '../components/ScoreBadge.jsx';
import { ConfirmModal } from '../components/ConfirmModal.jsx';

export const StudentDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [patchName, setPatchName] = useState('');
  const [patchDepartment, setPatchDepartment] = useState('');
  const [patchActive, setPatchActive] = useState(true);
  const [patching, setPatching] = useState(false);

  const [showDelete, setShowDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const fetchStudent = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getStudentById(id);
      setStudent(res.data);
      setPatchName(res.data.name || '');
      setPatchDepartment(res.data.department || '');
      setPatchActive(Boolean(res.data.isActive));
    } catch (err) {
      setError(err.message || 'Could not load student details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchStudent();
  }, [fetchStudent]);

  const handleQuickUpdate = async (e) => {
    e.preventDefault();
    if (!student) return;

    const diff = {};
    if (patchName.trim() !== student.name) {
      diff.name = patchName.trim();
    }
    if (patchDepartment.trim() !== (student.department || '')) {
      diff.department = patchDepartment.trim();
    }
    if (patchActive !== Boolean(student.isActive)) {
      diff.isActive = patchActive;
    }

    if (Object.keys(diff).length === 0) {
      toast.info('Change at least one field before saving.');
      return;
    }

    setPatching(true);
    try {
      const res = await patchStudent(student._id, diff);
      setStudent(res.data);
      toast.success(`Updated (${Object.keys(diff).join(', ')}) locally.`);
    } catch (err) {
      toast.error(err.message || 'Quick update failed.');
    } finally {
      setPatching(false);
    }
  };

  const handleDelete = async () => {
    if (!student) return;
    setDeleting(true);
    try {
      await deleteStudent(student._id);
      toast.success(`Deleted ${student.name}.`);
      navigate('/', { replace: true });
    } catch (err) {
      toast.error(err.message || 'Delete failed.');
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="card card-padded">
        <Spinner label="Loading student profile..." />
      </div>
    );
  }

  if (error || !student) {
    return (
      <div>
        <Link to="/" className="nav-link" style={{ paddingLeft: 0, marginBottom: '1rem' }}>
          <ArrowLeft size={16} /> Back to Dashboard
        </Link>
        <div className="alert alert-error" role="alert">
          <AlertCircle size={18} />
          <div>{error || 'Student not found.'}</div>
        </div>
      </div>
    );
  }

  const avgMarks = student.averageMarks ?? computeAverageMarks(student.marks);

  return (
    <div>
      <div className="page-header">
        <div>
          <Link to="/" className="nav-link" style={{ paddingLeft: 0, marginBottom: '0.35rem' }}>
            <ArrowLeft size={16} /> Back to Dashboard
          </Link>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <h1 className="page-title">{student.name}</h1>
            <span className={`status-pill ${student.isActive ? 'active' : 'inactive'}`}>
              {student.isActive ? 'Active' : 'Inactive'}
            </span>
          </div>
          <p className="page-subtitle">
            Roll Number: <span className="roll-chip">{student.rollNumber}</span> · {student.email}
          </p>
        </div>

        <div className="header-actions">
          <Link to={`/students/${student._id}/edit`} className="btn btn-secondary">
            <Pencil size={16} /> Edit Record
          </Link>
          <button
            type="button"
            className="btn btn-ghost-danger"
            onClick={() => setShowDelete(true)}
          >
            <Trash2 size={16} /> Delete
          </button>
        </div>
      </div>

      <div className="detail-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Metadata Card */}
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Student Profile</h2>
              <ScoreBadge score={avgMarks} marksCount={student.marks?.length || 0} />
            </div>
            <div className="card-padded">
              <dl className="meta-list">
                <div className="meta-item">
                  <dt>Full Name</dt>
                  <dd>{student.name}</dd>
                </div>
                <div className="meta-item">
                  <dt>Roll Number</dt>
                  <dd>{student.rollNumber}</dd>
                </div>
                <div className="meta-item">
                  <dt>Email</dt>
                  <dd>{student.email}</dd>
                </div>
                <div className="meta-item">
                  <dt>Department</dt>
                  <dd>{student.department || 'Not specified'}</dd>
                </div>
                <div className="meta-item">
                  <dt>Enrolled Date</dt>
                  <dd>
                    {student.enrolledAt
                      ? new Date(student.enrolledAt).toLocaleDateString(undefined, {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })
                      : '—'}
                  </dd>
                </div>
                <div className="meta-item">
                  <dt>Local Record ID</dt>
                  <dd style={{ fontFamily: 'ui-monospace, monospace', fontSize: '0.8rem' }}>
                    {student._id}
                  </dd>
                </div>
              </dl>

              {student.message && (
                <div
                  style={{
                    marginTop: '1.25rem',
                    paddingTop: '1.1rem',
                    borderTop: '1px solid var(--border)'
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.45rem',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      color: 'var(--text-muted)',
                      marginBottom: '0.45rem'
                    }}
                  >
                    <MessageSquare size={14} /> Notes
                  </div>
                  <p style={{ margin: 0, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                    {student.message}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Marks Card */}
          <div className="card">
            <div className="card-header">
              <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Award size={18} color="var(--primary)" /> Subject Marks
              </h2>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                {student.marks?.length || 0} subject{student.marks?.length === 1 ? '' : 's'}
              </span>
            </div>
            <div className="card-padded">
              {Array.isArray(student.marks) && student.marks.length > 0 ? (
                <div className="subject-bar-list">
                  {student.marks.map((entry, idx) => (
                    <div key={`${entry.subject}-${idx}`}>
                      <div className="subject-bar-head">
                        <span>{entry.subject}</span>
                        <span>{entry.score} / 100</span>
                      </div>
                      <div className="progress-track">
                        <div
                          className="progress-fill"
                          style={{ width: `${Math.min(100, Math.max(0, entry.score))}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ margin: 0, color: 'var(--text-muted)' }}>
                  No subject scores recorded yet. Click <strong>Edit Record</strong> to add marks.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Quick Update Panel */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <Zap size={17} color="var(--primary)" /> Quick Update
            </h2>
            <span className="roll-chip">Local</span>
          </div>
          <form className="card-padded" onSubmit={handleQuickUpdate}>
            <p className="form-hint" style={{ marginTop: 0, marginBottom: '1rem' }}>
              Updates only the modified fields in browser storage while preserving marks, roll
              number, and email.
            </p>

            <div className="form-field" style={{ marginBottom: '0.9rem' }}>
              <label htmlFor="patch-name" className="form-label">
                Name
              </label>
              <input
                id="patch-name"
                type="text"
                className="form-input"
                value={patchName}
                onChange={(e) => setPatchName(e.target.value)}
              />
            </div>

            <div className="form-field" style={{ marginBottom: '0.9rem' }}>
              <label htmlFor="patch-dept" className="form-label">
                Department
              </label>
              <input
                id="patch-dept"
                type="text"
                className="form-input"
                value={patchDepartment}
                onChange={(e) => setPatchDepartment(e.target.value)}
              />
            </div>

            <label className="checkbox-row" style={{ marginBottom: '1.25rem' }}>
              <input
                type="checkbox"
                checked={patchActive}
                onChange={(e) => setPatchActive(e.target.checked)}
              />
              Active enrollment status
            </label>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%' }}
              disabled={patching}
            >
              {patching && <Spinner small />}
              {patching ? 'Saving...' : 'Apply Quick Update'}
            </button>
          </form>
        </div>
      </div>

      <ConfirmModal
        open={showDelete}
        title="Delete student record?"
        message={`This will permanently remove ${student.name} (${student.rollNumber}) from this browser's localStorage.`}
        confirmLabel="Delete"
        busyLabel="Deleting..."
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setShowDelete(false)}
      />
    </div>
  );
};
