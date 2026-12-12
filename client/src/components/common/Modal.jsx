function Modal({
  children,
  overlayClassName,
  className,
  ariaLabelledBy,
  onClose,
  closeDisabled = false,
}) {
  const handleBackdropClick = () => {
    if (!closeDisabled && onClose) onClose();
  };

  return (
    <div className={overlayClassName} onClick={handleBackdropClick}>
      <section
        className={className}
        role="dialog"
        aria-modal="true"
        aria-labelledby={ariaLabelledBy}
        onClick={(event) => event.stopPropagation()}
      >
        {children}
      </section>
    </div>
  );
}

export default Modal;