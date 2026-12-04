import {
  forwardRef,
  useEffect,
  useMemo,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
} from "react";

export const inputBase =
  "w-full rounded-2xl border-0 bg-white px-4 text-[15px] text-ink-900 ring-1 ring-inset ring-line placeholder:text-ink-400 transition-shadow duration-200 focus:outline-none focus:ring-2 focus:ring-brand-400 disabled:bg-cream-100 disabled:text-ink-400";

interface FieldProps {
  label?: string;
  hint?: ReactNode;
  htmlFor?: string;
  children: ReactNode;
  className?: string;
}

export const Field = ({ label, hint, htmlFor, children, className = "" }: FieldProps) => (
  <div className={`space-y-1.5 ${className}`}>
    {label && (
      <label htmlFor={htmlFor} className="block text-[13px] font-semibold text-ink-700">
        {label}
      </label>
    )}
    {children}
    {hint && <p className="text-xs text-ink-400">{hint}</p>}
  </div>
);

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  leading?: ReactNode;
  trailing?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ leading, trailing, className = "", ...rest }, ref) => (
    <div className="relative">
      {leading && (
        <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-ink-400">
          {leading}
        </span>
      )}
      <input
        ref={ref}
        className={`${inputBase} h-12 ${leading ? "pl-11" : ""} ${trailing ? "pr-12" : ""} ${className}`}
        {...rest}
      />
      {trailing && <span className="absolute inset-y-0 right-2 flex items-center">{trailing}</span>}
    </div>
  )
);
Input.displayName = "Input";

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className = "", ...rest }, ref) => (
    <textarea ref={ref} className={`${inputBase} min-h-24 resize-none py-3 ${className}`} {...rest} />
  )
);
Textarea.displayName = "Textarea";

interface FileDropProps {
  file: File | null;
  onChange: (file: File | null) => void;
  label: string;
  hint?: string;
  icon: ReactNode;
}

/** Image picker with a live preview. */
export const FileDrop = ({ file, onChange, label, hint, icon }: FileDropProps) => {
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);
  return (
    <label className="group flex cursor-pointer items-center gap-4 rounded-2xl border-2 border-dashed border-ink-200 bg-cream-50 p-4 transition-colors hover:border-brand-300 hover:bg-brand-50/50">
      <div className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-xl bg-white text-2xl text-brand-500 ring-1 ring-line">
        {preview ? (
          <img src={preview} alt="" className="h-full w-full object-cover" />
        ) : (
          icon
        )}
      </div>
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-ink-800">{file ? file.name : label}</p>
        <p className="text-xs text-ink-400">{file ? "Tap to change" : hint}</p>
      </div>
      <input
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => onChange(e.target.files?.[0] || null)}
      />
    </label>
  );
};
