/**
 * @file ConfirmModal.jsx
 * @description Presentational confirmation dialog rendered by ConfirmProvider.
 *
 * - Overlay click and Cancel call onCancel (Promise resolves false).
 * - Confirm button uses variant for styling: primary (default), warning, danger.
 * - loading disables both buttons and shows "Please wait..." on confirm.
 * - Not used directly by pages; use useConfirm().confirm() instead.
 */

/** Styled confirmation dialog (replaces window.confirm). */
export default function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'primary',
  loading = false,
  onConfirm,
  onCancel,
}) {
  if (!open) return null;

  // Map semantic variant to button CSS classes
  const confirmClass =
    variant === 'danger' ? 'btn btn-danger' : variant === 'warning' ? 'btn btn-warning' : 'btn btn-primary';

  return (
    <div className="modal-overlay" role="presentation" onClick={onCancel}>
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 id="confirm-modal-title" className="modal-title">
          {title}
        </h3>
        {message && <p className="modal-message">{message}</p>}
        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={loading}>
            {cancelLabel}
          </button>
          <button type="button" className={confirmClass} onClick={onConfirm} disabled={loading}>
            {loading ? 'Please wait...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
