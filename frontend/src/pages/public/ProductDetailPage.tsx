import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, ChevronLeft, ChevronRight, Clock, Layers, Phone, PlusCircle, X, ZoomIn } from 'lucide-react';
import { productsApi, extractResults } from '../../services/api';
import { Product } from '../../types';
import { StatusBadge } from '../../components/common/StatusBadge';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { useLanguageStore } from '../../store/languageStore';
import { useProductOrderStore } from '../../store/productOrderStore';
import { CATALOG_PRODUCTS } from '../../data/catalogProducts';
import { getProductImageUrl, resolveProductImagePath } from '../../utils/productUtils';
import { img } from '../../utils/siteImages';

export const ProductDetailPage: React.FC = () => {
  const { serviceSlug, productSlug, id } = useParams<{ 
    serviceSlug?: string; 
    productSlug?: string; 
    id?: string;
  }>();
  const lookupKey = productSlug || id;
  const navigate = useNavigate();
  const { t, localize, language } = useLanguageStore();

  // Find initial fallback product from static catalog
  const initialFallback = React.useMemo(() => {
    if (!lookupKey) return null;
    return CATALOG_PRODUCTS.find(p => 
      p.sku?.toLowerCase() === lookupKey.toLowerCase() || 
      p.slug?.toLowerCase() === lookupKey.toLowerCase() || 
      p.id === lookupKey
    ) || null;
  }, [lookupKey]);

  const [product, setProduct] = useState<Product | null>(initialFallback);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [selectedImage, setSelectedImage] = useState<string | null>(
    initialFallback ? (initialFallback.primary_image || initialFallback.images?.[0]?.image || null) : null
  );
  const [loading, setLoading] = useState(!initialFallback);

  // Lightbox State
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  useEffect(() => {
    if (!lookupKey) return;
    if (initialFallback) {
      setProduct(initialFallback);
      setSelectedImage(initialFallback.primary_image || initialFallback.images?.[0]?.image || null);
      setLoading(false);
    } else {
      setProduct(null);
      setSelectedImage(null);
      setLoading(true);
    }

    productsApi.getById(lookupKey)
      .then((res) => {
        const prod: Product = res.data;
        const resolvedMainImg = getProductImageUrl(prod);
        prod.primary_image = resolvedMainImg;
        if (!prod.images || prod.images.length === 0) {
          prod.images = [
            {
              id: `img-${prod.sku || prod.id}`,
              image: resolvedMainImg,
              is_primary: true,
              caption: `${prod.name} (${prod.sku || ''})`
            }
          ];
        } else {
          prod.images = prod.images.map(img => ({
            ...img,
            image: resolveProductImagePath(img.image) || resolvedMainImg
          }));
        }
        setProduct(prod);
        setSelectedImage(resolvedMainImg);

        // Fetch related products from same service category
        const serviceCategoryParam = prod.service_category || (
          serviceSlug?.includes('metal') ? 'METAL_WORKS' :
          serviceSlug?.includes('wood') ? 'WOOD_WORKS' : 'HYBRID_METAL_WOOD'
        );

        productsApi.getAll({ service_category: serviceCategoryParam, page_size: 8 })
          .then((relRes) => {
            const relList: Product[] = extractResults<Product>(relRes.data);
            const filtered = relList.filter(p => p.id !== prod.id && p.sku !== prod.sku).slice(0, 4);
            if (filtered.length > 0) {
              setRelatedProducts(filtered);
            } else {
              const fallbackRel = CATALOG_PRODUCTS.filter(
                p => p.service_category === serviceCategoryParam && p.id !== prod.id && p.sku !== prod.sku
              ).slice(0, 4);
              setRelatedProducts(fallbackRel);
            }
          })
          .catch((relErr) => {
            console.error(relErr);
            const fallbackRel = CATALOG_PRODUCTS.filter(
              p => p.service_category === serviceCategoryParam && p.id !== prod.id && p.sku !== prod.sku
            ).slice(0, 4);
            setRelatedProducts(fallbackRel);
          });
      })
      .catch((err) => {
        console.warn('Failed to load live product details, checking catalog fallback:', err);
        if (initialFallback) {
          setProduct(initialFallback);
          setSelectedImage(initialFallback.primary_image || (initialFallback.images && initialFallback.images[0]?.image) || null);
          const relList = CATALOG_PRODUCTS.filter(p => 
            p.service_category === initialFallback.service_category && p.id !== initialFallback.id
          ).slice(0, 4);
          setRelatedProducts(relList);
        }
      })
      .finally(() => setLoading(false));
  }, [lookupKey, serviceSlug, initialFallback]);

  // Gallery images array
  const galleryImages = React.useMemo(() => {
    if (!product) return [];
    const list: { id: string; image: string; caption?: string }[] = [];
    if (product.images && product.images.length > 0) {
      product.images.forEach((img) => list.push({ id: img.id, image: img.image, caption: img.caption }));
    } else if (product.primary_image) {
      list.push({ id: 'primary', image: product.primary_image, caption: product.name });
    }
    return list;
  }, [product]);

  // Lightbox Keyboard Navigation
  useEffect(() => {
    if (!isLightboxOpen || galleryImages.length === 0) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsLightboxOpen(false);
      } else if (e.key === 'ArrowRight') {
        setLightboxIndex((prev) => (prev + 1) % galleryImages.length);
      } else if (e.key === 'ArrowLeft') {
        setLightboxIndex((prev) => (prev - 1 + galleryImages.length) % galleryImages.length);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isLightboxOpen, galleryImages]);

  const openLightbox = (index: number) => {
    setLightboxIndex(index);
    setIsLightboxOpen(true);
  };

  const handleRequestQuote = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!product) return;

    const serviceName = product.service_category_display || 
      (product.service_category === 'METAL_WORKS' ? 'Metal Works' :
       product.service_category === 'WOOD_WORKS' ? 'Wood Works' : 'Hybrid Metal + Wood Construction');

    const params = new URLSearchParams();
    if (product.id) params.set('productId', String(product.id));
    if (product.sku) params.set('sku', product.sku);
    if (product.name) params.set('name', product.name);
    if (serviceName) params.set('service', serviceName);
    if (product.material) params.set('material', product.material);
    if (product.primary_image) params.set('image', product.primary_image);

    useProductOrderStore.getState().setSelectedProduct(product);
    navigate(`/request-quote?${params.toString()}`, { state: { product } });
  };

  if (loading) return <LoadingSpinner text={t('common.loading')} />;

  if (!product) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-24 text-center">
        <h2 className="text-2xl sm:text-3xl font-medium">{t('products.productNotFound')}</h2>
        <p className="mt-3 text-forge-700 leading-relaxed">{t('products.productNotFoundDesc')}</p>
        <Link
          to="/products"
          className="mt-8 inline-flex items-center gap-2 h-12 px-6 bg-brand-red text-white text-sm font-semibold rounded-sm hover:bg-brand-red-dark transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden /> {t('navigation.products')}
        </Link>
      </div>
    );
  }

  // Determine service slug for breadcrumbs
  const currentServiceSlug = serviceSlug || (
    product.service_category === 'METAL_WORKS' ? 'metal-works' :
    product.service_category === 'WOOD_WORKS' ? 'wood-works' : 'hybrid-metal-wood'
  );

  const serviceTitle = language === 'am'
    ? (product.service_category === 'METAL_WORKS' ? 'የብረት ስራዎች' :
       product.service_category === 'WOOD_WORKS' ? 'የእንጨት ስራዎች' : 'ቅይጥ የብረት + እንጨት ስራዎች')
    : (product.service_category_display || (
       product.service_category === 'METAL_WORKS' ? 'Metal Works' :
       product.service_category === 'WOOD_WORKS' ? 'Wood Works' : 'Hybrid Metal + Wood Construction'
      ));

  const subcategoryDisplay = (language === 'am' && product.subcategory_am)
    ? product.subcategory_am
    : (product.subcategory || product.product_type);

  const prodName = localize(product, 'name');
  const prodDesc = localize(product, 'description');
  const prodShortDesc = localize(product, 'short_description') || prodDesc;
  const prodMaterial = localize(product, 'material');

  const heroImage = selectedImage || getProductImageUrl(product);
  const price = Number(product.starting_price);
  const dims = product.dimensions_length || product.dimensions_width || product.dimensions_height
    ? `${product.dimensions_length || '-'} × ${product.dimensions_width || '-'} × ${product.dimensions_height || '-'} ${product.dimensions_unit || ''}`.trim()
    : null;
  const specs: [string, string][] = ([
    [t('quote.serviceCategory'), serviceTitle],
    [t('products.subcategory'), subcategoryDisplay || ''],
    [t('products.primaryMaterial'), prodMaterial || ''],
    [t('products.woodMaterials'), product.wood_materials || ''],
    [t('products.metalMaterials'), product.metal_materials || ''],
    [t('products.dimensionsLWH'), dims || t('products.customMadeToMeasure')],
    [t('products.finishCoating'), product.finish_options || ''],
    [t('products.productionTime'), product.estimated_production_time || ''],
    [t('products.sku'), product.sku || ''],
  ] as [string, string][]).filter(([, v]) => v);
  const openActive = () => openLightbox(Math.max(0, galleryImages.findIndex((g) => g.image === selectedImage)));
  const summary = 'cursor-pointer select-none py-4 text-base font-semibold flex items-center justify-between';

  return (
    <div className="bg-lime min-h-screen text-left text-forge pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <Link to={`/products?service=${currentServiceSlug}`} className="inline-flex items-center gap-1.5 h-11 text-sm text-forge-700 hover:text-brand-red transition-colors">
          <ArrowLeft className="w-4 h-4" aria-hidden /> {t('navigation.products')}{subcategoryDisplay ? ` / ${subcategoryDisplay}` : ''}
        </Link>
      </div>

      {/* Photo + the essentials */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-14 items-start">
        <div className="space-y-3">
          <button type="button" onClick={openActive} aria-label={t('products.expandLightbox')}
            className="group relative block w-full aspect-[4/3] overflow-hidden rounded-sm bg-lime-50 cursor-zoom-in">
            {heroImage ? (
              <img src={heroImage} alt={prodName} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                onError={(e) => { (e.target as HTMLImageElement).src = img('/hara-official-logo.png'); }} />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-forge-500"><Layers className="w-14 h-14" /></div>
            )}
            <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 bg-white/90 px-2.5 py-1.5 rounded-sm text-xs text-forge opacity-0 group-hover:opacity-100 transition-opacity">
              <ZoomIn className="w-3.5 h-3.5" /> {t('products.expandLightbox')}
            </span>
          </button>
          {galleryImages.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {galleryImages.map((g, idx) => {
                const on = selectedImage === g.image;
                return (
                  <button key={g.id || idx} type="button" onClick={() => setSelectedImage(g.image)}
                    aria-current={on ? 'true' : undefined}
                    aria-label={`${language === 'am' ? 'ምስል' : 'Image'} ${idx + 1}`}
                    className={`w-16 h-16 shrink-0 overflow-hidden rounded-sm border-2 transition-colors ${on ? 'border-forge' : 'border-transparent opacity-70 hover:opacity-100'}`}>
                    <img src={g.image} alt="" className="w-full h-full object-cover" />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <span className="font-semibold text-timber">{subcategoryDisplay || serviceTitle}</span>
              <StatusBadge status={product.stock_status} />
            </div>
            <h1 className="mt-2 text-3xl sm:text-4xl font-medium leading-tight">{prodName}</h1>
            {prodShortDesc && <p className="mt-4 text-forge-700 leading-relaxed">{prodShortDesc}</p>}
          </div>

          <div className="flex flex-wrap items-end gap-x-10 gap-y-4 py-5 border-y border-lime-300">
            <div>
              <span className="block text-xs text-forge-500">{t('products.startingPrice')}</span>
              {/* "ETB 28,000", matching every other price on the site. */}
              <span className="text-3xl font-medium tabular-nums">
                {price > 0 ? `ETB ${price.toLocaleString('en-US')}` : t('products.bySpecification')}
              </span>
              {price > 0 && <span className="block text-xs text-forge-500">{language === 'am' ? `ለ${product.unit || 'አንድ'}` : `per ${product.unit || 'unit'}`}</span>}
            </div>
            {product.estimated_production_time && (
              <div>
                <span className="block text-xs text-forge-500">{t('products.leadTime')}</span>
                <span className="inline-flex items-center gap-1.5 font-semibold"><Clock className="w-4 h-4 text-forge-500" aria-hidden /> {product.estimated_production_time}</span>
              </div>
            )}
          </div>

          <ul className="space-y-2 text-sm text-forge-700">
            {['bespokePoint', 'installPoint'].map((k) => (
              <li key={k} className="flex items-start gap-2"><CheckCircle2 className="w-4 h-4 mt-0.5 text-timber shrink-0" /> {t(`products.${k}`)}</li>
            ))}
          </ul>

          <div className="flex flex-col sm:flex-row gap-3">
            <button onClick={handleRequestQuote} className="inline-flex items-center justify-center gap-2 px-7 h-14 bg-brand-red hover:bg-brand-red-dark text-white font-semibold rounded-sm transition-colors">
              <PlusCircle className="w-5 h-5" aria-hidden /> {t('products.requestQuoteProduct')}
            </button>
            <a href="tel:+251926629999" className="inline-flex items-center justify-center gap-2 px-7 h-14 border border-forge-400 hover:border-forge font-semibold rounded-sm transition-colors">
              <Phone className="w-4 h-4" aria-hidden /> {t('common.callWorkshop')}
            </a>
          </div>
        </div>
      </section>

      {/* Details, collapsed by default */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Held to a readable measure, but aligned to the page grid rather than floated centre. */}
        <div className="max-w-3xl">
          {prodDesc && prodDesc !== prodShortDesc && <p className="mb-6 text-forge-700 leading-relaxed">{prodDesc}</p>}
          <div className="divide-y divide-lime-300 border-y border-lime-300">
          <details open className="group">
            <summary className={summary}>{t('products.specsTitle')}<span className="text-forge-500 text-xl leading-none transition-transform group-open:rotate-45">+</span></summary>
            <dl className="pb-4 text-sm divide-y divide-lime-300/70">
              {specs.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-6 py-2.5"><dt className="text-forge-500">{k}</dt><dd className="font-medium text-right">{v}</dd></div>
              ))}
            </dl>
          </details>
          <details className="group">
            <summary className={summary}>{t('products.customizationTitle')}<span className="text-forge-500 text-xl leading-none transition-transform group-open:rotate-45">+</span></summary>
            <div className="pb-4 text-sm text-forge-700 space-y-2 leading-relaxed">
              {product.customization_options ? <p>{product.customization_options}</p> : <p>{t('products.yesCustom')}</p>}
              {product.finish_options && <p><span className="font-semibold text-forge">{t('products.colorPalette')}: </span>{product.finish_options}</p>}
            </div>
          </details>
          <details className="group">
            <summary className={summary}>{t('products.applicationsTitle')}<span className="text-forge-500 text-xl leading-none transition-transform group-open:rotate-45">+</span></summary>
            <div className="pb-4 text-sm text-forge-700 space-y-2 leading-relaxed">
              <ul className="grid sm:grid-cols-2 gap-x-6 gap-y-1">
                {['resVillas', 'commOffices', 'hospDining', 'indPublic'].map((k) => <li key={k}>• {t(`products.${k}`)}</li>)}
              </ul>
              {product.applications && <p>{product.applications}</p>}
            </div>
          </details>
          </div>
        </div>
      </section>

      {/* Related */}
      {relatedProducts.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12">
          <h2 className="text-2xl sm:text-3xl font-medium">{t('products.moreFromCategory')}</h2>
          <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-8 sm:gap-x-6">
            {relatedProducts.map((rel) => {
              const rp = Number(rel.starting_price);
              return (
                <Link key={rel.sku || rel.id} to={`/products/${rel.sku || rel.id}`} className="group block">
                  <div className="aspect-[4/3] overflow-hidden rounded-sm bg-lime-50">
                    <img src={getProductImageUrl(rel)} alt={localize(rel, 'name')} loading="lazy" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                  </div>
                  <h3 className="mt-3 font-body text-base font-semibold leading-snug line-clamp-2 min-h-[2.75rem] group-hover:text-brand-red transition-colors">{localize(rel, 'name')}</h3>
                  {rp > 0 && <p className="mt-1 text-sm font-semibold tabular-nums">ETB {rp.toLocaleString('en-US')}</p>}
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* 2. LIGHTBOX / FULLSCREEN VIEWER MODAL */}
      {isLightboxOpen && galleryImages[lightboxIndex] && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={prodName}
          onClick={() => setIsLightboxOpen(false)}
          className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex flex-col items-center justify-between p-4 sm:p-6 animate-fadeIn"
        >
          {/* Top Bar */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-6xl flex items-center justify-between gap-4 text-sm text-forge-200 py-2 border-b border-forge-700"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-semibold text-white truncate">{prodName}</span>
              <span aria-hidden>•</span>
              <span className="tabular-nums shrink-0">
                {language === 'am' ? `ምስል ${lightboxIndex + 1} ከ ${galleryImages.length}` : `Image ${lightboxIndex + 1} of ${galleryImages.length}`}
              </span>
            </div>
            
            <button
              type="button"
              onClick={() => setIsLightboxOpen(false)}
              className="w-11 h-11 shrink-0 inline-flex items-center justify-center bg-forge-800 hover:bg-forge-700 text-white rounded-sm border border-forge-600 transition-colors"
              title={t('common.close')}
              aria-label={t('common.close')}
            >
              <X className="w-5 h-5" aria-hidden />
            </button>
          </div>

          {/* Main Image */}
          <div className="relative w-full max-w-5xl flex-1 flex items-center justify-center my-4 overflow-hidden">
            <img
              onClick={(e) => e.stopPropagation()}
              src={galleryImages[lightboxIndex].image}
              alt={galleryImages[lightboxIndex].caption || prodName}
              className="max-h-[75vh] max-w-full object-contain rounded-sm shadow-2xl transition-all"
            />

            {galleryImages.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxIndex((prev) => (prev - 1 + galleryImages.length) % galleryImages.length);
                  }}
                  className="absolute left-2 sm:left-4 w-12 h-12 inline-flex items-center justify-center bg-forge-900/85 hover:bg-forge-800 text-white rounded-sm backdrop-blur-md border border-forge-600 transition-colors"
                  title={t('common.previous')}
                  aria-label={t('common.previous')}
                >
                  <ChevronLeft className="w-6 h-6" aria-hidden />
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxIndex((prev) => (prev + 1) % galleryImages.length);
                  }}
                  className="absolute right-2 sm:right-4 w-12 h-12 inline-flex items-center justify-center bg-forge-900/85 hover:bg-forge-800 text-white rounded-sm backdrop-blur-md border border-forge-600 transition-colors"
                  title={t('common.next')}
                  aria-label={t('common.next')}
                >
                  <ChevronRight className="w-6 h-6" aria-hidden />
                </button>
              </>
            )}
          </div>

          {/* Caption & Controls Footer */}
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-3xl text-center py-2">
            <p className="text-sm font-semibold text-white">
              {galleryImages[lightboxIndex].caption || prodName}
            </p>
            <p className="text-xs text-forge-300 mt-1">
              {t('products.lightboxNavHint')}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
