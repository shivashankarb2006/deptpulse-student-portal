import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';

export const NotFoundPage = () => (
  <div className="card empty-state" style={{ marginTop: '2rem' }}>
    <div className="empty-icon" aria-hidden="true">
      <Compass size={26} />
    </div>
    <h3>Page not found</h3>
    <p>The page you are looking for doesn&apos;t exist or has been moved.</p>
    <Link to="/" className="btn btn-primary">
      <ArrowLeft size={16} /> Back to Dashboard
    </Link>
  </div>
);
