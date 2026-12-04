import { AnimatePresence, motion } from "motion/react";
import { useEffect, type ReactNode } from "react";
import Button from "./Button";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "primary";
  icon?: ReactNode;
  loading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

/** Bottom sheet on mobile, centered dialog from `sm` up. */
const ConfirmDialog = ({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "danger",
  icon,
  loading,
  onConfirm,
  onClose,
}: ConfirmDialogProps) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-100 flex items-end justify-center sm:items-center sm:p-6">
          <motion.div
            className="absolute inset-0 bg-ink-950/45 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            initial={{ y: "100%", opacity: 0.6 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: "100%", opacity: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 36 }}
            className="relative w-full max-w-md rounded-t-[2rem] bg-white p-6 pb-safe shadow-lift sm:rounded-4xl sm:pb-6"
          >
            <div className="mx-auto mb-5 h-1.5 w-10 rounded-full bg-ink-200 sm:hidden" />
            {icon && (
              <div
                className={`mb-4 grid h-12 w-12 place-items-center rounded-2xl text-xl ${
                  tone === "danger" ? "bg-red-50 text-red-600" : "bg-brand-50 text-brand-600"
                }`}
              >
                {icon}
              </div>
            )}
            <h2 id="confirm-title" className="font-display text-xl font-semibold text-ink-900">
              {title}
            </h2>
            {description && <p className="mt-2 text-sm leading-relaxed text-ink-500">{description}</p>}
            <div className="mt-6 grid grid-cols-2 gap-3 pb-2 sm:pb-0">
              <Button variant="secondary" onClick={onClose} disabled={loading}>
                {cancelLabel}
              </Button>
              <Button
                variant={tone === "danger" ? "dark" : "primary"}
                onClick={onConfirm}
                loading={loading}
                className={tone === "danger" ? "bg-red-600! hover:bg-red-700! shadow-none!" : ""}
              >
                {confirmLabel}
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default ConfirmDialog;
