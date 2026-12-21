import React, { useEffect, useState, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, ChevronLeft, ChevronRight, Clock, X } from 'lucide-react';
import { servicesApi, productsApi, extractResults } from '../../services/api';
import { Service, Product } from '../../types';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { useLanguageStore } from '../../store/languageStore';
import { CATALOG_PRODUCTS } from '../../data/catalogProducts';
import { getProductImageUrl, getServiceImageUrl, resolveProductImagePath } from '../../utils/productUtils';
import { useProductOrderStore } from '../../store/productOrderStore';
import { img } from '../../utils/siteImages';
import { formatETB } from '../../utils/money';

export interface CategoryCardDef {
  name: string;
  nameAm: string;
  slug: string;
  coverImage: string;
  description: string;
  descriptionAm: string;
  productCount: number;
  skuPrefix: string;
}

export const APPROVED_SERVICE_CATEGORIES: Record<string, CategoryCardDef[]> = {
  'wood-works': [
    {
      name: 'Chairs',
      nameAm: 'ወንበሮች',
      slug: 'chairs',
      coverImage: img('/images/categories/cover-chairs.jpg'),
      description: 'Handcrafted solid wood dining, lounge, and accent chairs built with precision joinery.',
      descriptionAm: 'በጥንቃቄ የእንጨት መገጣጠሚያ የተሰሩ ጠንካራ የእንጨት የመመገቢያ፣ የሳሎን እና ልዩ ወንበሮች።',
      productCount: 5,
      skuPrefix: 'CHR',
    },
    {
      name: 'Tables',
      nameAm: 'ጠረጴዛዎች',
      slug: 'tables',
      coverImage: img('/images/categories/cover-tables.jpg'),
      description: 'Custom solid timber dining, coffee, and conference tables crafted from seasoned hardwoods.',
      descriptionAm: 'ከደረቀ ጠንካራ እንጨት የተሰሩ የመመገቢያ፣ የቡና እና የስብሰባ ጠረጴዛዎች።',
      productCount: 5,
      skuPrefix: 'TBL',
    },
    {
      name: 'Beds',
      nameAm: 'አልጋዎች',
      slug: 'beds',
      coverImage: img('/images/categories/cover-beds.jpg'),
      description: 'Modern timber platform beds, floating bedframes, and bespoke master bedroom suites.',
      descriptionAm: 'ዘመናዊ የእንጨት ፕላትፎርም አልጋዎች፣ ተንሳፋፊ አልጋዎች እና ምቹ የመኝታ ክፍሎች።',
      productCount: 5,
      skuPrefix: 'BED',
    },
    {
      name: 'Wardrobes',
      nameAm: 'ቁም ሳጥኖች',
      slug: 'wardrobes',
      coverImage: img('/images/categories/cover-wardrobes.jpg'),
      description: 'Full-height solid wood wardrobes, built-in closets, and modular timber armoires.',
      descriptionAm: 'ሙሉ ቁመት ያላቸው ጠንካራ የእንጨት ቁም ሳጥኖች እና የልብስ ማስቀመጫዎች።',
      productCount: 5,
      skuPrefix: 'WRD',
    },
    {
      name: 'Wooden Doors',
      nameAm: 'የእንጨት በሮች',
      slug: 'wooden-doors',
      coverImage: img('/images/categories/cover-wooden-doors.jpg'),
      description: 'Bespoke solid hardwood entrance and interior doors engineered for security and timeless elegance.',
      descriptionAm: 'ለደህንነት እና ለዘላቂ ውበት በጥራት የተሰሩ ጠንካራ የእንጨት ዋና መግቢያ እና የውስጥ በሮች።',
      productCount: 5,
      skuPrefix: 'WDR',
    },
    {
      name: 'Wooden Kitchens',
      nameAm: 'የእንጨት ማብሰያ ክፍሎች (ኪችን)',
      slug: 'wooden-kitchens',
      coverImage: img('/images/categories/cover-wooden-kitchens.jpg'),
      description: 'Complete custom solid timber kitchen suites, cabinet sets, and architectural pantry installations.',
      descriptionAm: 'ሙሉ የእንጨት ኪችን ካቢኔቶች እና ዘመናዊ የማብሰያ ክፍል እቃዎች።',
      productCount: 5,
      skuPrefix: 'WKT',
    },
    {
      name: 'Office Desks',
      nameAm: 'የቢሮ ጠረጴዛዎች',
      slug: 'office-desks',
      coverImage: img('/images/categories/cover-office-desks.jpg'),
      description: 'Executive solid wood desks, study workstations, and computer desks tailored for productivity.',
      descriptionAm: 'የስራ መሪ ቢሮ ጠረጴዛዎች፣ የጥናት እና የኮምፒውተር ጠረጴዛዎች።',
      productCount: 5,
      skuPrefix: 'ODS',
    },
    {
      name: 'TV Stands',
      nameAm: 'የቲቪ ማስቀመጫዎች',
      slug: 'tv-stands',
      coverImage: img('/images/categories/cover-tv-stands.jpg'),
      description: 'Contemporary solid wood entertainment centers, media credenzas, and lowline TV consoles.',
      descriptionAm: 'ዘመናዊ የእንጨት ቲቪ ማስቀመጫዎች እና የሚዲያ ኮንሶሎች።',
      productCount: 5,
      skuPrefix: 'TVS',
    },
    {
      name: 'Wooden Cabinets',
      nameAm: 'የእንጨት ካቢኔቶች',
      slug: 'wooden-cabinets',
      coverImage: img('/images/categories/cover-wooden-cabinets.jpg'),
      description: 'Handcrafted timber credenzas, dining sideboards, storage units, and accent display cabinets.',
      descriptionAm: 'በእጅ የተሰሩ የእንጨት ካቢኔቶች፣ ሳይድቦርዶች እና የእቃዎች ማስቀመጫዎች።',
      productCount: 5,
      skuPrefix: 'WCB',
    },
    {
      name: 'Other Wood Products',
      nameAm: 'ሌሎች የእንጨት ውጤቶች',
      slug: 'other-wood-products',
      coverImage: img('/images/categories/cover-other-wood-products.jpg'),
      description: 'Custom architectural wood wall cladding, floating shelves, divider screens, and bespoke woodwork.',
      descriptionAm: 'የእንጨት ግድግዳ ማሸፈኛዎች፣ ተንሳፋፊ መደርደሪያዎች፣ ክፍል ከፋዮች እና ሌሎች የእንጨት ውጤቶች።',
      productCount: 5,
      skuPrefix: 'OWP',
    },
  ],
  'metal-works': [
    {
      name: 'Metal Gates',
      nameAm: 'የብረት ግቢ በሮች',
      slug: 'metal-gates',
      coverImage: img('/images/categories/cover-metal-gates.jpg'),
      description: 'Heavy-duty driveway gates, perimeter compound gates, and laser-cut security entrance systems.',
      descriptionAm: 'ጠንካራ የብረት ግቢ በሮች፣ የሌዘር ቅርጽ በሮች እና አስተማማኝ የጥበቃ መግቢያዎች።',
      productCount: 5,
      skuPrefix: 'MGT',
    },
    {
      name: 'Metal Windows',
      nameAm: 'የብረት መስኮቶች',
      slug: 'metal-windows',
      coverImage: img('/images/categories/cover-metal-windows.jpg'),
      description: 'Architectural steel frame windows, security grille systems, and contemporary casement fixtures.',
      descriptionAm: 'ዘመናዊ የብረት ፍሬም መስኮቶች፣ የጥበቃ ግሪሎች እና የብረት የመስታወት መስኮቶች።',
      productCount: 5,
      skuPrefix: 'MWN',
    },
    {
      name: 'Metal Handrails',
      nameAm: 'የብረት የእጅ መደገፊያዎች',
      slug: 'metal-handrails',
      coverImage: img('/images/categories/cover-metal-handrails.jpg'),
      description: 'Architectural steel handrails, balustrades, staircase safety railings, and commercial guardrails.',
      descriptionAm: 'የደረጃ እና የረንዳ የብረት የእጅ መደገፊያዎች፣ የጥበቃ አጥሮች እና ዘመናዊ የደህንነት ባሉስትሬዶች።',
      productCount: 5,
      skuPrefix: 'MHR',
    },
  ],
  'hybrid-metal-wood': [
    {
      name: 'Hybrid Chairs',
      nameAm: 'የእንጨት እና ብረት ወንበሮች',
      slug: 'hybrid-chairs',
      coverImage: img('/images/categories/cover-hybrid-chairs.jpg'),
      description: 'Contemporary industrial seating marrying heavy-gauge welded steel frames with contoured solid timber.',
      descriptionAm: 'ጠንካራ የብረት ፍሬም እና ውብ የእንጨት መቀመጫ ያላቸው ዘመናዊ የኢንዱስትሪ ዲዛይን ወንበሮች።',
      productCount: 5,
      skuPrefix: 'HCH',
    },
    {
      name: 'Hybrid Tables',
      nameAm: 'የእንጨት እና ብረት ጠረጴዛዎች',
      slug: 'hybrid-tables',
      coverImage: img('/images/categories/cover-hybrid-tables.jpg'),
      description: 'Live-edge and solid hardwood slab dining and conference tables with structural welded steel bases.',
      descriptionAm: 'በጠንካራ የብረት እግሮች የተደገፉ ውብ የተፈጥሮ እንጨት የመመገቢያ እና የስብሰባ ጠረጴዛዎች።',
      productCount: 5,
      skuPrefix: 'HTB',
    },
    {
      name: 'Hybrid Beds',
      nameAm: 'የእንጨት እና ብረት አልጋዎች',
      slug: 'hybrid-beds',
      coverImage: img('/images/categories/cover-hybrid-beds.jpg'),
      description: 'Architectural platform beds, canopy frames, and lofts built with steel structure and warm timber elements.',
      descriptionAm: 'የብረት እና የእንጨት ውህደት ያላቸው ዘመናዊ ፕላትፎርም፣ ካኖፒ እና ሎፍት አልጋዎች።',
      productCount: 5,
      skuPrefix: 'HBD',
    },
    {
      name: 'Hybrid Shelving',
      nameAm: 'የእንጨት እና ብረት መደርደሪያዎች',
      slug: 'hybrid-shelving',
      coverImage: img('/images/categories/cover-hybrid-shelving.jpg'),
      description: 'Industrial modular wall units, bookcases, and heavy-duty display shelving combining steel and timber.',
      descriptionAm: 'የብረት ፍሬም እና ጠንካራ የእንጨት ሰሌዳ ያላቸው ሞዱላር የመጻሕፍት እና የእቃ መደርደሪያዎች።',
      productCount: 5,
      skuPrefix: 'HSH',
    },
    {
      name: 'Hybrid Wardrobes & Cabinets',
      nameAm: 'የእንጨት እና ብረት ቁም ሳጥኖች እና ካቢኔቶች',
      slug: 'hybrid-wardrobes-cabinets',
      coverImage: img('/images/categories/cover-hybrid-wardrobes.jpg'),
      description: 'Industrial mesh-front wardrobes, steel-framed credenzas, and contemporary timber armoires.',
      descriptionAm: 'ጠንካራ የብረት መዋቅር እና ውብ የእንጨት ፊት ለፊት ያላቸው ቁም ሳጥኖች፣ ካቢኔቶች እና ሳይድቦርዶች።',
      productCount: 5,
      skuPrefix: 'HWC',
    },
  ],
};

