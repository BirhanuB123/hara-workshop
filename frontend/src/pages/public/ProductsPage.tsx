import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { productsApi, extractResults } from '../../services/api';
import { Product } from '../../types';
import { useLanguageStore } from '../../store/languageStore';
import { CATALOG_PRODUCTS } from '../../data/catalogProducts';
import { MATERIALS, Material } from '../../data/catalogCategories';
import { getProductImageUrl } from '../../utils/productUtils';

const PAGE = 24;

export const ProductsPage: React.FC = () => {
  const { t, language } = useLanguageStore();
  const am = language === 'am';
  const [params, setParams] = useSearchParams();
  const [products, setProducts] = useState<Product[]>(CATALOG_PRODUCTS);
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(PAGE);

  useEffect(() => {
    productsApi.getAll({ page_size: 200 })
      .then((res) => { const list = extractResults<Product>(res.data); if (list.length) setProducts(list); })
      .catch((err) => console.warn('Using embedded catalog products:', err));
  }, []);

  // Filters live in the URL so every view can be linked: ?service=wood-works&category=chairs
  const categoryParam = (params.get('category') || '').toLowerCase();
  const serviceParam = (params.get('service') || '').toLowerCase();
  const catMatch = categoryParam
    ? MATERIALS.flatMap((m) => m.categories.map((c) => ({ m, c })))
        .find(({ c }) => c.slug === categoryParam || c.id === categoryParam || c.name.toLowerCase() === categoryParam)
    : undefined;
  const material: Material | 'all' = catMatch
    ? catMatch.m.id
    : serviceParam.includes('hybrid') || (serviceParam.includes('metal') && serviceParam.includes('wood')) ? 'hybrid'
    : serviceParam.includes('metal') ? 'metal' : serviceParam.includes('wood') ? 'wood' : 'all';
  const activeMaterial = MATERIALS.find((m) => m.id === material);
  const category = catMatch?.c;

  const select = (mat: Material | 'all', catSlug?: string) => {
    const next = new URLSearchParams();
    const m = MATERIALS.find((x) => x.id === mat);
    if (m) next.set('service', m.param);
    if (catSlug) next.set('category', catSlug);
    setParams(next, { replace: true });
    setLimit(PAGE);
  };

  const active = useMemo(() => products.filter((p) => p && p.is_active !== false), [products]);
  const inMaterial = (p: Product, m: (typeof MATERIALS)[number]) =>
    p.service_category ? p.service_category === m.group : m.categories.some((c) => p.sku?.startsWith(`${c.prefix}-`));

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return active
      .filter((p) => !activeMaterial || inMaterial(p, activeMaterial))
      .filter((p) => !category || p.sku?.startsWith(`${category.prefix}-`))
      .filter((p) => !q || [p.name, p.name_am, p.sku, p.material, p.subcategory].some((v) => v && String(v).toLowerCase().includes(q)))
      .sort((a, b) => (a.sku || '').localeCompare(b.sku || ''));
  }, [active, activeMaterial, category, query]);

  const countFor = (prefix: string) => active.filter((p) => p.sku?.startsWith(`${prefix}-`)).length;

  const tab = (on: boolean) =>
    `shrink-0 px-4 py-2 text-sm font-semibold rounded-sm border transition-colors ${on ? 'bg-forge text-white border-forge' : 'bg-white text-forge-700 border-lime-300 hover:border-forge'}`;
  const chip = (on: boolean) =>
    `shrink-0 px-3 py-1.5 text-sm rounded-sm transition-colors ${on ? 'bg-brand-red text-white' : 'text-forge-700 hover:bg-lime-300/60'}`;

  return (
    <div className="bg-lime min-h-screen">
      <header className="bg-brushed-steel text-white border-b-4 border-brand-red">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          <h1 className="text-4xl sm:text-5xl font-medium">{t('products.catalogTitle')}</h1>
        </div>
      </header>

      {/* Filters: one row of materials, one row of categories */}
      <div className="sm:sticky top-16 z-30 bg-lime/95 backdrop-blur border-b border-lime-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex gap-2 overflow-x-auto -mx-1 px-1 pb-1 sm:pb-0 sm:flex-1">
              <button className={tab(material === 'all')} onClick={() => select('all')}>{t('common.all')}</button>
              {MATERIALS.map((m) => (
                <button key={m.id} className={tab(material === m.id)} onClick={() => select(m.id)}>{am ? m.am : m.en}</button>
              ))}
            </div>
            <label className="relative sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-forge-500" />
              <input
                value={query}
                onChange={(e) => { setQuery(e.target.value); setLimit(PAGE); }}
                placeholder={t('common.searchPlaceholder')}
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-lime-300 rounded-sm focus:outline-none focus:border-forge"
              />
            </label>
          </div>
          {activeMaterial && (
            <div className="flex gap-1 overflow-x-auto -mx-1 px-1">
              <button className={chip(!category)} onClick={() => select(activeMaterial.id)}>{t('products.allCategories')}</button>
              {activeMaterial.categories.map((c) => {
                const n = countFor(c.prefix);
                if (!n) return null;
                return (
                  <button key={c.id} className={chip(category?.id === c.id)} onClick={() => select(activeMaterial.id, c.slug)}>
                    {am ? c.nameAm : c.name} <span className="opacity-60 tabular-nums">{n}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {category && (
          <p className="mb-8 max-w-2xl text-forge-700 leading-relaxed">{am ? category.descriptionAm : category.description}</p>
        )}

        {visible.length === 0 ? (
          <p className="py-24 text-center text-forge-700">{am ? 'ምንም ምርት አልተገኘም።' : 'No products match your search.'}</p>
        ) : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-9 sm:gap-x-6">
              {visible.slice(0, limit).map((p) => {
                const name = am && p.name_am ? p.name_am : p.name;
                const mat = am && p.material_am ? p.material_am : p.material;
                const price = Number(p.starting_price);
                return (
                  <Link key={p.sku || p.id} to={`/products/${p.sku || p.id}`} className="group block">
                    <div className="aspect-[4/3] overflow-hidden rounded-sm bg-lime-50">
                      <img src={getProductImageUrl(p)} alt={name} loading="lazy" decoding="async"
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                    </div>
                    <h2 className="mt-3 font-body text-base font-semibold leading-snug line-clamp-2 group-hover:text-brand-red transition-colors">{name}</h2>
                    {mat && <p className="mt-0.5 text-xs text-forge-500 line-clamp-1">{mat}</p>}
                    {price > 0 && (
                      <p className="mt-1.5 leading-tight">
                        <span className="block text-xs text-forge-500">{t('products.startingPrice')}</span>
                        <span className="text-sm font-semibold tabular-nums whitespace-nowrap">ETB {price.toLocaleString('en-US')}</span>
                      </p>
                    )}
                  </Link>
                );
              })}
            </div>
            {visible.length > limit && (
              <div className="mt-12 text-center">
                <button onClick={() => setLimit((n) => n + PAGE)} className="px-8 py-3 text-sm font-semibold border border-forge rounded-sm hover:bg-forge hover:text-white transition-colors">
                  {am ? 'ተጨማሪ አሳይ' : 'Show more'} ({visible.length - limit})
                </button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
};
