import { AlertTriangle } from 'lucide-react';
import { Spinner } from './Spinner.jsx';

export const ConfirmModal = ({
  open,
  title,
  message,
  confirmLabel = 'Delete',
  busyLabel = 'Working...',
  cancelLabel = 'Cancel',
  variant = 'danger',
  loading = false,
  onConfirm,
  onCancel
}) => {
  if (!open) {
    return null;
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) {
          onCancel();
        }
      }}
    >
      <div className="modal-card">
        <div className="modal-header">
          <div className={`modal-icon${variant === 'warning' ? ' warning' : ''}`} aria-hidden="true">
            <AlertTriangle size={20} />
          </div>
          <div>
            <h2 id="confirm-modal-title" style={{ fontSize: '1.15rem' }}>
              {title}
            </h2>
            <p className="modal-body">{message}</p>
          </div>
        </div>
        <div className="modal-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onCancel}
            disabled={loading}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`btn ${variant === 'warning' ? 'btn-primary' : 'btn-danger'}`}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading && <Spinner small />}
            {loading ? busyLabel : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
