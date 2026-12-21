import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { adminQuotesApi, apiError } from '../../services/adminApi';
import { Button, EmptyState, ErrorNote, FilterTabs, Loading, Pager, TextInput } from '../../components/admin/ui';
import { QuoteCard } from '../../components/admin/rows';
import type { QuoteList } from '../../types/admin';

const PAGE_SIZE = 25;

/**
 * `key` goes into the URL and, except for ALL, straight into the API's `status` parameter —
 * 'open' is the backend's own shorthand for the three live statuses, and a bare status name
 * becomes an `IN` clause (backend/src/routes/admin.ts).
 */
const ALL = 'all';
const TABS = [
  { key: 'open', label: 'Open', countKey: 'open' },
  { key: 'SUBMITTED', label: 'New', countKey: 'SUBMITTED' },
  { key: 'UNDER_REVIEW', label: 'Reviewing', countKey: 'UNDER_REVIEW' },
  { key: 'PRICE_PROPOSED', label: 'Priced', countKey: 'PRICE_PROPOSED' },
  { key: 'CONVERTED_TO_ORDER', label: 'Converted', countKey: 'CONVERTED_TO_ORDER' },
  { key: ALL, label: 'All', countKey: 'all' },
];

export const AdminQuotesPage: React.FC = () => {
  // Filters live in the URL so a filtered view can be linked or reloaded intact.
  const [params, setParams] = useSearchParams();
  const status = params.get('status') ?? 'open';
  const search = params.get('q') ?? '';
  const page = Math.max(parseInt(params.get('page') ?? '1', 10) || 1, 1);

  const [draft, setDraft] = useState(search);
  const [data, setData] = useState<QuoteList | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => setDraft(search), [search]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    // ALL is a URL-only sentinel. The API has no 'all' status — it would be matched as a
    // literal and return nothing — so it is dropped from the request instead.
    adminQuotesApi
      .list({
        status: status === ALL ? undefined : status || undefined,
        q: search || undefined,
        page,
        page_size: PAGE_SIZE,
      })
      .then(({ data: res }) => { if (!cancelled) setData(res); })
      .catch((err) => { if (!cancelled) setError(apiError(err, 'Could not load quotes.')); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [status, search, page]);

  /** Any filter change resets to page 1 — staying on page 4 of a new filter is never right. */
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
      <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">Quotes</h1>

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
            placeholder="Number, name, phone, e-mail or project"
            aria-label="Search quotes"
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
        <Loading label="Loading quotes…" />
      ) : !data || data.results.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            title={search ? `Nothing found for “${search}”` : 'No quotes in this view'}
            hint={search ? 'Try a different number, name or phone.' : 'New requests from the website appear here.'}
          />
        </div>
      ) : (
        <>
          <div className={`mt-4 space-y-2 ${loading ? 'opacity-60' : ''}`}>
            {data.results.map((q) => <QuoteCard key={q.id} quote={q} />)}
          </div>
          <Pager page={page} size={PAGE_SIZE} count={data.count} onPage={(p) => update({ page: p })} />
        </>
      )}
    </div>
  );
};