/**
 * What each service actually does. Used as the fallback `offerings` when the API
 * has none, so the "About our workshop practice" section still has content with
 * the embedded catalog. Previously this copy lived on the services index and
 * rendered nowhere.
 */
const SERVICE_CAPABILITIES: Record<string, { en: string[]; am: string[] }> = {
  'metal-works': {
    en: [
      'Structural steel framing & heavy-gauge plate fabrication',
      'High-precision MIG, TIG & arc welding with seamless joints',
      'Automated CNC laser cutting & decorative perforated steel',
      'Weather-resistant electrostatic anti-corrosion powder coating',
      'Villas, commercial facilities, compound security & structural trusses',
    ],
    am: [
      'ጠንካራ የብረት መዋቅሮች እና ከባድ ፕሌት ማምረቻ',
      'በከፍተኛ ትክክለኛነት የተበየዱ MIG፣ TIG እና አርክ ብየዳዎች',
      'የCNC ሌዘር መቁረጫ እና ውብ የጌጣጌጥ ብረት ቅርጾች',
      'ዝገትን የሚከላከል የኤሌክትሮስታቲክ ፓውደር ኮት ቀለም',
      'ለቪላዎች፣ የንግድ ተቋማት እና የግቢ ደህንነት መዋቅሮች',
    ],
  },
  'wood-works': {
    en: [
      'Bespoke solid hardwood furniture (Tikur Inchet, Wanza, Teak, Walnut)',
      'Custom modular kitchen suites & walk-in wardrobe cabinetry',
      'Handcrafted executive office desks, boardroom tables & display shelving',
      'Precision mortise-and-tenon structural wood joinery',
      'Multi-coat satin, matte, or high-gloss moisture-resistant lacquer finishes',
    ],
    am: [
      'ከጥቁር እንጨት፣ ዋንዛ፣ ቲክ እና ዎልነት የተሰሩ የቤትና የቢሮ እቃዎች',
      'ብጁ ሞዱላር የኪችን ካቢኔቶች እና የልብስ ቁም ሳጥኖች',
      'የስራ መሪ ቢሮ ጠረጴዛዎች፣ የስብሰባ ጠረጴዛዎች እና መደርደሪያዎች',
      'በጥንቃቄ የተሰሩ ጠንካራ የእንጨት መገጣጠሚያዎች',
      'እርጥበትን የሚቋቋም ሳቲን፣ ማት እና አንጸባራቂ የቫርኒሽ አጨራረስ',
    ],
  },
  'hybrid-metal-wood': {
    en: [
      'Architectural floating cantilevered staircases with solid hardwood treads',
      'Heavy structural steel-framed pergolas & outdoor living pavilions',
      'Turnkey cafe, restaurant & modern retail commercial fitouts',
      'Steel-supported hardwood ceilings, wall paneling & mezzanine platforms',
      'Millimeter-precision on-site structural anchoring & lifetime warranty',
    ],
    am: [
      'የብረት መዋቅር እና ጠንካራ የእንጨት ደረጃ ያላቸው ዘመናዊ ደረጃዎች',
      'በብረት የተገነቡ ፐርጎላዎች እና የውጭ መዝናኛ ዳሶች',
      'ለካፌዎች፣ ሬስቶራንቶች እና ሱቆች ሙሉ የውስጥ ማስዋቢያ ስራዎች',
      'በብረት የተደገፉ የእንጨት ጣሪያዎች፣ ግድግዳዎች እና መደርደሪያዎች',
      'በቦታው ላይ ትክክለኛ ገጠማ እና ዘላቂ የጥራት ዋስትና',
    ],
  },
};

