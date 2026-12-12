import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { CircleCheck, X } from 'lucide-react';
import Modal from '../components/common/Modal';
import './SuccessModal.css';

const SuccessModalContext = createContext(null);

export function SuccessModalProvider({ children }) {
  const [success, setSuccess] = useState(null);
  const showSuccess = useCallback((details) => setSuccess(details), []);
  const close = useCallback(() => setSuccess(null), []);

  useEffect(() => {
    if (!success) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') close();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [success, close]);

  return (
    <SuccessModalContext.Provider value={showSuccess}>
      {children}
      {success && (
        <Modal
          overlayClassName="success-modal-overlay"
          className="success-modal"
          ariaLabelledBy="success-modal-title"
          onClose={close}
        >
          <button
            type="button"
            className="success-modal-close"
            aria-label="Close confirmation"
            onClick={close}
          >
            <X size={16} />
          </button>
          <div className="success-modal-icon">
            <CircleCheck size={23} />
          </div>
          <h2 id="success-modal-title">{success.title}</h2>
          <p>{success.message}</p>
          <button type="button" className="success-modal-action" onClick={close}>
            {success.buttonLabel}
          </button>
        </Modal>
      )}
    </SuccessModalContext.Provider>
  );
}

export function useSuccessModal() {
  const showSuccess = useContext(SuccessModalContext);
  if (!showSuccess) throw new Error('useSuccessModal must be used within SuccessModalProvider.');
  return showSuccess;
}
