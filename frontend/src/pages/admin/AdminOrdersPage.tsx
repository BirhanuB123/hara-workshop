import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { adminOrdersApi, apiError } from '../../services/adminApi';
import { Button, EmptyState, ErrorNote, FilterTabs, Loading, Pager, TextInput } from '../../components/admin/ui';
import { OrderCard } from '../../components/admin/rows';
import type { OrderList } from '../../types/admin';

const PAGE_SIZE = 25;

/**
 * 'active' and 'done' are the backend's own groupings. ALL is a URL-only sentinel: the API
 * has no 'all' status and would match it literally, so it is dropped from the request.
 */
const ALL = 'all';
const TABS = [
  { key: 'active', label: 'Active', countKey: 'active' as const },
  { key: 'done', label: 'Finished', countKey: 'done' as const },
  { key: ALL, label: 'All', countKey: 'all' as const },
];

export const AdminOrdersPage: React.FC = () => {
  const [params, setParams] = useSearchParams();
  const status = params.get('status') ?? 'active';
  const search = params.get('q') ?? '';
  const page = Math.max(parseInt(params.get('page') ?? '1', 10) || 1, 1);

  const [draft, setDraft] = useState(search);
  const [data, setData] = useState<OrderList | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => setDraft(search), [search]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    adminOrdersApi
      .list({
        status: status === ALL ? undefined : status || undefined,
        q: search || undefined,
        page,
        page_size: PAGE_SIZE,
      })
      .then(({ data: res }) => { if (!cancelled) setData(res); })
      .catch((err) => { if (!cancelled) setError(apiError(err, 'Could not load orders.')); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [status, search, page]);

  const update = (next: { status?: string; q?: string; page?: number }) => {
    const merged = new URLSearchParams();
    const s = next.status ?? status;
    const q = next.q ?? search;
    if (s) merged.set('status', s);
    if (q) merged.set('q', q);
    const p = next.page ?? 1;
    if (p > 1) merged.set('page', String(p));
    setParams(merged, { replace: true });
  };

  const tabs = useMemo(
    () => TABS.map((t) => ({ key: t.key, label: t.label, count: data?.counts?.[t.countKey] })),
    [data]
  );

  return (
    <div>
      <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">Orders</h1>

      <form
        className="mt-4 flex gap-2"
        onSubmit={(e) => { e.preventDefault(); update({ q: draft.trim(), page: 1 }); }}
      >
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-forge-400" aria-hidden />
          <TextInput
            type="search"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Order number, name or phone"
            aria-label="Search orders"
            className="pl-9"
          />
        </div>
        <Button type="submit" variant="primary">Search</Button>
      </form>

      <div className="mt-3">
        <FilterTabs tabs={tabs} active={status} onSelect={(key) => update({ status: key, page: 1 })} />
      </div>

      {error && <div className="mt-4"><ErrorNote>{error}</ErrorNote></div>}

      {loading && !data ? (
        <Loading label="Loading orders…" />
      ) : !data || data.results.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            title={search ? `Nothing found for “${search}”` : 'No orders in this view'}
            hint={search ? 'Try a different number, name or phone.' : 'Converting an accepted quote creates an order.'}
          />
        </div>
      ) : (
        <>
          <div className={`mt-4 space-y-2 ${loading ? 'opacity-60' : ''}`}>
            {data.results.map((o) => <OrderCard key={o.id} order={o} />)}
          </div>
          <Pager page={page} size={PAGE_SIZE} count={data.count} onPage={(p) => update({ page: p })} />
        </>
      )}
    </div>
  );
};
