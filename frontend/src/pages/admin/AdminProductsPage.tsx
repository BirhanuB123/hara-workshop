import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ImageOff, Plus, Search } from 'lucide-react';
import { adminProductsApi, apiError } from '../../services/adminApi';
import {
  Button, EmptyState, ErrorNote, FilterTabs, Loading, Pager, TextInput, etb,
} from '../../components/admin/ui';
import { Select } from '../../components/admin/form';
import type { ProductList, ProductOptions, ProductRow } from '../../types/admin';

const PAGE_SIZE = 24;

const TABS = [
  { key: 'active', label: 'On the site', countKey: 'active' as const },
  { key: 'hidden', label: 'Hidden', countKey: 'hidden' as const },
  { key: 'all', label: 'All', countKey: 'all' as const },
];

const ProductCard: React.FC<{ product: ProductRow }> = ({ product }) => (
  <Link
    to={`/admin/products/${encodeURIComponent(product.sku)}`}
    className="flex gap-3 bg-white border border-lime-300 rounded-sm p-3 hover:border-forge transition-colors"
  >
    <div className="w-16 h-16 shrink-0 bg-lime-100 border border-lime-300 rounded-sm overflow-hidden flex items-center justify-center">
      {product.primary_image ? (
        <img src={product.primary_image} alt="" className="w-full h-full object-cover" loading="lazy" />
      ) : (
        <ImageOff className="w-5 h-5 text-forge-400" aria-label="No photo" />
      )}
    </div>

    <div className="min-w-0 flex-1">
      <p className="font-semibold text-[15px] truncate">{product.name}</p>
      <p className="text-xs text-forge-500 truncate">
        {product.sku}
        {product.subcategory && <span> · {product.subcategory}</span>}
      </p>
      <p className="mt-1 text-sm font-semibold tabular-nums">
        {Number(product.starting_price ?? 0) > 0 ? etb(product.starting_price) : 'No price'}
        {product.unit && <span className="font-normal text-forge-500"> / {product.unit}</span>}
      </p>
    </div>

    <div className="shrink-0 text-right text-xs text-forge-500 space-y-1">
      {!product.is_active && <span className="block font-semibold text-brand-red">Hidden</span>}
      {product.is_featured && <span className="block">Featured</span>}
      <span className="block">{product.image_count} photo{product.image_count === 1 ? '' : 's'}</span>
      {product.image_count === 0 && <span className="block font-semibold text-brand-red">needs a photo</span>}
    </div>
  </Link>
);

export const AdminProductsPage: React.FC = () => {
  const [params, setParams] = useSearchParams();
  const visibility = params.get('visibility') ?? 'active';
  const search = params.get('q') ?? '';
  const serviceCategory = params.get('service_category') ?? '';
  const page = Math.max(parseInt(params.get('page') ?? '1', 10) || 1, 1);

  const [draft, setDraft] = useState(search);
  const [data, setData] = useState<ProductList | null>(null);
  const [options, setOptions] = useState<ProductOptions | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => setDraft(search), [search]);

  // Options never change between renders of this screen, so they are fetched once.
  useEffect(() => {
    adminProductsApi.options().then(({ data: res }) => setOptions(res)).catch(() => undefined);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    adminProductsApi
      .list({
        visibility: visibility === 'all' ? '' : (visibility as 'active' | 'hidden'),
        q: search || undefined,
        service_category: serviceCategory || undefined,
        page,
        page_size: PAGE_SIZE,
      })
      .then(({ data: res }) => { if (!cancelled) setData(res); })
      .catch((err) => { if (!cancelled) setError(apiError(err, 'Could not load products.')); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [visibility, search, serviceCategory, page]);

  const update = (next: { visibility?: string; q?: string; service_category?: string; page?: number }) => {
    const merged = new URLSearchParams();
    const v = next.visibility ?? visibility;
    const q = next.q ?? search;
    const sc = next.service_category ?? serviceCategory;
    if (v) merged.set('visibility', v);
    if (q) merged.set('q', q);
    if (sc) merged.set('service_category', sc);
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
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">Products</h1>
        <Link
          to="/admin/products/new"
          className="inline-flex items-center justify-center gap-2 h-11 px-4 text-sm font-semibold rounded-sm border bg-brand-red hover:bg-brand-red-dark text-white border-brand-red transition-colors"
        >
          <Plus className="w-4 h-4" aria-hidden /> New
        </Link>
      </div>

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
            placeholder="Name, SKU, material or category"
            aria-label="Search products"
            className="pl-9"
          />
        </div>
        <Button type="submit" variant="primary">Search</Button>
      </form>

      <div className="mt-3 flex flex-col sm:flex-row sm:items-end gap-3">
        <div className="flex-1 min-w-0">
          <FilterTabs tabs={tabs} active={visibility} onSelect={(key) => update({ visibility: key, page: 1 })} />
        </div>
        {options && (
          <div className="sm:w-56 shrink-0">
            <Select
              id="filter-service-category"
              label="Material group"
              value={serviceCategory}
              onChange={(e) => update({ service_category: e.target.value, page: 1 })}
            >
              <option value="">All groups</option>
              {options.service_categories.map((sc) => (
                <option key={sc.value} value={sc.value}>{sc.label}</option>
              ))}
            </Select>
          </div>
        )}
      </div>

      {error && <div className="mt-4"><ErrorNote>{error}</ErrorNote></div>}

      {loading && !data ? (
        <Loading label="Loading products…" />
      ) : !data || data.results.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            title={search ? `Nothing found for “${search}”` : 'No products in this view'}
            hint={search ? 'Try a different name or SKU.' : 'Use New to add the first one.'}
          />
        </div>
      ) : (
        <>
          <div className={`mt-4 grid grid-cols-1 lg:grid-cols-2 gap-2 ${loading ? 'opacity-60' : ''}`}>
            {data.results.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
          <Pager page={page} size={PAGE_SIZE} count={data.count} onPage={(p) => update({ page: p })} />
        </>
      )}
    </div>
  );
};
