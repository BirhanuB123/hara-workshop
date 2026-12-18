import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Phone } from 'lucide-react';
import { servicesApi, productsApi, extractResults } from '../../services/api';
import { Service, Product } from '../../types';
import { useLanguageStore } from '../../store/languageStore';
import { getServiceImageUrl } from '../../utils/productUtils';
import { img } from '../../utils/siteImages';

/**
 * Fallback photography for the three services, used when the API has no image
 * (or returns one that fails to load).
 */
const SERVICE_PHOTOS: Record<string, string> = {
  'Metal Works': img('/images/services/service-metal-works.jpg'),
  'Wood Works': img('/images/services/service-wood-works.jpg'),
  'Hybrid Metal + Wood Construction': img('/images/services/service-hybrid-works.jpg'),
};

export const getServiceSlug = (titleOrSlug: string): string => {
  const s = (titleOrSlug || '').toLowerCase();
  if (
    s.includes('hybrid') ||
    s.includes('ቅይጥ') ||
    (s.includes('metal') && s.includes('wood')) ||
    (s.includes('ብረት') && s.includes('እንጨት'))
  ) {
    return 'hybrid-metal-wood';
  }
  if (s.includes('metal') || s.includes('ብረት')) {
    return 'metal-works';
  }
  if (s.includes('wood') || s.includes('እንጨት')) {
    return 'wood-works';
  }
  return s.replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
};

// Target list of ONLY the 3 allowed services in exact requested order
const ALLOWED_SERVICES = [
  'Metal Works',
  'Wood Works',
  'Hybrid Metal + Wood Construction'
];