const SERVICE_HERO_ASSETS: Record<string, string> = {
  'wood-works': img('/images/services/service-wood-works.jpg'),
  'metal-works': img('/images/services/service-metal-works.jpg'),
  'hybrid-metal-wood': img('/images/services/service-hybrid-works.jpg'),
  'hybrid-metal-wood-construction': img('/images/services/service-hybrid-works.jpg'),
};

const SERVICE_META: Record<string, {
  title: string;
  subtitle: string;
  category: string;
  materialStandard: string;
  materialPurityRule: string;
}> = {
  'wood-works': {
    title: 'Wood Works',
    subtitle: 'Custom woodworking, fine carpentry, solid timber furniture, doors, cabinetry, and handcrafted wood products.',
    category: 'WOOD_WORKS',
    materialStandard: '100% Solid Wood Only',
    materialPurityRule: 'STRICT MATERIAL STANDARD: Every product in this section is crafted exclusively from solid timber. Zero visible metal frames, zero steel legs, zero mixed materials.',
  },
  'metal-works': {
    title: 'Metal Works',
    subtitle: 'Custom structural steel fabrication, architectural gates, doors, railings, staircases, and heavy-duty metal engineering.',
    category: 'METAL_WORKS',
    materialStandard: '100% Structural Metal Only',
    materialPurityRule: 'STRICT MATERIAL STANDARD: Every product in this section is built entirely from heavy-duty structural steel, aluminum, or wrought iron. Zero wooden tops, zero timber steps, zero mixed materials.',
  },
  'hybrid-metal-wood': {
    title: 'Hybrid Metal + Wood Construction',
    subtitle: 'Modern architectural and interior solutions combining the strength of structural steel with the warmth and character of solid wood.',
    category: 'HYBRID_METAL_WOOD',
    materialStandard: 'Genuine Metal + Wood Fusion',
    materialPurityRule: 'ARCHITECTURAL FUSION: Every product visibly and genuinely combines both heavy-gauge structural steel and seasoned natural hardwood.',
  },
  'hybrid-metal-wood-construction': {
    title: 'Hybrid Metal + Wood Construction',
    subtitle: 'Modern architectural and interior solutions combining the strength of structural steel with the warmth and character of solid wood.',
    category: 'HYBRID_METAL_WOOD',
    materialStandard: 'Genuine Metal + Wood Fusion',
    materialPurityRule: 'ARCHITECTURAL FUSION: Every product visibly and genuinely combines both heavy-gauge structural steel and seasoned natural hardwood.',
  },
};

