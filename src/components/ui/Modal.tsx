import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  maxWidthClass?: string;
}

export function Modal({
  open,
  onClose,
  title,
  children,
  maxWidthClass = 'max-w-2xl',
}: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      aria-labelledby="modal-title"
      className={`modal-surface m-auto w-[calc(100%-2rem)] ${maxWidthClass} rounded-3xl border border-outline-variant bg-surface-low p-0 text-on-surface backdrop:bg-primary/50 backdrop:backdrop-blur-xs`}
    >
      <div className="flex items-center justify-between gap-4 border-b border-outline-variant px-6 py-4">
        <h2 id="modal-title" className="text-lg font-bold text-primary">
          {title}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-surface-high text-primary hover:bg-primary-container transition-colors"
        >
          <X size={20} />
        </button>
      </div>
      <div className="max-h-[78dvh] overflow-y-auto p-6">{children}</div>
    </dialog>
  );
}
