import Modal from './Modal';

function ConfirmDialog({
  overlayClassName,
  className,
  titleId,
  title,
  description,
  icon,
  iconClassName,
  error,
  errorClassName,
  actionsClassName,
  cancelClassName,
  confirmClassName,
  cancelLabel = 'Cancel',
  confirmLabel = 'Confirm',
  loadingLabel,
  loading = false,
  onCancel,
  onConfirm,
}) {
  return (
    <Modal
      overlayClassName={overlayClassName}
      className={className}
      ariaLabelledBy={titleId}
      onClose={onCancel}
      closeDisabled={loading}
    >
      {icon && <div className={iconClassName}>{icon}</div>}
      <h2 id={titleId}>{title}</h2>
      {description && <p>{description}</p>}
      {error && (
        <p className={errorClassName} role="alert">
          {error}
        </p>
      )}
      <footer className={actionsClassName}>
        <button type="button" className={cancelClassName} disabled={loading} onClick={onCancel}>
          {cancelLabel}
        </button>
        <button
          type="button"
          className={confirmClassName}
          disabled={loading}
          onClick={onConfirm}
        >
          {loading ? loadingLabel : confirmLabel}
        </button>
      </footer>
    </Modal>
  );
}

export default ConfirmDialog;