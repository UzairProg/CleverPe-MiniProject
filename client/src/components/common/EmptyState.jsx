function EmptyState({ message = 'No records found.', className, icon }) {
  return (
    <div className={className} role="status">
      {icon && <span aria-hidden="true">{icon}</span>}
      <p>{message}</p>
    </div>
  );
}

export default EmptyState;