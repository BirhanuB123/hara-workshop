import React from 'react';
import { Link } from 'react-router-dom';
import { Send } from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';
import { etb, since } from './ui';
import type { OrderRow, QuoteRow } from '../../types/admin';

/**
 * Quotes and orders are shown as stacked cards, not table rows. The workshop reads these
 * on a phone, where a six-column table either scrolls sideways or shrinks past legibility.
 * Each card is one tap target leading to the detail screen.
 */

const linkClass =
  'block bg-white border border-lime-300 rounded-sm px-4 py-3 hover:border-forge transition-colors';

/** Reassurance that the customer can actually be reached by the bot. */
const TelegramMark: React.FC<{ linked: boolean }> = ({ linked }) =>
  linked ? (
    <span title="Linked on Telegram" className="inline-flex items-center text-forge-400">
      <Send className="w-3.5 h-3.5" aria-label="Linked on Telegram" />
    </span>
  ) : null;

export const QuoteCard: React.FC<{ quote: QuoteRow }> = ({ quote }) => {
  // A quote still awaiting a price after a day is the thing most worth surfacing, and it
  // matches the dashboard's "waiting over 24h" count.
  const stale = quote.status === 'SUBMITTED' && since(quote.created_at) !== 'today';
  const total = Number(quote.total_amount ?? 0);
  const baseline = Number(quote.estimated_baseline_amount ?? 0);

  return (
    <Link to={`/admin/quotes/${encodeURIComponent(quote.quote_number)}`} className={linkClass}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 font-semibold text-[15px] truncate">
            {quote.quote_number}
            <TelegramMark linked={quote.telegram_linked} />
          </p>
          <p className="text-sm text-forge-700 truncate">{quote.customer_name}</p>
          <p className="text-sm text-forge-500 truncate">{quote.project_title}</p>
        </div>
        <div className="shrink-0 text-right">
          <StatusBadge status={quote.status} />
          <p className="mt-1.5 text-sm font-semibold tabular-nums">
            {total > 0 ? etb(total) : baseline > 0 ? `~ ${etb(baseline)}` : '—'}
          </p>
        </div>
      </div>
      <p className="mt-2 text-xs text-forge-500">
        {since(quote.created_at)}
        {stale && <span className="ml-2 font-semibold text-brand-red">needs a price</span>}
        {quote.order_number && <span className="ml-2">· order {quote.order_number}</span>}
      </p>
    </Link>
  );
};

export const OrderCard: React.FC<{ order: OrderRow }> = ({ order }) => {
  const total = Number(order.total_amount ?? 0);
  const paid = Number(order.paid_amount ?? 0);
  const balance = total - paid;

  return (
    <Link to={`/admin/orders/${encodeURIComponent(order.order_number)}`} className={linkClass}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 font-semibold text-[15px] truncate">
            {order.order_number}
            <TelegramMark linked={order.telegram_linked} />
          </p>
          <p className="text-sm text-forge-700 truncate">{order.customer_name}</p>
        </div>
        <div className="shrink-0 text-right">
          <StatusBadge status={order.status} />
          <p className="mt-1.5 text-sm font-semibold tabular-nums">{etb(total)}</p>
        </div>
      </div>

      {typeof order.progress === 'number' && (
        <div className="mt-2.5 flex items-center gap-2">
          <div className="flex-1 h-1 bg-lime-300 rounded-sm overflow-hidden">
            <div className="h-full bg-forge" style={{ width: `${Math.min(Math.max(order.progress, 0), 100)}%` }} />
          </div>
          <span className="text-xs text-forge-500 tabular-nums">{order.progress}%</span>
        </div>
      )}

      <p className="mt-2 text-xs text-forge-500">
        {since(order.created_at)}
        {balance > 0 && <span className="ml-2 font-semibold text-brand-red">{etb(balance)} due</span>}
        {balance <= 0 && total > 0 && <span className="ml-2">paid in full</span>}
      </p>
    </Link>
  );
};
