"use client";
import { createContext, useContext, useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { cx } from "./cx";

export interface FieldProps {
  readonly label: ReactNode;
  readonly hint?: ReactNode;
  readonly error?: string | null;
  readonly required?: boolean;
  readonly className?: string;
  /** Satu kontrol (Input/Select/Textarea). */
  readonly children: ReactNode;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  readonly options: readonly { readonly value: string; readonly label: string }[];
  readonly placeholder?: string;
}

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  readonly label: ReactNode;
  readonly hint?: ReactNode;
}

export interface SwitchProps {
  readonly label: ReactNode;
  readonly hint?: ReactNode;
  readonly checked: boolean;
  readonly onChange: (checked: boolean) => void;
  readonly disabled?: boolean;
}

interface FieldContextValue {
  readonly controlId: string;
  readonly describedBy: string | undefined;
  readonly invalid: boolean;
  readonly required: boolean;
}

const FieldContext = createContext<FieldContextValue | null>(null);

function joinIds(...ids: ReadonlyArray<string | undefined>): string | undefined {
  const joined = ids.filter(Boolean).join(" ");
  return joined || undefined;
}

/** Atribut a11y dari Field terdekat, digabung dengan atribut yang diberikan pemanggil. */
function useControlProps(describedBy: string | undefined, required: boolean | undefined, id: string | undefined) {
  const ctx = useContext(FieldContext);
  return {
    id: id ?? ctx?.controlId,
    "aria-describedby": joinIds(describedBy, ctx?.describedBy),
    "aria-invalid": ctx?.invalid ? true : undefined,
    required: required || ctx?.required || undefined,
  };
}

export function Field({ label, hint, error, required, className, children }: FieldProps) {
  const uid = useId();
  const hintId = hint ? `${uid}-hint` : undefined;
  const errorId = error ? `${uid}-error` : undefined;
  const controlId = `${uid}-control`;
  const value: FieldContextValue = { controlId, describedBy: joinIds(hintId, errorId), invalid: Boolean(error), required: Boolean(required) };
  return <div className={cx("field", className)}>
    <label className="field-label" htmlFor={controlId}>{label}{required && <span className="required" aria-hidden="true"> *</span>}</label>
    <FieldContext.Provider value={value}>{children}</FieldContext.Provider>
    {hint && <small className="field-hint" id={hintId}>{hint}</small>}
    {error && <span className="field-error" id={errorId} role="alert">{error}</span>}
  </div>;
}

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  const a11y = useControlProps(props["aria-describedby"], props.required, props.id);
  return <input {...props} {...a11y} />;
}

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const a11y = useControlProps(props["aria-describedby"], props.required, props.id);
  return <textarea {...props} {...a11y} />;
}

export function Select({ options, placeholder, ...props }: SelectProps) {
  const a11y = useControlProps(props["aria-describedby"], props.required, props.id);
  return <select {...props} {...a11y}>
    {placeholder !== undefined && <option value="">{placeholder}</option>}
    {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
  </select>;
}

export function Checkbox({ label, hint, ...props }: CheckboxProps) {
  return <label className="check-field"><input {...props} type="checkbox" /><span>{label}{hint && <small>{hint}</small>}</span></label>;
}

export function Switch({ label, hint, checked, onChange, disabled }: SwitchProps) {
  return <label className="switch-field"><span>{label}{hint && <small>{hint}</small>}</span><input type="checkbox" role="switch" checked={checked} onChange={e => onChange(e.target.checked)} disabled={disabled} /></label>;
}
