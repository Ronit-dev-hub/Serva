import React, { useEffect, useRef, useState } from "react";
import {
  X,
  ArrowUpRight,
  ArrowDownLeft,
  ArrowLeftRight,
  Plus,
  Search,
  ChevronRight,
  Trash2,
  Pencil,
} from "lucide-react";
import { money, label } from "./domain/finance.js";
export function Button({ children, variant = "", className = "", ...props }) {
  return (
    <button className={`button ${variant} ${className}`} {...props}>
      {children}
    </button>
  );
}
export function Field({ label: caption, children, hint, ...props }) {
  return (
    <label className={`field ${props.className || ""}`}>
      <span>{caption}</span>
      {children || <input {...props} />} {hint && <small>{hint}</small>}
    </label>
  );
}
export function Select({ label, options, ...props }) {
  return (
    <Field label={label}>
      <select aria-label={label} {...props}>
        {options.map((o) => (
          <option
            key={typeof o === "object" ? o.value : o}
            value={typeof o === "object" ? o.value : o}
          >
            {typeof o === "object" ? o.label : o}
          </option>
        ))}
      </select>
    </Field>
  );
}
export function Modal({ title, subtitle, onClose, children }) {
  const ref = useRef(null),
    previous = useRef(document.activeElement);
  useEffect(() => {
    const d = ref.current,
      trigger = previous.current;
    d.showModal();
    return () => {
      d.close();
      trigger?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="modal"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      aria-labelledby="dialog-title"
    >
      <div className="modal-content">
        <div className="modal-head">
          <div>
            <div className="eyebrow">A LITTLE CLARITY</div>
            <h2 id="dialog-title">{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button
            className="icon-button"
            aria-label="Close dialog"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function Empty({ title, children, action }) {
  return (
    <div className="empty">
      <div className="empty-mark">↗</div>
      <h3>{title}</h3>
      <p>{children}</p>
      {action}
    </div>
  );
}
export function SectionHeading({ title, description, action }) {
  return (
    <div className="section-heading">
      <div>
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      {action}
    </div>
  );
}
export function Metric({ label, value, detail, tone = "" }) {
  return (
    <div className={`metric ${tone}`}>
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{detail}</small>
    </div>
  );
}
export function ActivityTable({
  rows,
  state,
  onEdit,
  onDelete,
  compact = false,
}) {
  const f = (n) => money(n, state.profile.currency),
    account = (id) =>
      state.accounts.find((a) => a.id === id)?.name || "Unknown account";
  if (!rows.length)
    return (
      <Empty title="Your next step starts here">
        Add an activity to see where your money goes.
      </Empty>
    );
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>ACTIVITY</th>
            <th>DATE</th>
            {!compact && <th>ACCOUNT</th>}
            <th className="right">AMOUNT</th>
            <th>
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((t) => (
            <tr key={t.id}>
              <td>
                <div className="activity-name">
                  <div className={`activity-icon ${t.type.toLowerCase()}`}>
                    {t.type === "Income" ? (
                      <ArrowDownLeft size={18} />
                    ) : t.type === "Transfer" ? (
                      <ArrowLeftRight size={18} />
                    ) : (
                      <ArrowUpRight size={18} />
                    )}
                  </div>
                  <div>
                    <strong>{label(t)}</strong>
                    <small>
                      {t.type === "Transfer"
                        ? "Own-account transfer"
                        : t.category || t.causeClass}
                    </small>
                  </div>
                </div>
              </td>
              <td className="date-cell">
                {new Date(`${t.date}T12:00:00`).toLocaleDateString("en-GB", {
                  day: "numeric",
                  month: "short",
                })}
              </td>
              {!compact && (
                <td>
                  {account(t.sourceAccount || t.source || t.depositTo)}
                  {t.destination && (
                    <small className="block">→ {account(t.destination)}</small>
                  )}
                </td>
              )}
              <td
                className={`right amount ${t.type === "Income" ? "positive" : ""}`}
              >
                {t.type === "Income" ? "+" : t.type === "Expense" ? "−" : ""}
                {f(t.amount)}
              </td>
              <td>
                <div className="row-actions">
                  <button
                    aria-label={`Edit ${label(t)}`}
                    className="icon-button"
                    onClick={() => onEdit(t)}
                  >
                    <Pencil size={15} />
                  </button>
                  {onDelete && (
                    <button
                      className="icon-button danger-text"
                      aria-label={`Delete ${label(t)}`}
                      onClick={() => onDelete(t)}
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export function SearchBox({
  value,
  onChange,
  placeholder = "Search activity…",
}) {
  return (
    <div className="search">
      <Search size={17} />
      <input
        type="search"
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
export function AddButton({ children, onClick }) {
  return (
    <Button onClick={onClick}>
      <Plus size={17} />
      {children}
    </Button>
  );
}
export function TextLink({ children, onClick }) {
  return (
    <button className="text-link" onClick={onClick}>
      {children}
      <ChevronRight size={16} />
    </button>
  );
}
export function ErrorMessage({ error }) {
  return error ? (
    <div className="error" role="alert">
      {error}
    </div>
  ) : null;
}
export function FormShell({
  onSubmit,
  onClose,
  submitLabel = "Save",
  children,
}) {
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setError("");
        setBusy(true);
        try {
          await onSubmit(new FormData(e.currentTarget));
        } catch (err) {
          setError(err.message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <div className="form-body">{children}</div>
      <ErrorMessage error={error} />
      <div className="form-actions">
        <Button type="button" variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button disabled={busy} type="submit">
          {busy ? "Saving…" : submitLabel}
        </Button>
      </div>
    </form>
  );
}
