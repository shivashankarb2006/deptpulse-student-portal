import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft } from 'lucide-react';
import { getStudentById, updateStudent } from '../api/studentService.js';
import { useToast } from '../context/ToastContext.jsx';
import { StudentForm } from '../components/StudentForm.jsx';
import { Spinner } from '../components/Spinner.jsx';

export const StudentEditPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [serverFieldErrors, setServerFieldErrors] = useState([]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError('');
    getStudentById(id)
      .then((res) => {
        if (active) {
          setStudent(res.data);
        }
      })
      .catch((err) => {
        if (active) {
          setLoadError(err.message || 'Student record could not be loaded.');
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleSubmit = async (payload) => {
    setSubmitting(true);
    setServerError('');
    setServerFieldErrors([]);

    try {
      const res = await updateStudent(id, payload);
      toast.success(`Updated ${res.data.name}.`);
      navigate(`/students/${id}`);
    } catch (err) {
      setServerError(err.message || 'Could not update student record.');
      setServerFieldErrors(err.errors || []);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <Link
            to={`/students/${id}`}
            className="nav-link"
            style={{ paddingLeft: 0, marginBottom: '0.35rem' }}
          >
            <ArrowLeft size={16} /> Back to Student Details
          </Link>
          <h1 className="page-title">Edit Student Record</h1>
          <p className="page-subtitle">
            Update details and subject scores stored locally in this browser.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="card card-padded">
          <Spinner label="Loading student record..." />
        </div>
      ) : loadError ? (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={18} />
          <div>{loadError}</div>
        </div>
      ) : (
        <div className="card card-padded">
          <StudentForm
            initialValues={student}
            onSubmit={handleSubmit}
            onCancel={() => navigate(`/students/${id}`)}
            submitLabel="Save Changes"
            submitting={submitting}
            serverError={serverError}
            serverFieldErrors={serverFieldErrors}
          />
        </div>
      )}
    </div>
  );
};
