import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Phone, MapPin } from 'lucide-react';
import { productsApi, extractResults } from '../../services/api';
import { Product } from '../../types';
import { useLanguageStore } from '../../store/languageStore';
import { CATALOG_PRODUCTS } from '../../data/catalogProducts';
import { getProductImageUrl } from '../../utils/productUtils';
import { img } from '../../utils/siteImages';
import { formatETB } from '../../utils/money';

const TILES = [
  { to: '/products?service=metal-works', photo: '/images/services/service-metal-works.jpg', en: 'Metal Works', am: 'የብረት ሥራ' },
  { to: '/products?service=wood-works', photo: '/images/services/service-wood-works.jpg', en: 'Wood Works', am: 'የእንጨት ሥራ' },
  { to: '/products?service=hybrid-metal-wood', photo: '/images/services/service-hybrid-works.jpg', en: 'Metal + Wood', am: 'ብረት + እንጨት' },
];
const GROUPS = ['METAL_WORKS', 'WOOD_WORKS', 'HYBRID_METAL_WOOD'];

/** Two featured products per material, so the grid always shows the full range. */
function pickFeatured(products: Product[]): Product[] {
  const usable = products.filter((p) => p.is_active !== false && getProductImageUrl(p));
  const out: Product[] = [];
  for (const g of GROUPS) {
    const inGroup = usable.filter((p) => p.service_category === g);
    out.push(...[...inGroup.filter((p) => p.is_featured), ...inGroup.filter((p) => !p.is_featured)].slice(0, 2));
  }
  return out;
}

