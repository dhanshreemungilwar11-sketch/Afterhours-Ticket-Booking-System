import Modal from './Modal';
import Button from './Button';

/**
 * Asks the user to confirm a destructive or important action.
 * While `loading` is true it can't be closed, so a request in flight
 * isn't abandoned halfway.
 */
export default function ConfirmationDialog({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel = 'Keep it',
  tone = 'danger',
  loading = false,
  onConfirm,
  onCancel,
}) {
  return (
    <Modal open={open} onClose={onCancel} title={title} closeDisabled={loading}>
      <div className="text-smoke">{message}</div>
      <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onCancel} disabled={loading}>
          {cancelLabel}
        </Button>
        <Button variant={tone === 'danger' ? 'danger' : 'primary'} onClick={onConfirm} loading={loading}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
