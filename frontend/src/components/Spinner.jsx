export const Spinner = ({ label = 'Loading...', small = false }) => {
  if (small) {
    return <span className="spinner spinner-sm" aria-hidden="true" />;
  }
  return (
    <div className="spinner-center" role="status" aria-live="polite">
      <div className="spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
};
