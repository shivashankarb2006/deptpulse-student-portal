import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Award,
  CheckCircle2,
  HardDrive,
  Search,
  UserPlus,
  Eye,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  RotateCcw,
  Mail
} from 'lucide-react';
import {
  computeAverageMarks,
  deleteStudent,
  getAllStudents,
  resetDemoData
} from '../api/studentService.js';
import { useToast } from '../context/ToastContext.jsx';
import { Spinner } from '../components/Spinner.jsx';
import { ScoreBadge } from '../components/ScoreBadge.jsx';
import { ConfirmModal } from '../components/ConfirmModal.jsx';

const formatDate = (iso) => {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
};

export const DashboardPage = () => {
  const toast = useToast();

  const [students, setStudents] = useState([]);
  const [total, setTotal] = useState(0);
  const [stats, setStats] = useState({ totalAll: 0, activeAll: 0, averageAll: null });
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(5);
  const [totalPages, setTotalPages] = useState(0);
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sort, setSort] = useState('marks');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [studentToDelete, setStudentToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [showResetModal, setShowResetModal] = useState(false);
  const [resetting, setResetting] = useState(false);

  // Smooth debounce for typing in search bar.
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(searchInput.trim());
      setPage(1);
    }, 200);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadStudents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getAllStudents({
        page,
        limit,
        search: searchQuery,
        status: statusFilter,
        sort
      });
      setStudents(Array.isArray(res.data) ? res.data : []);
      setTotal(res.total ?? 0);
      setTotalPages(res.totalPages ?? 0);
      if (res.page && res.page !== page) {
        setPage(res.page);
      }
      if (res.stats) {
        setStats(res.stats);
      }
    } catch (err) {
      setError(err.message || 'Could not read student records from browser storage.');
    } finally {
      setLoading(false);
    }
  }, [page, limit, searchQuery, statusFilter, sort]);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  const confirmDelete = async () => {
    if (!studentToDelete) return;
    setDeleting(true);
    try {
      await deleteStudent(studentToDelete._id);
      toast.success(`Deleted ${studentToDelete.name} (${studentToDelete.rollNumber}).`);
      setStudentToDelete(null);

      if (students.length === 1 && page > 1) {
        setPage((prev) => prev - 1);
      } else {
        await loadStudents();
      }
    } catch (err) {
      toast.error(err.message || 'Could not delete student record.');
    } finally {
      setDeleting(false);
    }
  };

  const confirmResetDemo = async () => {
    setResetting(true);
    try {
      await resetDemoData();
      setSearchInput('');
      setSearchQuery('');
      setStatusFilter('all');
      setSort('marks');
      setPage(1);
      setShowResetModal(false);
      await loadStudents();
      toast.success('Sample student records restored.');
    } catch (err) {
      toast.error(err.message || 'Could not reset demo data.');
    } finally {
      setResetting(false);
    }
  };

  const pageNumbers = useMemo(() => {
    if (totalPages <= 1) return [];
    const maxButtons = 5;
    let start = Math.max(1, page - Math.floor(maxButtons / 2));
    let end = Math.min(totalPages, start + maxButtons - 1);
    if (end - start + 1 < maxButtons) {
      start = Math.max(1, end - maxButtons + 1);
    }
    const nums = [];
    for (let i = start; i <= end; i += 1) {
      nums.push(i);
    }
    return nums;
  }, [page, totalPages]);

  const rangeStart = total === 0 ? 0 : (page - 1) * limit + 1;
  const rangeEnd = Math.min(page * limit, total);
  const hasFilters = Boolean(searchQuery) || statusFilter !== 'all';

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Student Records Dashboard</h1>
          <p className="page-subtitle">
            Add, view, edit, delete, search, filter, sort, and paginate student records locally in this browser.
          </p>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setShowResetModal(true)}
          >
            <RotateCcw size={15} />
            Reset Demo Data
          </button>
          <Link to="/contact" className="btn btn-secondary">
            <Mail size={16} />
            Contact Form
          </Link>
          <Link to="/students/new" className="btn btn-primary">
            <UserPlus size={16} />
            Add Student
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div>
            <div className="kpi-label">Total Students</div>
            <div className="kpi-value">{stats.totalAll}</div>
            <div className="kpi-note">
              {hasFilters ? `${total} matching current filters` : 'Saved in browser'}
            </div>
          </div>
          <div className="kpi-icon">
            <Users size={20} />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Active Students</div>
            <div className="kpi-value">
              {stats.activeAll}
              <span style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                /{stats.totalAll}
              </span>
            </div>
            <div className="kpi-note">Currently enrolled</div>
          </div>
          <div className="kpi-icon success">
            <CheckCircle2 size={20} />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Average Marks</div>
            <div className="kpi-value">
              {stats.averageAll === null ? '—' : `${stats.averageAll}%`}
            </div>
            <div className="kpi-note">Across all scored students</div>
          </div>
          <div className="kpi-icon warning">
            <Award size={20} />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Storage Mode</div>
            <div className="kpi-value" style={{ fontSize: '1.15rem', marginTop: '0.55rem' }}>
              Local Browser
            </div>
            <div className="kpi-note">Persists via localStorage</div>
          </div>
          <div className="kpi-icon">
            <HardDrive size={20} />
          </div>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="card">
        <div className="toolbar">
          <div className="search-box">
            <Search size={16} className="search-icon" aria-hidden="true" />
            <input
              type="search"
              className="search-input"
              placeholder="Search students by name..."
              aria-label="Search students by name"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>

          <div className="toolbar-controls">
            <select
              className="select-control"
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">All Status</option>
              <option value="active">Active Only</option>
              <option value="inactive">Inactive Only</option>
            </select>

            <select
              className="select-control"
              aria-label="Sort students"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
            >
              <option value="marks">Avg Marks: High → Low</option>
              <option value="marks_asc">Avg Marks: Low → High</option>
              <option value="name">Name: A → Z</option>
              <option value="-name">Name: Z → A</option>
              <option value="-enrolledAt">Newest Enrolled</option>
              <option value="rollNumber">Roll Number: A → Z</option>
            </select>

            <select
              className="select-control"
              aria-label="Records per page"
              value={limit}
              onChange={(e) => {
                setLimit(Number(e.target.value));
                setPage(1);
              }}
            >
              <option value={5}>5 / page</option>
              <option value={10}>10 / page</option>
              <option value={20}>20 / page</option>
              <option value={50}>50 / page</option>
            </select>
          </div>
        </div>

        {error && (
          <div style={{ padding: '1rem 1.25rem 0' }}>
            <div className="alert alert-error" role="alert">
              <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '0.1rem' }} />
              <div style={{ flex: 1 }}>{error}</div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={loadStudents}>
                Retry
              </button>
            </div>
          </div>
        )}

        {loading ? (
          <Spinner label="Loading student records..." />
        ) : students.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon" aria-hidden="true">
              <Users size={24} />
            </div>
            <h3>{hasFilters ? 'No matching students found' : 'No student records yet'}</h3>
            <p>
              {hasFilters
                ? 'Try clearing your name search or changing the active status filter.'
                : 'Add a new student record or restore the sample demo dataset.'}
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
              {hasFilters ? (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setSearchInput('');
                    setStatusFilter('all');
                  }}
                >
                  Clear Filters
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setShowResetModal(true)}
                  >
                    <RotateCcw size={15} />
                    Restore Sample Data
                  </button>
                  <Link to="/students/new" className="btn btn-primary">
                    <UserPlus size={16} />
                    Add Student
                  </Link>
                </>
              )}
            </div>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="table-wrapper desktop-table">
              <table className="student-table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Roll No.</th>
                    <th>Department</th>
                    <th>Avg Marks</th>
                    <th>Enrolled</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((student) => (
                    <tr key={student._id}>
                      <td>
                        <Link to={`/students/${student._id}`} className="student-name-link">
                          {student.name}
                        </Link>
                        <span className="student-email">{student.email}</span>
                      </td>
                      <td>
                        <span className="roll-chip">{student.rollNumber}</span>
                      </td>
                      <td>{student.department || '—'}</td>
                      <td>
                        <ScoreBadge
                          score={student.averageMarks ?? computeAverageMarks(student.marks)}
                          marksCount={student.marks?.length || 0}
                        />
                      </td>
                      <td>{formatDate(student.enrolledAt)}</td>
                      <td>
                        <span className={`status-pill ${student.isActive ? 'active' : 'inactive'}`}>
                          {student.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td>
                        <div className="action-group">
                          <Link
                            to={`/students/${student._id}`}
                            className="btn btn-secondary btn-icon"
                            title="View student details"
                            aria-label={`View ${student.name}`}
                          >
                            <Eye size={15} />
                          </Link>
                          <Link
                            to={`/students/${student._id}/edit`}
                            className="btn btn-secondary btn-icon"
                            title="Edit student"
                            aria-label={`Edit ${student.name}`}
                          >
                            <Pencil size={15} />
                          </Link>
                          <button
                            type="button"
                            className="btn btn-ghost-danger btn-icon"
                            title="Delete student"
                            aria-label={`Delete ${student.name}`}
                            onClick={() => setStudentToDelete(student)}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List */}
            <div className="mobile-cards">
              {students.map((student) => (
                <div key={student._id} className="mobile-student-card">
                  <div className="mobile-card-top">
                    <div style={{ minWidth: 0 }}>
                      <Link to={`/students/${student._id}`} className="student-name-link">
                        {student.name}
                      </Link>
                      <span className="student-email" style={{ wordBreak: 'break-all' }}>
                        {student.email}
                      </span>
                    </div>
                    <span className={`status-pill ${student.isActive ? 'active' : 'inactive'}`}>
                      {student.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <div className="mobile-card-meta">
                    <span className="roll-chip">{student.rollNumber}</span>
                    <ScoreBadge
                      score={student.averageMarks ?? computeAverageMarks(student.marks)}
                      marksCount={student.marks?.length || 0}
                    />
                    <span>{formatDate(student.enrolledAt)}</span>
                  </div>
                  <div className="action-group" style={{ justifyContent: 'flex-start', flexWrap: 'wrap' }}>
                    <Link to={`/students/${student._id}`} className="btn btn-secondary btn-sm">
                      <Eye size={14} /> View
                    </Link>
                    <Link to={`/students/${student._id}/edit`} className="btn btn-secondary btn-sm">
                      <Pencil size={14} /> Edit
                    </Link>
                    <button
                      type="button"
                      className="btn btn-ghost-danger btn-sm"
                      onClick={() => setStudentToDelete(student)}
                    >
                      <Trash2 size={14} /> Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination Footer */}
            <div className="pagination-bar">
              <span>
                Showing <strong>{rangeStart}–{rangeEnd}</strong> of <strong>{total}</strong> student
                {total === 1 ? '' : 's'}
              </span>

              <div className="pagination-controls">
                <button
                  type="button"
                  className="page-btn"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  aria-label="Previous page"
                >
                  <ChevronLeft size={16} />
                </button>
                {pageNumbers.map((num) => (
                  <button
                    key={num}
                    type="button"
                    className={`page-btn${num === page ? ' active' : ''}`}
                    onClick={() => setPage(num)}
                    aria-current={num === page ? 'page' : undefined}
                  >
                    {num}
                  </button>
                ))}
                <button
                  type="button"
                  className="page-btn"
                  disabled={page >= totalPages || totalPages === 0}
                  onClick={() => setPage((p) => p + 1)}
                  aria-label="Next page"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      <ConfirmModal
        open={Boolean(studentToDelete)}
        title="Delete student record?"
        message={
          studentToDelete
            ? `This will remove ${studentToDelete.name} (${studentToDelete.rollNumber}) from this browser's localStorage. This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete"
        busyLabel="Deleting..."
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setStudentToDelete(null)}
      />

      <ConfirmModal
        open={showResetModal}
        title="Reset demo student data?"
        message="This will replace the current student records in this browser with the default 12 sample students. Any custom additions or edits will be lost."
        confirmLabel="Reset Data"
        busyLabel="Resetting..."
        variant="warning"
        loading={resetting}
        onConfirm={confirmResetDemo}
        onCancel={() => setShowResetModal(false)}
      />
    </div>
  );
};
