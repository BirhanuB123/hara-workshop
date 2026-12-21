import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminDashboardApi, apiError } from '../../services/adminApi';
import { Button, EmptyState, ErrorNote, Loading, Section, StatTile, etb } from '../../components/admin/ui';
import { OrderCard, QuoteCard } from '../../components/admin/rows';
import type { DashboardStats } from '../../types/admin';

export const AdminDashboardPage: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    setError('');
    adminDashboardApi
      .get()
      .then(({ data }) => setStats(data))
      .catch((err) => setError(apiError(err, 'Could not load the dashboard.')))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  if (loading && !stats) return <Loading label="Loading the workshop…" />;

  if (error && !stats) {
    return (
      <div className="space-y-4">
        <ErrorNote>{error}</ErrorNote>
        <Button onClick={load}>Try again</Button>
      </div>
    );
  }

  if (!stats) return null;

  const { quotes, orders, recent_quotes, recent_orders } = stats;

  return (
    <div>
      <div className="flex items-end justify-between gap-4">
        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">Today</h1>
        <Button onClick={load} busy={loading}>Refresh</Button>
      </div>

      {error && <div className="mt-4"><ErrorNote>{error}</ErrorNote></div>}

      <Section title="Quotes">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <StatTile label="New" value={quotes.new_last_7_days} hint="last 7 days" />
          <StatTile label="Awaiting price" value={quotes.awaiting_price} hint="submitted or under review" />
          <StatTile
            label="Waiting 24h+"
            value={quotes.waiting_over_24h}
            hint="still unanswered"
            emphasis={quotes.waiting_over_24h > 0}
          />
          <StatTile label="With customer" value={quotes.awaiting_customer} hint="price proposed" />
        </div>
      </Section>

      <Section title="Orders">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <StatTile label="Active" value={orders.active} hint="in production" />
          <StatTile label="Completed" value={orders.completed_this_month} hint="this month" />
          <StatTile label="In progress" value={etb(orders.value_in_progress)} hint="total value" />
          <StatTile
            label="Balance due"
            value={etb(orders.balance_due)}
            hint="across active orders"
            emphasis={Number(orders.balance_due) > 0}
          />
        </div>
      </Section>

      <Section
        title="Latest quotes"
        action={<Link to="/admin/quotes" className="text-sm font-semibold text-forge-700 hover:text-brand-red">See all →</Link>}
      >
        {recent_quotes.length === 0 ? (
          <EmptyState title="No quotes yet" hint="Requests from the website land here." />
        ) : (
          <div className="space-y-2">
            {recent_quotes.map((q) => <QuoteCard key={q.id} quote={q} />)}
          </div>
        )}
      </Section>

      <Section
        title="Latest orders"
        action={<Link to="/admin/orders" className="text-sm font-semibold text-forge-700 hover:text-brand-red">See all →</Link>}
      >
        {recent_orders.length === 0 ? (
          <EmptyState title="No orders yet" hint="Converting an accepted quote creates one." />
        ) : (
          <div className="space-y-2">
            {recent_orders.map((o) => <OrderCard key={o.id} order={o} />)}
          </div>
        )}
      </Section>
    </div>
  );
};