export const ServicesPage: React.FC = () => {
  const { t, language, localize } = useLanguageStore();
  const [services, setServices] = useState<Service[]>([]);
  const [productCounts, setProductCounts] = useState<Record<string, number>>({
    METAL_WORKS: 15,
    WOOD_WORKS: 50,
    HYBRID_METAL_WOOD: 25
  });

  useEffect(() => {
    // Load products count per category
    productsApi.getAll({ page_size: 200 })
      .then(res => {
        const prods = extractResults<Product>(res.data);
        const counts: Record<string, number> = {
          METAL_WORKS: 0,
          WOOD_WORKS: 0,
          HYBRID_METAL_WOOD: 0
        };
        prods.forEach((p: any) => {
          const cat = p.service_category || (
            p.category_name?.toLowerCase().includes('metal') ? 'METAL_WORKS' :
            p.category_name?.toLowerCase().includes('wood') ? 'WOOD_WORKS' : 'HYBRID_METAL_WOOD'
          );
          counts[cat] = (counts[cat] || 0) + 1;
        });
        if (counts.METAL_WORKS > 0 || counts.WOOD_WORKS > 0 || counts.HYBRID_METAL_WOOD > 0) {
          setProductCounts(counts);
        }
      })
      .catch(console.error);

    servicesApi.getAll()
      .then(res => {
        const rawServices: Service[] = extractResults<Service>(res.data);
        const filtered = rawServices.filter(s => ALLOWED_SERVICES.includes(s.title));

        const ordered = ALLOWED_SERVICES.map(title => {
          const match = filtered.find(s => s.title === title);
          const slug = getServiceSlug(match?.slug || title);
          const amharicTitle = title === 'Metal Works'
            ? 'የብረት ስራዎች'
            : title === 'Wood Works'
            ? 'የእንጨት ስራዎች'
            : 'ቅይጥ የብረት + እንጨት ስራዎች';

          if (match) {
            const verifiedImage = getServiceImageUrl(match);
            return {
              ...match,
              image: verifiedImage,
              primary_image: verifiedImage,
              title_am: amharicTitle,
              short_description_am: match.short_description_am,
              full_description_am: match.full_description_am,
              slug: slug
            };
          }
          return {
            id: slug,
            title: title,
            title_am: amharicTitle,
            category: title,
            category_name: title,
            slug: slug,
            short_description: title === 'Metal Works'
              ? 'Heavy-duty structural steel fabrication, architectural frameworks, and precision welding.'
              : title === 'Wood Works'
              ? 'Bespoke solid hardwood furniture, architectural cabinetry, and luxury timber craftsmanship.'
              : 'Architectural fusion combining structural matte-black steel frameworks with warm, rich solid hardwood.',
            short_description_am: title === 'Metal Works'
              ? 'የከባድ ብረት መዋቅራዊ ስራዎች፣ አርክቴክቸራል ማዕቀፎች እና ጥራት ያለው ብየዳ።'
              : title === 'Wood Works'
              ? 'የተመረጡ ጠንካራ የእንጨት እቃዎች፣ ዘመናዊ ካቢኔቶች እና የእጅ ጥበብ ውጤቶች።'
              : 'የጠቆረ ጠንካራ ብረት እና የተፈጥሮ ደረቅ እንጨትን ያጣመረ ውብ አርክቴክቸራል ግንባታ።',
            full_description: title === 'Metal Works'
              ? 'Comprehensive industrial metal fabrication engineered with thick-gauge structural steel, anti-corrosive powder coating, and precision laser cutting.'
              : title === 'Wood Works'
              ? 'Master carpentry utilizing seasoned Ethiopian and imported hardwoods with durable satin finishes.'
              : 'Our flagship engineering specialty marrying industrial steel structural integrity with the timeless warmth of natural timber.',
            full_description_am: title === 'Metal Works'
              ? 'ጥራት ባለው ብረት፣ በዱቄት ቀለም እና በሌዘር መቁረጫ የሚመረቱ ሁሉን አቀፍ የብረት ስራዎች።'
              : title === 'Wood Works'
              ? 'የደረቁ የሀገር ውስጥ እና የውጭ እንጨቶችን በመጠቀም በጥንቃቄ የተሰሩ ውብ የእንጨት እቃዎች።'
              : 'የብረት ጥንካሬን ከተፈጥሮ እንጨት ውበት ጋር በማዋሃድ የተዘጋጀ ልዩ አርክቴክቸራል መፍትሄ።',
            starting_price: title === 'Metal Works' ? 35000 : title === 'Wood Works' ? 45000 : 95000,
            price_unit: 'per project',
            turnaround_time: title === 'Hybrid Metal + Wood Construction' ? '2-3 weeks' : '1-2 weeks',
            is_active: true,
            image: SERVICE_PHOTOS[title],
          } as Service;
        });

        setServices(ordered);
      })
      .catch((err) => {
        console.error('Failed to fetch services:', err);
        const fallback = ALLOWED_SERVICES.map(title => {
          const slug = getServiceSlug(title);
          const amharicTitle = title === 'Metal Works'
            ? 'የብረት ስራዎች'
            : title === 'Wood Works'
            ? 'የእንጨት ስራዎች'
            : 'ቅይጥ የብረት + እንጨት ስራዎች';

          return {
            id: slug,
            title: title,
            title_am: amharicTitle,
            category: title,
            category_name: title,
            slug: slug,
            short_description: title,
            full_description: title,
            starting_price: title === 'Metal Works' ? 35000 : title === 'Wood Works' ? 45000 : 95000,
            price_unit: 'per project',
            turnaround_time: '1-2 weeks',
            is_active: true,
            image: SERVICE_PHOTOS[title],
            created_at: new Date().toISOString(),
          } as Service;
        });
        setServices(fallback);
      });
  }, []);

  const unitLabel = t('navigation.products').toLowerCase();

  return (
    <div className="min-h-screen bg-lime text-forge">
      <header className="bg-brushed-steel text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <h1 className="max-w-3xl text-3xl sm:text-5xl font-medium">{t('home.capabilitiesTitle')}</h1>
          <p className="mt-3 max-w-2xl text-sm sm:text-base text-forge-200 leading-relaxed">
            {t('home.capabilitiesSubtitle')}
          </p>
        </div>
      </header>

      {/* Three big cards */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-20">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
          {services.map((service) => {
            const serviceSlug = getServiceSlug(service.slug || service.title);
            const displayTitle = localize(service, 'title');
            const displayDesc = localize(service, 'short_description') || localize(service, 'full_description');
            const countNum = service.title === 'Metal Works'
              ? (productCounts['METAL_WORKS'] || 15)
              : service.title === 'Wood Works'
              ? (productCounts['WOOD_WORKS'] || 50)
              : (productCounts['HYBRID_METAL_WOOD'] || 25);

            return (
              <Link key={service.id || serviceSlug} to={`/services/${serviceSlug}`} className="group block">
                <div className="relative aspect-[4/3] md:aspect-[4/5] overflow-hidden rounded-sm bg-forge">
                  <img
                    src={getServiceImageUrl(service)}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      const fallback = SERVICE_PHOTOS[service.title] || getServiceImageUrl(service.title);
                      if (fallback && target.src !== fallback) target.src = fallback;
                    }}
                  />
                  <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-forge/90 via-forge/20 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6 text-white">
                    <h2 className="text-2xl sm:text-3xl font-medium">{displayTitle}</h2>
                    {displayDesc && displayDesc !== displayTitle && (
                      <p className="mt-2 text-sm leading-relaxed text-forge-200 line-clamp-2">{displayDesc}</p>
                    )}
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between gap-3 text-sm">
                  <span className="text-forge-700 tabular-nums">{countNum} {unitLabel}</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-forge group-hover:text-brand-red transition-colors">
                    {t('products.viewDetails')}
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" aria-hidden />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* One closing action */}
      <section className="bg-brushed-steel text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 flex flex-col md:flex-row md:items-center md:justify-between gap-8">
          <div className="max-w-xl">
            <h2 className="text-3xl sm:text-4xl font-medium">{t('services.consultationBannerTitle')}</h2>
            <p className="mt-3 text-sm leading-relaxed text-forge-200">{t('services.consultationBannerDesc')}</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            <Link
              to="/request-quote"
              className="inline-flex items-center justify-center gap-2 bg-brand-red hover:bg-brand-red-dark text-white font-semibold px-8 h-14 rounded-sm transition-colors"
            >
              {t('common.requestQuote')} <ArrowRight className="w-4 h-4" aria-hidden />
            </Link>
            <a
              href="tel:+251926629999"
              className="inline-flex items-center justify-center gap-2 border border-white/50 hover:bg-white/10 text-white font-semibold px-8 h-14 rounded-sm transition-colors"
            >
              <Phone className="w-4 h-4" aria-hidden /> {t('navigation.phone')}
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};
