import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { StatusBadge } from '../../components/common/StatusBadge';
import { adminOrdersApi, apiError } from '../../services/adminApi';
import {
  Button, Card, ErrorNote, Field, InfoNote, Loading, NotifiedNote, Section, TextArea, TextInput,
  dateTime, etb,
} from '../../components/admin/ui';
import type { OrderDetail } from '../../types/admin';

/** Mirrors ORDER_DONE in backend/src/services/workflow.ts. */
const DONE = ['COMPLETED', 'CANCELLED'];

const label = (status: string) => status.replace(/_/g, ' ').toLowerCase();

export const AdminOrderDetailPage: React.FC = () => {
  const { ref = '' } = useParams();

  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const [busy, setBusy] = useState('');
  const [actionError, setActionError] = useState('');
  const [confirming, setConfirming] = useState<'next' | 'cancel' | null>(null);
  const [notified, setNotified] = useState<boolean | undefined>(undefined);

  const [paid, setPaid] = useState('');
  const [notes, setNotes] = useState('');
  const [saved, setSaved] = useState('');

  const apply = (data: OrderDetail) => {
    setOrder(data);
    setPaid(data.paid_amount ?? '');
    setNotes(data.notes ?? '');
    setNotified(data.notified);
  };

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    adminOrdersApi
      .get(ref)
      .then(({ data }) => { if (!cancelled) { apply(data); setNotified(undefined); } })
      .catch((err) => { if (!cancelled) setError(apiError(err, 'Could not load this order.')); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [ref]);

  const changeStatus = async (status: string) => {
    setBusy(status);
    setActionError('');
    setConfirming(null);
    try {
      const { data } = await adminOrdersApi.setStatus(ref, status);
      apply(data);
    } catch (err) {
      setActionError(apiError(err));
    } finally {
      setBusy('');
    }
  };

  const patch = async (name: 'paid' | 'notes', data: { paid_amount?: string; notes?: string }) => {
    setBusy(name);
    setActionError('');
    setSaved('');
    try {
      const { data: updated } = await adminOrdersApi.update(ref, data);
      setOrder(updated);
      setPaid(updated.paid_amount ?? '');
      setSaved(name);
    } catch (err) {
      setActionError(apiError(err, 'Could not save the change.'));
    } finally {
      setBusy('');
    }
  };

  if (loading) return <Loading label="Loading order…" />;

  if (error || !order) {
    return (
      <div className="space-y-4">
        <ErrorNote>{error || 'Order not found.'}</ErrorNote>
        <Link to="/admin/orders" className="text-sm font-semibold text-forge-700 hover:text-brand-red">
          ← Back to orders
        </Link>
      </div>
    );
  }

  const done = DONE.includes(order.status);
  const total = Number(order.total_amount ?? 0);
  const paidNow = Number(order.paid_amount ?? 0);
  const balance = total - paidNow;
  const paidChanged = paid.trim() !== '' && paid.trim() !== (order.paid_amount ?? '');

  return (
    <div>
      <Link to="/admin/orders" className="inline-flex items-center gap-1.5 text-sm font-semibold text-forge-500 hover:text-brand-red">
        <ArrowLeft className="w-4 h-4" aria-hidden /> Orders
      </Link>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">{order.order_number}</h1>
        <StatusBadge status={order.status} />
        {!order.telegram_linked && <span className="text-xs text-forge-500">not linked on Telegram</span>}
      </div>
      <p className="mt-1 text-forge-700">{order.customer_name}</p>

      {order.production && (
        <div className="mt-4 flex items-center gap-3">
          <div className="flex-1 h-1.5 bg-lime-300 rounded-sm overflow-hidden">
            <div
              className="h-full bg-forge transition-all"
              style={{ width: `${Math.min(Math.max(order.production.progress, 0), 100)}%` }}
            />
          </div>
          <span className="text-xs text-forge-500 tabular-nums shrink-0">
            {order.production.progress}% · {label(order.production.stage)}
          </span>
        </div>
      )}

      {/* ---------- actions ---------- */}
      <Card className="mt-5 p-4">
        {actionError && <div className="mb-3"><ErrorNote>{actionError}</ErrorNote></div>}
        {notified !== undefined && !actionError && (
          <div className="mb-3"><NotifiedNote notified={notified} phone={order.customer_phone} /></div>
        )}

        {done ? (
          <InfoNote>This order is {label(order.status)} and can no longer be changed.</InfoNote>
        ) : confirming ? (
          <div className="space-y-3">
            <p className="text-[15px]">
              {confirming === 'next' ? (
                <>Move <strong>{order.order_number}</strong> to <strong>{label(order.next_status ?? '')}</strong>? The customer will be notified.</>
              ) : (
                <>Cancel <strong>{order.order_number}</strong>? This cannot be undone.</>
              )}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                variant={confirming === 'next' ? 'primary' : 'danger'}
                busy={Boolean(busy)}
                onClick={() => changeStatus(confirming === 'next' ? 'NEXT' : 'CANCELLED')}
              >
                {confirming === 'next' ? 'Yes, move it' : 'Yes, cancel the order'}
              </Button>
              <Button onClick={() => setConfirming(null)}>Keep as is</Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {order.next_status && (
              <Button variant="primary" onClick={() => setConfirming('next')}>
                Move to {label(order.next_status)}
                <ArrowRight className="w-4 h-4" aria-hidden />
              </Button>
            )}
            <Button variant="danger" onClick={() => setConfirming('cancel')}>Cancel order</Button>
            <a
              href={`tel:${order.customer_phone}`}
              className="inline-flex items-center justify-center h-11 px-4 text-sm font-semibold rounded-sm border border-lime-400 bg-white text-forge-700 hover:border-forge transition-colors"
            >
              Call {order.customer_phone}
            </a>
          </div>
        )}
      </Card>

      {/* ---------- payment ---------- */}
      <Section title="Payment">
        <Card className="p-4">
          <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-4">
            <Field label="Order total">{etb(total)}</Field>
            <Field label="Paid">{etb(paidNow)}</Field>
            <Field label="Balance">
              <span className={balance > 0 ? 'font-semibold text-brand-red' : 'font-semibold'}>
                {balance > 0 ? etb(balance) : 'Paid in full'}
              </span>
            </Field>
          </dl>

          {!done && (
            <div className="mt-4 pt-4 border-t border-lime-300">
              <label htmlFor="order-paid" className="block text-[11px] font-semibold tracking-[0.12em] uppercase text-forge-500 mb-1">
                Total received so far
              </label>
              <div className="flex gap-2">
                <TextInput
                  id="order-paid"
                  inputMode="decimal"
                  value={paid}
                  onChange={(e) => { setPaid(e.target.value); setSaved(''); }}
                  placeholder="0.00"
                />
                <Button
                  variant="primary"
                  busy={busy === 'paid'}
                  disabled={!paidChanged}
                  onClick={() => patch('paid', { paid_amount: paid.trim() })}
                >
                  Save
                </Button>
              </div>
              {/*
                The cumulative figure, not the increment — the API stores one paid_amount
                and rejects anything above the order total.
              */}
              <p className="mt-2 text-xs text-forge-500">
                Enter the running total that has been received, including any earlier deposit.
                {saved === 'paid' && <span className="ml-2 font-semibold text-forge-700">Saved.</span>}
              </p>
            </div>
          )}
        </Card>
      </Section>

      {/* ---------- details ---------- */}
      <Section title="Customer">
        <Card className="p-4">
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
            <Field label="Name">{order.customer_name}</Field>
            <Field label="Phone"><a href={`tel:${order.customer_phone}`} className="underline">{order.customer_phone}</a></Field>
            <Field label="E-mail">
              {order.customer_email
                ? <a href={`mailto:${order.customer_email}`} className="underline break-all">{order.customer_email}</a>
                : '—'}
            </Field>
            <Field label="Delivery address">{order.delivery_address || '—'}</Field>
            <Field label="Ordered">{dateTime(order.created_at)}</Field>
            <Field label="Last updated">{dateTime(order.updated_at)}</Field>
            {order.quote && (
              <Field label="From quote" wide>
                <Link to={`/admin/quotes/${encodeURIComponent(order.quote.quote_number)}`} className="underline font-semibold">
                  {order.quote.quote_number}
                </Link>
              </Field>
            )}
            {order.production && <Field label="Production job">{order.production.job_code}</Field>}
          </dl>
        </Card>
      </Section>

      {order.items.length > 0 && (
        <Section title="Items">
          <Card className="divide-y divide-lime-300">
            {order.items.map((item) => (
              <div key={item.id} className="px-4 py-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-[15px]">{item.title}</p>
                    {item.description && <p className="text-sm text-forge-500">{item.description}</p>}
                  </div>
                  <p className="shrink-0 text-sm font-semibold tabular-nums">{etb(item.total_price)}</p>
                </div>
                <p className="mt-1 text-xs text-forge-500 tabular-nums">
                  {item.quantity} × {etb(item.unit_price)}
                </p>
              </div>
            ))}
          </Card>
        </Section>
      )}

      <Section title="Internal notes">
        <Card className="p-4">
          <TextArea
            rows={4}
            value={notes}
            maxLength={5000}
            onChange={(e) => { setNotes(e.target.value); setSaved(''); }}
            placeholder="Internal notes. The customer never sees these."
          />
          <div className="mt-3 flex items-center gap-3">
            <Button
              busy={busy === 'notes'}
              disabled={notes === (order.notes ?? '')}
              onClick={() => patch('notes', { notes })}
            >
              Save notes
            </Button>
            {saved === 'notes' && <span className="text-xs text-forge-500">Saved.</span>}
            <span className="ml-auto text-xs text-forge-400 tabular-nums">{notes.length}/5000</span>
          </div>
        </Card>
      </Section>
    </div>
  );
};
