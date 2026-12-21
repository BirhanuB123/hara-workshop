import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Paperclip } from 'lucide-react';
import { StatusBadge } from '../../components/common/StatusBadge';
import { adminQuotesApi, apiError } from '../../services/adminApi';
import {
  Button, Card, ErrorNote, Field, InfoNote, Loading, NotifiedNote, Section, TextArea, TextInput,
  dateTime, etb, shortDate,
} from '../../components/admin/ui';
import type { QuoteDetail } from '../../types/admin';

/** Mirrors QUOTE_CLOSED in backend/src/services/workflow.ts. */
const CLOSED = ['CONVERTED_TO_ORDER', 'CUSTOMER_REJECTED', 'EXPIRED'];

const dimensions = (q: QuoteDetail): string => {
  const parts = [q.length_cm, q.width_cm, q.height_cm].map((v) => (v ? Number(v).toLocaleString('en-US') : null));
  if (parts.every((p) => p === null)) return '—';
  return `${parts.map((p) => p ?? '?').join(' × ')} cm`;
};

export const AdminQuoteDetailPage: React.FC = () => {
  const { ref = '' } = useParams();

  const [quote, setQuote] = useState<QuoteDetail | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const [busy, setBusy] = useState('');
  const [actionError, setActionError] = useState('');
  /** Which irreversible action is awaiting an inline confirmation. */
  const [confirming, setConfirming] = useState<'convert' | 'reject' | null>(null);
  const [notified, setNotified] = useState<boolean | undefined>(undefined);

  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [notesSaved, setNotesSaved] = useState(false);

  const apply = (data: QuoteDetail) => {
    setQuote(data);
    setNotes(data.workshop_notes ?? '');
    setNotified(data.notified);
  };

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    adminQuotesApi
      .get(ref)
      .then(({ data }) => { if (!cancelled) { apply(data); setNotified(undefined); } })
      .catch((err) => { if (!cancelled) setError(apiError(err, 'Could not load this quote.')); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [ref]);

  /** Every action returns the refreshed quote, so one helper covers all four. */
  const run = async (name: string, call: () => Promise<{ data: QuoteDetail }>) => {
    setBusy(name);
    setActionError('');
    setConfirming(null);
    try {
      const { data } = await call();
      apply(data);
    } catch (err) {
      setActionError(apiError(err));
    } finally {
      setBusy('');
    }
  };

  const saveNotes = async () => {
    setBusy('notes');
    setActionError('');
    setNotesSaved(false);
    try {
      const { data } = await adminQuotesApi.saveNotes(ref, notes);
      setQuote(data);
      setNotesSaved(true);
    } catch (err) {
      setActionError(apiError(err, 'Could not save the notes.'));
    } finally {
      setBusy('');
    }
  };

  if (loading) return <Loading label="Loading quote…" />;

  if (error || !quote) {
    return (
      <div className="space-y-4">
        <ErrorNote>{error || 'Quote not found.'}</ErrorNote>
        <Link to="/admin/quotes" className="text-sm font-semibold text-forge-700 hover:text-brand-red">
          ← Back to quotes
        </Link>
      </div>
    );
  }

  const closed = CLOSED.includes(quote.status);
  const total = Number(quote.total_amount ?? 0);
  const baseline = Number(quote.estimated_baseline_amount ?? 0);
  const canReview = quote.status === 'SUBMITTED';
  const canPrice = !closed;
  const canConvert = !quote.order && !closed;
  const canReject = quote.status !== 'CONVERTED_TO_ORDER' && quote.status !== 'CUSTOMER_REJECTED';

  return (
    <div>
      <Link to="/admin/quotes" className="inline-flex items-center gap-1.5 text-sm font-semibold text-forge-500 hover:text-brand-red">
        <ArrowLeft className="w-4 h-4" aria-hidden /> Quotes
      </Link>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">{quote.quote_number}</h1>
        <StatusBadge status={quote.status} />
        {!quote.telegram_linked && (
          <span className="text-xs text-forge-500">not linked on Telegram</span>
        )}
      </div>
      <p className="mt-1 text-forge-700">{quote.project_title}</p>

      {/* ---------- actions ---------- */}
      <Card className="mt-5 p-4">
        {actionError && <div className="mb-3"><ErrorNote>{actionError}</ErrorNote></div>}
        {notified !== undefined && !actionError && (
          <div className="mb-3"><NotifiedNote notified={notified} phone={quote.customer_phone} /></div>
        )}

        {quote.order && (
          <div className="mb-3">
            <InfoNote>
              This quote became order{' '}
              <Link to={`/admin/orders/${encodeURIComponent(quote.order.order_number)}`} className="underline font-semibold">
                {quote.order.order_number}
              </Link>.
            </InfoNote>
          </div>
        )}

        {confirming ? (
          // Inline rather than a browser dialog: a native confirm() blocks the whole page
          // and reads as a system error on a phone.
          <div className="space-y-3">
            <p className="text-[15px]">
              {confirming === 'convert'
                ? <>Convert <strong>{quote.quote_number}</strong> into an order? The customer will be told it is confirmed.</>
                : <>Reject <strong>{quote.quote_number}</strong>? The customer will be told the request is closed.</>}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                variant={confirming === 'convert' ? 'primary' : 'danger'}
                busy={busy === confirming}
                onClick={() =>
                  confirming === 'convert'
                    ? run('convert', () => adminQuotesApi.convert(ref))
                    : run('reject', () => adminQuotesApi.reject(ref))
                }
              >
                {confirming === 'convert' ? 'Yes, convert' : 'Yes, reject'}
              </Button>
              <Button onClick={() => setConfirming(null)}>Cancel</Button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {canPrice && (
              <div>
                <label htmlFor="quote-price" className="block text-[11px] font-semibold tracking-[0.12em] uppercase text-forge-500 mb-1">
                  {total > 0 ? 'Change the price' : 'Send a price'}
                </label>
                <div className="flex gap-2">
                  <TextInput
                    id="quote-price"
                    inputMode="decimal"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder={baseline > 0 ? Number(baseline).toLocaleString('en-US') : 'e.g. 28000'}
                  />
                  <Button
                    variant="primary"
                    busy={busy === 'price'}
                    disabled={!amount.trim()}
                    onClick={() => run('price', () => adminQuotesApi.price(ref, amount.trim()))}
                  >
                    Send
                  </Button>
                </div>
                {baseline > 0 && total <= 0 && (
                  <button
                    type="button"
                    className="mt-2 text-xs font-semibold text-forge-700 hover:text-brand-red"
                    onClick={() => setAmount(String(baseline))}
                  >
                    Use the catalog estimate, {etb(baseline)}
                  </button>
                )}
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {canReview && (
                <Button busy={busy === 'review'} onClick={() => run('review', () => adminQuotesApi.review(ref))}>
                  Mark under review
                </Button>
              )}
              {canConvert && (
                <Button variant="primary" onClick={() => setConfirming('convert')} disabled={total <= 0}>
                  Convert to order
                </Button>
              )}
              {canReject && (
                <Button variant="danger" onClick={() => setConfirming('reject')}>Reject</Button>
              )}
              <a
                href={`tel:${quote.customer_phone}`}
                className="inline-flex items-center justify-center h-11 px-4 text-sm font-semibold rounded-sm border border-lime-400 bg-white text-forge-700 hover:border-forge transition-colors"
              >
                Call {quote.customer_phone}
              </a>
            </div>

            {canConvert && total <= 0 && (
              <p className="text-xs text-forge-500">Send a price before converting — an order needs a total.</p>
            )}
          </div>
        )}
      </Card>

      {/* ---------- details ---------- */}
      <Section title="Customer">
        <Card className="p-4">
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
            <Field label="Name">{quote.customer_name}</Field>
            <Field label="Phone"><a href={`tel:${quote.customer_phone}`} className="underline">{quote.customer_phone}</a></Field>
            <Field label="E-mail"><a href={`mailto:${quote.customer_email}`} className="underline break-all">{quote.customer_email}</a></Field>
            <Field label="Requested">{dateTime(quote.created_at)}</Field>
          </dl>
        </Card>
      </Section>

      <Section title="Request">
        <Card className="p-4">
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
            <Field label="Service">{quote.service_type || '—'}</Field>
            <Field label="Quantity">{quote.quantity}</Field>
            {(quote.product_name || quote.product_code) && (
              <Field label="Product" wide>
                {quote.product_name}
                {quote.product_code && <span className="text-forge-500"> · {quote.product_code}</span>}
              </Field>
            )}
            <Field label="Dimensions">{dimensions(quote)}</Field>
            <Field label="Volume">
              {quote.calculated_volume_m3 ? `${Number(quote.calculated_volume_m3)} m³` : '—'}
            </Field>
            <Field label="Material preference">{quote.material_preference || '—'}</Field>
            <Field label="Wanted by">{shortDate(quote.preferred_completion_date)}</Field>
            <Field label="Delivery">{quote.delivery_required ? 'Required' : 'Not required'}</Field>
            <Field label="Installation">{quote.installation_required ? 'Required' : 'Not required'}</Field>
            <Field label="Site" wide>{quote.site_location || quote.delivery_address || '—'}</Field>
            <Field label="Description" wide>
              <span className="whitespace-pre-wrap">{quote.description || '—'}</span>
            </Field>
            {quote.customer_notes && (
              <Field label="Customer notes" wide>
                <span className="whitespace-pre-wrap">{quote.customer_notes}</span>
              </Field>
            )}
          </dl>
        </Card>
      </Section>

      <Section title="Pricing">
        <Card className="p-4">
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
            <Field label="Catalog estimate">{baseline > 0 ? etb(baseline) : '—'}</Field>
            <Field label="Quoted total">
              <span className={total > 0 ? 'font-semibold' : ''}>{total > 0 ? etb(total) : 'Not priced yet'}</span>
            </Field>
            <Field label="Valid until">{shortDate(quote.expiration_date)}</Field>
            <Field label="Last updated">{dateTime(quote.updated_at)}</Field>
          </dl>
        </Card>
      </Section>

      {quote.attachments.length > 0 && (
        <Section title={`Attachments (${quote.attachments.length})`}>
          <Card className="divide-y divide-lime-300">
            {quote.attachments.map((a) => (
              <a
                key={a.id}
                href={a.file}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-3 px-4 py-3 hover:bg-lime-50 transition-colors"
              >
                <Paperclip className="w-4 h-4 text-forge-400 shrink-0" aria-hidden />
                <span className="text-[15px] underline break-all">{a.file_name}</span>
              </a>
            ))}
          </Card>
        </Section>
      )}

      <Section title="Workshop notes">
        <Card className="p-4">
          <TextArea
            rows={4}
            value={notes}
            maxLength={5000}
            onChange={(e) => { setNotes(e.target.value); setNotesSaved(false); }}
            placeholder="Internal notes. The customer never sees these."
          />
          <div className="mt-3 flex items-center gap-3">
            <Button
              busy={busy === 'notes'}
              disabled={notes === (quote.workshop_notes ?? '')}
              onClick={saveNotes}
            >
              Save notes
            </Button>
            {notesSaved && <span className="text-xs text-forge-500">Saved.</span>}
            <span className="ml-auto text-xs text-forge-400 tabular-nums">{notes.length}/5000</span>
          </div>
        </Card>
      </Section>
    </div>
  );
};
