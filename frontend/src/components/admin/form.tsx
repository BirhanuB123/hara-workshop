import React from 'react';

/**
 * Form controls for the product editor.
 *
 * The one idea worth naming here is `Bilingual`: almost every customer-facing product
 * field exists twice in the schema, as `x` and `x_am`. Showing them as two unrelated
 * inputs in a long list is how the Amharic half ends up permanently blank — so they are
 * presented as one labelled pair, side by side, with the Amharic input carrying the
 * Ethiopic font stack and marked optional.
 */

const LABEL = 'block text-[11px] font-semibold tracking-[0.12em] uppercase text-forge-500 mb-1';
const CONTROL =
  'w-full px-3 text-[15px] bg-white border border-lime-400 rounded-sm text-forge placeholder:text-forge-400 focus:outline-none focus:border-forge';

export const Label: React.FC<{ htmlFor?: string; children: React.ReactNode; hint?: string }> = ({
  htmlFor, children, hint,
}) => (
  <label htmlFor={htmlFor} className={LABEL}>
    {children}
    {hint && <span className="ml-2 font-normal normal-case tracking-normal text-forge-400">{hint}</span>}
  </label>
);

export const Input: React.FC<
  React.InputHTMLAttributes<HTMLInputElement> & { label?: string; hint?: string; amharic?: boolean }
> = ({ label, hint, amharic = false, id, className = '', ...rest }) => (
  <div>
    {label && <Label htmlFor={id} hint={hint}>{label}</Label>}
    <input id={id} className={`${CONTROL} h-11 ${amharic ? 'font-amharic' : ''} ${className}`} {...rest} />
  </div>
);

export const Area: React.FC<
  React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string; hint?: string; amharic?: boolean }
> = ({ label, hint, amharic = false, id, rows = 3, className = '', ...rest }) => (
  <div>
    {label && <Label htmlFor={id} hint={hint}>{label}</Label>}
    <textarea id={id} rows={rows} className={`${CONTROL} py-2 ${amharic ? 'font-amharic' : ''} ${className}`} {...rest} />
  </div>
);

export const Select: React.FC<
  React.SelectHTMLAttributes<HTMLSelectElement> & { label?: string; hint?: string }
> = ({ label, hint, id, className = '', children, ...rest }) => (
  <div>
    {label && <Label htmlFor={id} hint={hint}>{label}</Label>}
    <select id={id} className={`${CONTROL} h-11 ${className}`} {...rest}>
      {children}
    </select>
  </div>
);

/**
 * An English field and its Amharic twin. `base` is the English column name; the Amharic
 * input writes `${base}_am`.
 */
export const Bilingual: React.FC<{
  label: string;
  base: string;
  value: string;
  valueAm: string;
  onChange: (field: string, value: string) => void;
  multiline?: boolean;
  rows?: number;
  maxLength?: number;
  placeholder?: string;
}> = ({ label, base, value, valueAm, onChange, multiline = false, rows = 3, maxLength, placeholder }) => {
  const Control = multiline ? Area : Input;
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <Control
        id={base}
        label={label}
        rows={rows}
        maxLength={maxLength}
        placeholder={placeholder}
        value={value}
        onChange={(e: React.ChangeEvent<HTMLInputElement & HTMLTextAreaElement>) => onChange(base, e.target.value)}
      />
      <Control
        id={`${base}_am`}
        label={`${label} — Amharic`}
        hint="optional"
        amharic
        rows={rows}
        maxLength={maxLength}
        value={valueAm}
        onChange={(e: React.ChangeEvent<HTMLInputElement & HTMLTextAreaElement>) => onChange(`${base}_am`, e.target.value)}
      />
    </div>
  );
};

export const Toggle: React.FC<{
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}> = ({ label, hint, checked, onChange }) => (
  <label className="flex items-start gap-3 py-2 cursor-pointer">
    <input
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      className="mt-0.5 w-5 h-5 shrink-0 accent-brand-red"
    />
    <span>
      <span className="block text-[15px] font-semibold text-forge">{label}</span>
      {hint && <span className="block text-xs text-forge-500">{hint}</span>}
    </span>
  </label>
);

/** Groups a run of related fields under a heading, so a long form stays navigable. */
export const FieldSet: React.FC<{ legend: string; hint?: string; children: React.ReactNode }> = ({
  legend, hint, children,
}) => (
  <fieldset className="bg-white border border-lime-300 rounded-sm p-4 mt-4 first:mt-0">
    <legend className="px-2 -ml-2 font-display text-lg font-semibold tracking-tight">{legend}</legend>
    {hint && <p className="mb-3 text-xs text-forge-500">{hint}</p>}
    <div className="space-y-3">{children}</div>
  </fieldset>
);
