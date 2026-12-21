import React from 'react';
import { AlertTriangle, Info, Loader2 } from 'lucide-react';
import type { Money } from '../../types/admin';

/**
 * The small shared vocabulary of the admin. The public site has its own components;
 * these exist because an admin needs denser, more exact versions of the same ideas —
 * money to the cent, dates in workshop time, buttons that can be busy.
 */

const ADDIS = 'Africa/Addis_Ababa';

/**
 * Always two decimals, unlike the public `formatETB`, which rounds for display. On an
 * admin screen a balance of 1,250.50 must not render as 1,250.5 — the figures here get
 * read against a bank transfer.
 */
export const etb = (value: Money | number | undefined): string => {
  const n = Number(value ?? NaN);
  if (!Number.isFinite(n)) return '—';
  return `ETB ${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

/** Timestamps are stored UTC; the workshop reads them in Addis time (UTC+3). */
export const shortDate = (iso: string | null | undefined): string => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: ADDIS });
};

export const dateTime = (iso: string | null | undefined): string => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: true, timeZone: ADDIS,
  });
};

/** "today" / "3 days ago" — how long a quote has been sitting unanswered. */
export const since = (iso: string | null | undefined): string => {
  if (!iso) return '';
  const ms = Date.now() - new Date(iso).getTime();
  if (!Number.isFinite(ms) || ms < 0) return '';
  const days = Math.floor(ms / 86_400_000);
  if (days === 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 30) return `${days} days ago`;
  const months = Math.floor(days / 30);
  return months === 1 ? 'a month ago' : `${months} months ago`;
};

export const ageInHours = (iso: string | null | undefined): number => {
  if (!iso) return 0;
  const ms = Date.now() - new Date(iso).getTime();
  return Number.isFinite(ms) ? ms / 3_600_000 : 0;
};

/* ---------- surfaces ---------- */

export const Card: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <div className={`bg-white border border-lime-300 rounded-sm ${className}`}>{children}</div>
);

export const Section: React.FC<{ title: string; action?: React.ReactNode; children: React.ReactNode }> = ({
  title, action, children,
}) => (
  <section className="mt-8 first:mt-0">
    <div className="flex items-end justify-between gap-4 mb-3">
      <h2 className="font-display text-xl font-semibold tracking-tight">{title}</h2>
      {action}
    </div>
    {children}
  </section>
);

/**
 * `emphasis` is for the two numbers that mean someone has to do something today —
 * quotes waiting over 24 hours, and money owed. Everything else stays quiet.
 */
export const StatTile: React.FC<{
  label: string;
  value: React.ReactNode;
  hint?: string;
  emphasis?: boolean;
}> = ({ label, value, hint, emphasis = false }) => (
  <Card className={`p-4 ${emphasis ? 'border-brand-red/40' : ''}`}>
    <p className="text-[11px] font-semibold tracking-[0.12em] uppercase text-forge-500">{label}</p>
    <p className={`mt-2 font-display text-2xl font-semibold tabular-nums ${emphasis ? 'text-brand-red' : 'text-forge'}`}>
      {value}
    </p>
    {hint && <p className="mt-1 text-xs text-forge-500">{hint}</p>}
  </Card>
);

/** Label above value, so long values (addresses, notes) wrap instead of colliding. */
export const Field: React.FC<{ label: string; children: React.ReactNode; wide?: boolean }> = ({
  label, children, wide = false,
}) => (
  <div className={wide ? 'sm:col-span-2' : ''}>
    <dt className="text-[11px] font-semibold tracking-[0.12em] uppercase text-forge-500">{label}</dt>
    <dd className="mt-1 text-[15px] text-forge break-words">{children}</dd>
  </div>
);

/* ---------- controls ---------- */

type ButtonVariant = 'primary' | 'secondary' | 'danger';

const BUTTON_STYLES: Record<ButtonVariant, string> = {
  primary: 'bg-brand-red hover:bg-brand-red-dark text-white border-brand-red',
  secondary: 'bg-white hover:border-forge text-forge-700 border-lime-400',
  danger: 'bg-white hover:bg-brand-red/5 text-brand-red-dark border-brand-red/40',
};

export const Button: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; busy?: boolean; full?: boolean }
> = ({ variant = 'secondary', busy = false, full = false, className = '', children, disabled, ...rest }) => (
  <button
    type="button"
    disabled={disabled || busy}
    // h-11 keeps every action at a comfortable thumb target on a phone, which is where
    // most of this gets used — the workshop runs from the floor, not a desk.
    className={`inline-flex items-center justify-center gap-2 h-11 px-4 text-sm font-semibold rounded-sm border
      transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${BUTTON_STYLES[variant]}
      ${full ? 'w-full' : ''} ${className}`}
    {...rest}
  >
    {busy && <Loader2 className="w-4 h-4 animate-spin" aria-hidden />}
    {children}
  </button>
);

export const TextInput: React.FC<React.InputHTMLAttributes<HTMLInputElement>> = ({ className = '', ...rest }) => (
  <input
    className={`w-full h-11 px-3 text-[15px] bg-white border border-lime-400 rounded-sm text-forge
      placeholder:text-forge-400 focus:outline-none focus:border-forge ${className}`}
    {...rest}
  />
);

export const TextArea: React.FC<React.TextareaHTMLAttributes<HTMLTextAreaElement>> = ({ className = '', ...rest }) => (
  <textarea
    className={`w-full px-3 py-2 text-[15px] bg-white border border-lime-400 rounded-sm text-forge
      placeholder:text-forge-400 focus:outline-none focus:border-forge ${className}`}
    {...rest}
  />
);

/** Horizontally scrolling filter chips — more tabs than fit a phone is the normal case. */
export const FilterTabs: React.FC<{
  tabs: { key: string; label: string; count?: number }[];
  active: string;
  onSelect: (key: string) => void;
}> = ({ tabs, active, onSelect }) => (
  <div className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4 sm:mx-0 sm:px-0">
    {tabs.map((tab) => {
      const on = tab.key === active;
      return (
        <button
          key={tab.key}
          type="button"
          onClick={() => onSelect(tab.key)}
          className={`shrink-0 inline-flex items-center gap-1.5 h-11 px-4 text-sm font-semibold rounded-sm border
            transition-colors ${on ? 'bg-forge text-white border-forge' : 'bg-white text-forge-700 border-lime-400 hover:border-forge'}`}
        >
          {tab.label}
          {typeof tab.count === 'number' && (
            <span className={`tabular-nums text-xs ${on ? 'text-lime-300' : 'text-forge-500'}`}>{tab.count}</span>
          )}
        </button>
      );
    })}
  </div>
);

/**
 * Prev/next rather than numbered pages: the lists are sorted newest-first and are worked
 * from the top, so "page 7" is never a destination anyone asks for by name.
 */
export const Pager: React.FC<{
  page: number;
  size: number;
  count: number;
  onPage: (page: number) => void;
}> = ({ page, size, count, onPage }) => {
  if (count <= size) return null;
  const first = (page - 1) * size + 1;
  const last = Math.min(page * size, count);
  return (
    <div className="mt-4 flex items-center justify-between gap-3">
      <Button onClick={() => onPage(page - 1)} disabled={page <= 1}>Previous</Button>
      <span className="text-xs text-forge-500 tabular-nums">
        {first}–{last} of {count}
      </span>
      <Button onClick={() => onPage(page + 1)} disabled={last >= count}>Next</Button>
    </div>
  );
};

/* ---------- messages ---------- */

export const ErrorNote: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div
    role="alert"
    className="flex items-start gap-2 px-3 py-2.5 text-sm rounded-sm border border-brand-red/30 bg-brand-red/5 text-brand-red-dark"
  >
    <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden />
    <span>{children}</span>
  </div>
);

export const InfoNote: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div
    role="status"
    className="flex items-start gap-2 px-3 py-2.5 text-sm rounded-sm border border-lime-400 bg-lime-100 text-forge-700"
  >
    <Info className="w-4 h-4 mt-0.5 shrink-0" aria-hidden />
    <span>{children}</span>
  </div>
);

export const EmptyState: React.FC<{ title: string; hint?: string }> = ({ title, hint }) => (
  <Card className="p-10 text-center">
    <p className="font-display text-lg text-forge">{title}</p>
    {hint && <p className="mt-1 text-sm text-forge-500">{hint}</p>}
  </Card>
);

export const Loading: React.FC<{ label?: string }> = ({ label = 'Loading…' }) => (
  <div role="status" aria-live="polite" className="flex items-center justify-center gap-3 py-16 text-forge-500">
    <Loader2 className="w-5 h-5 animate-spin" aria-hidden />
    <span className="text-sm">{label}</span>
  </div>
);

/**
 * Whether the customer actually received the Telegram message an action tried to send.
 * `notified: false` means the work was done but nobody told the customer, which is the
 * moment to pick up the phone — so it reads as a warning, not a success.
 */
export const NotifiedNote: React.FC<{ notified: boolean | undefined; phone: string }> = ({ notified, phone }) => {
  if (notified === undefined) return null;
  return notified ? (
    <InfoNote>The customer was notified on Telegram.</InfoNote>
  ) : (
    <ErrorNote>
      Saved, but the customer is not linked on Telegram and was not notified. Call them on{' '}
      <a href={`tel:${phone}`} className="underline font-semibold">{phone}</a>.
    </ErrorNote>
  );
};