export const HomePage: React.FC = () => {
  const { t, language } = useLanguageStore();
  const am = language === 'am';
  const [products, setProducts] = useState<Product[]>(CATALOG_PRODUCTS);

  useEffect(() => {
    (async () => {
      try {
        const res = await productsApi.getAll({ page_size: 200 });
        const items = extractResults<Product>(res.data);
        if (items.length > 0) setProducts(items);
      } catch (err) {
        console.warn('Failed to load products from API, keeping catalog data:', err);
      }
    })();
  }, []);

  const featured = useMemo(() => pickFeatured(products), [products]);
  const steps = [1, 2, 3, 4].map((n) => ({ title: t(`home.step${n}Title`), desc: t(`home.step${n}Desc`) }));

  return (
    <div>
      {/*
        One photo, not two. This is the only frame in the library that shows the
        real workshop — the sign, metal on the left, wood on the right — so it
        does the selling on its own and halves what a phone downloads first.
      */}
      <section className="relative isolate overflow-hidden bg-forge text-white">
        <img
          src={img('/images/services/service-hero-workshop.jpg')}
          alt=""
          width={1376}
          height={774}
          /* lowercase: React 18 does not recognise the camelCase prop */
          {...{ fetchpriority: 'high' }}
          className="absolute inset-0 w-full h-full object-cover"
        />
        {/*
          Two light scrims rather than one heavy one: the vertical pass seats the
          photo, the horizontal pass darkens only the side the text sits on, so
          the welder and the workshop sign stay readable.
        */}
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-forge via-forge/55 to-forge/10" />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-forge/85 via-forge/25 to-transparent" />

        <div className="relative h-[80svh] min-h-[520px] max-h-[720px] flex items-end">
          <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-10 sm:pb-16 animate-fadeIn">
            <h1 className="max-w-3xl text-[2rem] leading-[1.12] sm:text-5xl lg:text-6xl font-medium">
              {t('home.heroHeadline')}
            </h1>
            <p className="mt-4 max-w-xl text-sm sm:text-base leading-relaxed text-forge-200 hidden sm:block">
              {t('home.heroSubtext')}
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                to="/request-quote"
                className="inline-flex items-center bg-brand-red hover:bg-brand-red-dark text-white font-semibold px-7 h-14 rounded-sm transition-colors"
              >
                {t('home.heroCtaQuote')}
              </Link>
              <Link
                to="/products"
                className="inline-flex items-center border border-white/50 hover:bg-white/10 text-white font-semibold px-7 h-14 rounded-sm transition-colors"
              >
                {t('home.heroCtaExplore')}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* The three materials */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <h2 className="max-w-2xl text-3xl sm:text-4xl font-medium">{t('home.capabilitiesTitle')}</h2>
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
          {TILES.map((tile) => (
            <Link
              key={tile.to}
              to={tile.to}
              className="group relative block aspect-[16/10] sm:aspect-[4/5] overflow-hidden rounded-sm bg-forge"
            >
              <img
                src={img(tile.photo)}
                alt=""
                loading="lazy"
                decoding="async"
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-forge/90 via-forge/15 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5 flex items-end justify-between gap-3 text-white">
                <span className="font-display text-2xl sm:text-3xl">{am ? tile.am : tile.en}</span>
                <ArrowRight className="w-6 h-6 shrink-0 transition-transform group-hover:translate-x-1" aria-hidden />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Six featured products */}
      {featured.length > 0 && (
        <section className="bg-lime-50 border-y border-lime-300">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
            <div className="flex items-end justify-between gap-4">
              <h2 className="text-3xl sm:text-4xl font-medium">{t('products.workshopProducts')}</h2>
              <Link
                to="/products"
                className="hidden sm:inline-flex items-center gap-2 h-11 text-sm font-semibold text-forge hover:text-brand-red transition-colors"
              >
                {t('home.heroCtaExplore')} <ArrowRight className="w-4 h-4" aria-hidden />
              </Link>
            </div>

            <div className="mt-10 grid grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-8 sm:gap-x-6">
              {featured.map((p) => {
                const name = am && p.name_am ? p.name_am : p.name;
                const price = Number(p.starting_price);
                return (
                  <Link key={p.id} to={`/products/${p.sku || p.id}`} className="group block">
                    <div className="aspect-[4/3] overflow-hidden rounded-sm bg-lime">
                      <img
                        src={getProductImageUrl(p)}
                        alt={name}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    </div>
                    <h3 className="mt-3 font-body text-base sm:text-lg font-semibold leading-snug line-clamp-2 group-hover:text-brand-red transition-colors">
                      {name}
                    </h3>
                    {price > 0 && (
                      <p className="mt-1.5 leading-tight">
                        <span className="block text-xs text-forge-500">{t('products.startingPrice')}</span>
                        <span className="text-sm font-semibold text-forge tabular-nums whitespace-nowrap">
                          {formatETB(price, language)}
                        </span>
                      </p>
                    )}
                  </Link>
                );
              })}
            </div>

            <Link
              to="/products"
              className="sm:hidden mt-8 inline-flex items-center gap-2 h-11 text-sm font-semibold text-forge"
            >
              {t('home.heroCtaExplore')} <ArrowRight className="w-4 h-4" aria-hidden />
            </Link>
          </div>
        </section>
      )}

      {/* The four steps */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <h2 className="max-w-2xl text-3xl sm:text-4xl font-medium">{t('home.workflowTitle')}</h2>
        <ol className="mt-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-10 border-t border-forge pt-8">
          {steps.map((s, i) => (
            <li key={i}>
              <span className="font-display text-4xl text-timber" aria-hidden>
                {i + 1}
              </span>
              <h3 className="mt-2 text-lg font-medium">{s.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-forge-700">{s.desc}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* One closing action */}
      <section className="bg-brushed-steel text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 flex flex-col md:flex-row md:items-center md:justify-between gap-8">
          <div>
            <h2 className="text-3xl sm:text-4xl font-medium">{t('common.needQuote')}</h2>
            <p className="mt-4 flex items-center gap-2 text-sm text-forge-200">
              <MapPin className="w-4 h-4 shrink-0" aria-hidden /> {t('navigation.boleLocation')}
            </p>
            <a
              href="tel:+251926629999"
              className="inline-flex items-center gap-2 h-11 text-sm text-forge-200 hover:text-white transition-colors"
            >
              <Phone className="w-4 h-4 shrink-0" aria-hidden /> {t('navigation.phone')}
            </a>
          </div>
          <Link
            to="/request-quote"
            className="self-start md:self-auto inline-flex items-center shrink-0 bg-brand-red hover:bg-brand-red-dark text-white font-semibold px-8 h-14 rounded-sm transition-colors"
          >
            {t('home.heroCtaQuote')}
          </Link>
        </div>
      </section>
    </div>
  );
};
