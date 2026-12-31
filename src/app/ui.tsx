import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { toast } from "./store";

export function Field({ label, error, help, children }: { label: string; error?: string; help?: string; children: (p: { id: string; "aria-invalid"?: true; "aria-describedby"?: string }) => ReactNode }) {
  const id = useId();
  const described = error || help ? `${id}-d` : undefined;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children({ id, "aria-invalid": error ? true : undefined, "aria-describedby": described })}
      {(error || help) && <p id={`${id}-d`} className={error ? "error" : "help"}>{error || help}</p>}
    </div>
  );
}

export function Color({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  return (
    <div className="color">
      <input type="color" value={value} aria-label={`${label} picker`} onChange={(e) => onChange(e.target.value)} />
      <label>
        <span>{label}</span>
        <input
          value={text}
          maxLength={7}
          spellCheck={false}
          onChange={(e) => {
            setText(e.target.value);
            if (/^#[0-9a-f]{6}$/i.test(e.target.value)) onChange(e.target.value.toLowerCase());
          }}
          onBlur={() => setText(value)}
        />
      </label>
    </div>
  );
}

/** Native modal dialog: focus trapping and Escape come from the browser. */
export function Dialog({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const d = ref.current!;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby={id} onClick={(e) => e.target === ref.current && onClose()}>
      {open && (
        <div className="dialog-body">
          <header>
            <h2 id={id}>{title}</h2>
            <button className="btn ghost" onClick={onClose}>Close</button>
          </header>
          {children}
        </div>
      )}
    </dialog>
  );
}

export function Toast() {
  const { message, id } = toast.use();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!id) return;
    setVisible(true);
    const t = setTimeout(() => setVisible(false), 4000);
    return () => clearTimeout(t);
  }, [id]);
  return <div className="toast" role="status" data-show={visible}>{visible ? message : ""}</div>;
}