export const ServiceDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { t, language, localize } = useLanguageStore();

  // Active expanded category: defaults to the first category so products reveal immediately (non-hybrid only)
  const normalizedSlug = (slug || 'wood-works').toLowerCase();
  const isHybrid = normalizedSlug === 'hybrid-metal-wood' || 
                   normalizedSlug === 'hybrid-metal-wood-construction' || 
                   normalizedSlug.includes('hybrid') ||
                   (normalizedSlug.includes('metal') && normalizedSlug.includes('wood')) ||
                   normalizedSlug.includes('ቅይጥ');
  const resolvedSlug = isHybrid 
    ? 'hybrid-metal-wood' 
    : (normalizedSlug.includes('metal') || normalizedSlug.includes('ብረት')) 
    ? 'metal-works' 
    : 'wood-works';

  const approvedCategories = APPROVED_SERVICE_CATEGORIES[resolvedSlug] || APPROVED_SERVICE_CATEGORIES['wood-works'];

  const baseMeta = (resolvedSlug && SERVICE_META[resolvedSlug]) || (slug && SERVICE_META[slug.toLowerCase()]) || {
    title: isHybrid ? 'Hybrid Metal + Wood Construction' : 'Workshop Capability',
    subtitle: isHybrid ? 'Modern architectural and interior solutions combining the strength of structural steel with the warmth and character of solid wood.' : 'Custom engineering, manufacturing, and architectural solutions.',
    category: isHybrid ? 'HYBRID_METAL_WOOD' : 'WOOD_WORKS',
    materialStandard: isHybrid ? 'Genuine Metal + Wood Fusion' : 'Precision Workshop Fabrication',
    materialPurityRule: isHybrid ? 'ARCHITECTURAL FUSION: Every product visibly and genuinely combines both heavy-gauge structural steel and seasoned natural hardwood.' : 'Strict material quality assurance and bespoke craftsmanship.',
  };

  const fallbackService: Service | null = useMemo(() => {
    if (!resolvedSlug || !baseMeta) return null;
    return {
      id: resolvedSlug,
      title: baseMeta.title,
      title_am: language === 'am' ? (
        resolvedSlug === 'metal-works' ? 'የብረት ስራዎች' :
        resolvedSlug === 'wood-works' ? 'የእንጨት ስራዎች' : 'ቅይጥ የብረት + እንጨት ስራዎች'
      ) : undefined,
      category: baseMeta.category,
      category_name: baseMeta.title,
      slug: resolvedSlug,
      tagline: baseMeta.subtitle,
      short_description: baseMeta.subtitle,
      full_description: baseMeta.subtitle,
      starting_price: resolvedSlug === 'wood-works' ? 45000 : resolvedSlug === 'metal-works' ? 35000 : 95000,
      price_unit: 'per project',
      turnaround_time: '1-3 weeks',
      is_active: true,
      image: getServiceImageUrl(resolvedSlug),
      primary_image: getServiceImageUrl(resolvedSlug),
      offerings: SERVICE_CAPABILITIES[resolvedSlug]?.[language === 'am' ? 'am' : 'en'] ?? [],
      applications: [],
      materials: [],
      benefits: [],
      process_steps: [],
      gallery_images: [],
      created_at: new Date().toISOString(),
    } as Service;
  }, [baseMeta, resolvedSlug, language]);

  const [service, setService] = useState<Service | null>(fallbackService);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(!fallbackService);
  const [productsLoading, setProductsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeImageIndex, setActiveImageIndex] = useState<number | null>(null);

  // Ref to smooth scroll down to product grid upon expansion

  const meta = useMemo(() => {
    if (language !== 'am') return baseMeta;
    if (isHybrid || baseMeta.category === 'HYBRID_METAL_WOOD') {
      return {
        ...baseMeta,
        title: 'ቅይጥ የብረት + እንጨት ስራዎች',
        subtitle: t('services.hybridSubtitle'),
        materialStandard: t('services.hybridBadge'),
        materialPurityRule: t('services.hybridPurity'),
      };
    }
    const isWood = baseMeta.category === 'WOOD_WORKS' || resolvedSlug === 'wood-works';
    const isMetal = baseMeta.category === 'METAL_WORKS' || resolvedSlug === 'metal-works';
    if (isWood) {
      return {
        ...baseMeta,
        title: 'የእንጨት ስራዎች',
        subtitle: t('services.woodWorksSubtitle'),
        materialStandard: t('services.woodWorksBadge'),
        materialPurityRule: t('services.woodWorksPurity'),
      };
    }
    if (isMetal) {
      return {
        ...baseMeta,
        title: 'የብረት ስራዎች',
        subtitle: t('services.metalWorksSubtitle'),
        materialStandard: t('services.metalWorksBadge'),
        materialPurityRule: t('services.metalWorksPurity'),
      };
    }
    return {
      ...baseMeta,
      title: 'ቅይጥ የብረት + እንጨት ስራዎች',
      subtitle: t('services.hybridSubtitle'),
      materialStandard: t('services.hybridBadge'),
      materialPurityRule: t('services.hybridPurity'),
    };
  }, [language, baseMeta, resolvedSlug, isHybrid, t]);

  // Fetch Service & Products
  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setError(null);

    // 1. Fetch Service metadata
    servicesApi.getById(resolvedSlug || slug)
      .then((res) => {
        setService(res.data);
      })
      .catch((err) => {
        console.warn('Failed to load live service details from API, using catalog definitions:', err);
        if (fallbackService) {
          setService(fallbackService);
        } else {
          setError('Service details could not be found.');
        }
      })
      .finally(() => setLoading(false));

    // 2. Fetch Products for this category
    const catCode = baseMeta.category;
    productsApi.getAll({ service_category: catCode, page_size: 200 })
      .then((res) => {
        const list: Product[] = extractResults<Product>(res.data);
        if (list.length > 0) {
          setProducts(list);
        } else {
          const fallback = CATALOG_PRODUCTS.filter(p => p.service_category === catCode);
          setProducts(fallback);
        }
      })
      .catch((err) => {
        console.error('Failed to load service products:', err);
      })
      .finally(() => setProductsLoading(false));
  }, [slug, resolvedSlug, baseMeta.category]);

  // Keep expanded category synced when changing services
  const safeProducts = useMemo(() => (
    Array.isArray(products) && products.length > 0
      ? products
      : CATALOG_PRODUCTS.filter(p => p.service_category === baseMeta.category)
  ), [products, baseMeta.category]);

  const handleRequestQuoteClick = (e: React.MouseEvent, prodOrName?: Product | string) => {
    e.stopPropagation();
    const serviceTitle = meta.title;
    if (typeof prodOrName === 'object' && prodOrName !== null) {
      const p = prodOrName as Product;
      useProductOrderStore.getState().setSelectedProduct(p);
      const params = new URLSearchParams();
      if (p.id) params.set('productId', String(p.id));
      if (p.sku) params.set('sku', p.sku);
      if (p.name) params.set('name', p.name);
      params.set('service', serviceTitle);
      if (p.material) params.set('material', p.material);
      const exactImage = getProductImageUrl(p);
      if (exactImage) params.set('image', exactImage);
      navigate(`/request-quote?${params.toString()}`, { state: { product: p } });
    } else if (typeof prodOrName === 'string') {
      navigate(`/request-quote?service=${encodeURIComponent(serviceTitle)}&product=${encodeURIComponent(prodOrName)}`);
    } else {
      navigate(`/request-quote?service=${encodeURIComponent(serviceTitle)}`);
    }
  };

  const galleryLength =
    service?.gallery_images && service.gallery_images.length > 0
      ? service.gallery_images.length
      : service?.image
      ? 1
      : 0;

  // Keyboard navigation for Lightbox
  useEffect(() => {
    if (activeImageIndex === null || galleryLength === 0) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveImageIndex(null);
      } else if (e.key === 'ArrowRight') {
        setActiveImageIndex((prev) =>
          prev !== null ? (prev + 1) % galleryLength : null
        );
      } else if (e.key === 'ArrowLeft') {
        setActiveImageIndex((prev) =>
          prev !== null ? (prev - 1 + galleryLength) % galleryLength : null
        );
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeImageIndex, galleryLength]);

  if (loading) return <LoadingSpinner text={t('common.loading')} />;

  if (error || !service) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center space-y-4">
        <h2 className="text-2xl sm:text-3xl font-medium">
          {language === 'am' ? 'አገልግሎቱ አልተገኘም' : 'Service Not Found'}
        </h2>
        <p className="text-forge-700 leading-relaxed">
          {language === 'am'
            ? 'የጠየቁት የዎርክሾፕ አገልግሎት አልተገኘም ወይም ወደ ሌላ ቦታ ተዛውሯል።'
            : 'The requested workshop capability does not exist or has been relocated.'}
        </p>
        <Link
          to="/services"
          className="inline-flex items-center gap-2 h-12 px-6 bg-brand-red text-white text-sm font-semibold rounded-sm hover:bg-brand-red-dark transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden /> {t('common.backToServices')}
        </Link>
      </div>
    );
  }


  const gallery = service.gallery_images && service.gallery_images.length > 0 
    ? service.gallery_images 
    : (service.image ? [{ id: 'hero', image: service.image, caption: service.title }] : []);


  /*
   * Resolve through getServiceImageUrl like the services index does. Taking
   * service.primary_image raw let the API's legacy `/media/services/<slug>.jpg`
   * paths through, which 404 — that helper exists to intercept exactly those.
   */
  const heroImage = getServiceImageUrl(service) || SERVICE_HERO_ASSETS[resolvedSlug] || '';
  const fromPrice = Number(service.starting_price);
  const countFor = (c: CategoryCardDef) => {
    const n = safeProducts.filter((p) => p.sku?.toUpperCase().startsWith(`${c.skuPrefix}-`)).length;
    return n || c.productCount;
  };
  const summary = 'cursor-pointer select-none py-4 text-base font-semibold flex items-center justify-between';
  const plus = <span className="text-forge-500 text-xl leading-none transition-transform group-open:rotate-45">+</span>;
  const hasMore = (service.offerings?.length || 0) + (service.applications?.length || 0) + (service.materials?.length || 0) + (service.benefits?.length || 0) > 0;

  return (
    <div className="bg-lime min-h-screen text-left text-forge">
      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-forge text-white">
        {/*
          The photo was held at 40% opacity under a heavy gradient, which read as
          grey mush. It runs at full strength now and the scrims carry the contrast.
        */}
        {heroImage && (
          <img
            src={heroImage}
            alt=""
            {...{ fetchpriority: 'high' }}
            className="absolute inset-0 w-full h-full object-cover"
          />
        )}
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-forge via-forge/70 to-forge/30" />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-forge/80 via-forge/20 to-transparent" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-24">
          <Link to="/services" className="inline-flex items-center gap-1.5 h-11 text-sm text-forge-200 hover:text-white transition-colors">
            <ArrowLeft className="w-4 h-4" aria-hidden /> {t('common.backToServices')}
          </Link>
          <h1 className="mt-6 max-w-3xl text-4xl sm:text-6xl font-medium leading-[1.05]">{meta.title}</h1>
          <p className="mt-5 max-w-2xl text-base sm:text-lg text-forge-200 leading-relaxed">{meta.subtitle}</p>
          <p className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-forge-200">
            {fromPrice > 0 && (
              <span>{t('products.startingPrice')} <strong className="text-white tabular-nums">{formatETB(fromPrice, language)}</strong>{service.price_unit ? ` / ${service.price_unit}` : ''}</span>
            )}
            {service.turnaround_time && <span className="inline-flex items-center gap-1.5"><Clock className="w-4 h-4" /> {service.turnaround_time}</span>}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <button onClick={(e) => handleRequestQuoteClick(e)} className="inline-flex items-center bg-brand-red hover:bg-brand-red-dark text-white font-semibold px-7 h-14 rounded-sm transition-colors">
              {t('home.heroCtaQuote')}
            </button>
            <Link to={`/products?service=${resolvedSlug}`} className="inline-flex items-center border border-white/50 hover:bg-white/10 text-white font-semibold px-7 h-14 rounded-sm transition-colors">
              {t('home.heroCtaExplore')}
            </Link>
          </div>
        </div>
      </section>

      {/* What we make */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <h2 className="text-3xl sm:text-4xl font-medium">{t('services.offeringsTitle')} {meta.title}</h2>
        {/* Metal has three categories; a fixed 4-up would leave a dead column. */}
        <div className={`mt-10 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 ${approvedCategories.length <= 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-4'}`}>
          {approvedCategories.map((c) => (
            <Link key={c.slug} to={`/products?service=${resolvedSlug}&category=${c.slug}`} className="group block">
              <div className="aspect-[4/3] overflow-hidden rounded-sm bg-lime-50">
                <img src={c.coverImage} alt={language === 'am' ? c.nameAm : c.name} loading="lazy" decoding="async"
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
              </div>
              <h3 className="mt-3 font-body text-base font-semibold leading-snug line-clamp-2 min-h-[2.75rem] group-hover:text-brand-red transition-colors">{language === 'am' ? c.nameAm : c.name}</h3>
              <p className="text-sm text-forge-500 tabular-nums">{countFor(c)} {t('navigation.products').toLowerCase()}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Gallery */}
      {gallery.length > 1 && (
        <section className="bg-lime-50 border-y border-lime-300">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
            <h2 className="text-3xl sm:text-4xl font-medium">{meta.title} {t('services.galleryCraft')}</h2>
            <div className="mt-10 grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
              {gallery.slice(0, 6).map((g, idx) => (
                <button key={g.id || idx} type="button" onClick={() => setActiveImageIndex(idx)} className="group relative aspect-[4/3] overflow-hidden rounded-sm bg-lime cursor-zoom-in">
                  <img src={g.image} alt={g.caption || meta.title} loading="lazy" decoding="async" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Process */}
      {service.process_steps && service.process_steps.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <h2 className="max-w-2xl text-3xl sm:text-4xl font-medium">{t('home.workflowTitle')}</h2>
          <ol className="mt-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-8 border-t-2 border-forge pt-8">
            {service.process_steps.map((p, idx) => (
              <li key={idx}>
                <span className="font-display text-4xl text-timber" aria-hidden>{idx + 1}</span>
                <h3 className="mt-2 text-lg font-medium">{p.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-forge-700">{p.description}</p>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* More details, collapsed */}
      {hasMore && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 sm:pb-24">
          <div className="max-w-3xl divide-y divide-lime-300 border-y border-lime-300">
            {service.materials && service.materials.length > 0 && (
              <details className="group">
                <summary className={summary}>{t('services.materialsTitle')}{plus}</summary>
                <dl className="pb-4 text-sm space-y-3">
                  {service.materials.map((m, i) => (<div key={i}><dt className="font-semibold">{m.name}</dt><dd className="text-forge-700">{m.desc}</dd></div>))}
                </dl>
              </details>
            )}
            {service.applications && service.applications.length > 0 && (
              <details className="group">
                <summary className={summary}>{t('services.applicationsTitle')}{plus}</summary>
                <dl className="pb-4 text-sm space-y-3">
                  {service.applications.map((a, i) => (<div key={i}><dt className="font-semibold">{a.title}</dt><dd className="text-forge-700">{a.desc}</dd></div>))}
                </dl>
              </details>
            )}
            {((service.offerings && service.offerings.length > 0) || (service.benefits && service.benefits.length > 0)) && (
              <details className="group">
                <summary className={summary}>{t('services.aboutPractice')}{plus}</summary>
                <ul className="pb-4 text-sm text-forge-700 grid sm:grid-cols-2 gap-x-6 gap-y-2">
                  {[...(service.offerings || []), ...(service.benefits || [])].map((o, i) => (
                    <li key={i} className="flex items-start gap-2"><CheckCircle2 className="w-4 h-4 mt-0.5 text-timber shrink-0" /> {o}</li>
                  ))}
                </ul>
              </details>
            )}
          </div>
        </section>
      )}

      {/* One closing action */}
      <section className="bg-brushed-steel text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 flex flex-col md:flex-row md:items-center md:justify-between gap-8">
          <div>
            <h2 className="text-3xl sm:text-4xl font-medium">{t('common.needQuote')}</h2>
            {service.turnaround_time && <p className="mt-3 text-forge-200 text-sm">{t('common.turnaround')}: {service.turnaround_time}</p>}
          </div>
          <button onClick={(e) => handleRequestQuoteClick(e)} className="self-start md:self-auto inline-flex items-center gap-2 bg-brand-red hover:bg-brand-red-light text-white font-semibold px-8 py-4 rounded-sm transition-colors">
            {t('home.heroCtaQuote')} <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* LIGHTBOX MODAL */}
      {activeImageIndex !== null && gallery[activeImageIndex] && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={meta.title}
          onClick={() => setActiveImageIndex(null)}
          className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex flex-col items-center justify-between p-4 sm:p-6 animate-fadeIn"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-6xl flex items-center justify-between gap-4 text-sm text-forge-200 py-2 border-b border-forge-700"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-semibold text-white truncate">{meta.title}</span>
              <span aria-hidden>•</span>
              <span className="tabular-nums shrink-0">{t('common.preview')} {activeImageIndex + 1} {t('common.of')} {gallery.length}</span>
            </div>
            
            <button
              type="button"
              onClick={() => setActiveImageIndex(null)}
              className="w-11 h-11 shrink-0 inline-flex items-center justify-center bg-forge-800 hover:bg-forge-700 text-white rounded-sm border border-forge-600 transition-colors"
              title={t('common.close')}
              aria-label={t('common.close')}
            >
              <X className="w-5 h-5" aria-hidden />
            </button>
          </div>

          <div className="relative w-full max-w-5xl flex-1 flex items-center justify-center my-4 overflow-hidden">
            <img
              onClick={(e) => e.stopPropagation()}
              src={gallery[activeImageIndex].image}
              alt={gallery[activeImageIndex].caption || meta.title}
              className="max-h-[75vh] max-w-full object-contain rounded-sm shadow-2xl transition-all"
            />

            {gallery.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveImageIndex((prev) => (prev! - 1 + gallery.length) % gallery.length);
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
                    setActiveImageIndex((prev) => (prev! + 1) % gallery.length);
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

          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-3xl text-center py-2">
            <p className="text-sm font-semibold text-white">
              {gallery[activeImageIndex].caption || meta.title}
            </p>
            <p className="text-xs text-forge-300 mt-1">
              {t('services.lightboxHint')}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
