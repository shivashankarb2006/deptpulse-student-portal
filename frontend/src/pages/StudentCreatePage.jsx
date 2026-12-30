import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { createStudent } from '../api/studentService.js';
import { useToast } from '../context/ToastContext.jsx';
import { StudentForm } from '../components/StudentForm.jsx';

export const StudentCreatePage = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [serverFieldErrors, setServerFieldErrors] = useState([]);

  const handleSubmit = async (payload) => {
    setSubmitting(true);
    setServerError('');
    setServerFieldErrors([]);

    try {
      const res = await createStudent(payload);
      toast.success(`Added ${res.data.name} to local browser records.`);
      navigate(`/students/${res.data._id}`);
    } catch (err) {
      setServerError(err.message || 'Could not create student record.');
      setServerFieldErrors(err.errors || []);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <Link to="/" className="nav-link" style={{ paddingLeft: 0, marginBottom: '0.35rem' }}>
            <ArrowLeft size={16} /> Back to Dashboard
          </Link>
          <h1 className="page-title">Add New Student</h1>
          <p className="page-subtitle">
            Saves a validated student record locally in this browser&apos;s storage.
          </p>
        </div>
      </div>

      <div className="card card-padded">
        <StudentForm
          onSubmit={handleSubmit}
          onCancel={() => navigate('/')}
          submitLabel="Add Student"
          submitting={submitting}
          serverError={serverError}
          serverFieldErrors={serverFieldErrors}
        />
      </div>
    </div>
  );
};
