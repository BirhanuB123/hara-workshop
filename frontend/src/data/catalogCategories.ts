// Product categories, grouped by SKU prefix (e.g. CHR-001 belongs to 'chairs'). Moved out of the old WorkshopCatalog component.

export interface CategoryConfig {
  id: string;
  name: string;
  nameAm: string;
  slug: string;
  prefix: string;
  cover: string;
  description: string;
  descriptionAm: string;
}


// 1. WOOD WORKS CATEGORIES (10)
export const WOOD_CATEGORIES: CategoryConfig[] = [
  {
    id: 'chairs',
    name: 'Chairs',
    nameAm: 'ወንበሮች',
    slug: 'chairs',
    prefix: 'CHR',
    cover: 'cover-chairs.jpg',
    description: 'Solid hardwood dining, lounge, and ergonomic study chairs crafted with precision mortise-and-tenon joinery.',
    descriptionAm: 'በጥንቃቄ የተሰሩ ጠንካራ የእንጨት የመመገቢያ፣ የሳሎን እና የቢሮ ወንበሮች።',
  },
  {
    id: 'tables',
    name: 'Tables',
    nameAm: 'ጠረጴዛዎች',
    slug: 'tables',
    prefix: 'TBL',
    cover: 'cover-tables.jpg',
    description: 'Handcrafted solid timber dining, coffee, and executive conference tables from seasoned hardwoods.',
    descriptionAm: 'ከደረቀ ጠንካራ እንጨት የተሰሩ የመመገቢያ፣ የቡና እና የስብሰባ ጠረጴዛዎች።',
  },
  {
    id: 'beds',
    name: 'Beds',
    nameAm: 'አልጋዎች',
    slug: 'beds',
    prefix: 'BED',
    cover: 'cover-beds.jpg',
    description: 'Architectural platform beds, floating bedframes, and bespoke master bedroom timber suites.',
    descriptionAm: 'ዘመናዊ የእንጨት ፕላትፎርም አልጋዎች፣ ተንሳፋፊ አልጋዎች እና ምቹ የመኝታ ክፍሎች።',
  },
  {
    id: 'wardrobes',
    name: 'Wardrobes',
    nameAm: 'ቁም ሳጥኖች',
    slug: 'wardrobes',
    prefix: 'WRD',
    cover: 'cover-wardrobes.jpg',
    description: 'Full-height solid wood wardrobes, built-in closets, and modular timber storage armoires.',
    descriptionAm: 'ሙሉ ቁመት ያላቸው ጠንካራ የእንጨት ቁም ሳጥኖች እና የልብስ ማስቀመጫዎች።',
  },
  {
    id: 'wooden-doors',
    name: 'Wooden Doors',
    nameAm: 'የእንጨት በሮች',
    slug: 'wooden-doors',
    prefix: 'WDR',
    cover: 'cover-wooden-doors.jpg',
    description: 'Bespoke solid hardwood entrance and interior passage doors engineered for security and timeless beauty.',
    descriptionAm: 'ለደህንነት እና ለዘላቂ ውበት በጥራት የተሰሩ ጠንካራ የእንጨት ዋና መግቢያ እና የውስጥ በሮች።',
  },
  {
    id: 'wooden-kitchens',
    name: 'Wooden Kitchens',
    nameAm: 'የእንጨት ማብሰያ ክፍሎች (ኪችን)',
    slug: 'wooden-kitchens',
    prefix: 'WKT',
    cover: 'cover-wooden-kitchens.jpg',
    description: 'Complete custom solid timber kitchen suites, cabinet arrays, and architectural pantry installations.',
    descriptionAm: 'ሙሉ የእንጨት ኪችን ካቢኔቶች እና ዘመናዊ የማብሰያ ክፍል እቃዎች።',
  },
  {
    id: 'office-desks',
    name: 'Office Desks',
    nameAm: 'የቢሮ ጠረጴዛዎች',
    slug: 'office-desks',
    prefix: 'ODS',
    cover: 'cover-office-desks.jpg',
    description: 'Executive solid wood desks, study workstations, and commercial computer tables built for productivity.',
    descriptionAm: 'የስራ መሪ ቢሮ ጠረጴዛዎች፣ የጥናት እና የኮምፒውተር ጠረጴዛዎች።',
  },
  {
    id: 'tv-stands',
    name: 'TV Stands',
    nameAm: 'የቲቪ ማስቀመጫዎች',
    slug: 'tv-stands',
    prefix: 'TVS',
    cover: 'cover-tv-stands.jpg',
    description: 'Contemporary solid wood entertainment centers, media credenzas, and lowline TV consoles.',
    descriptionAm: 'ዘመናዊ የእንጨት ቲቪ ማስቀመጫዎች እና የሚዲያ ኮንሶሎች።',
  },
  {
    id: 'wooden-cabinets',
    name: 'Wooden Cabinets',
    nameAm: 'የእንጨት ካቢኔቶች',
    slug: 'wooden-cabinets',
    prefix: 'WCB',
    cover: 'cover-wooden-cabinets.jpg',
    description: 'Handcrafted timber credenzas, dining sideboards, storage units, and accent display cabinets.',
    descriptionAm: 'በእጅ የተሰሩ የእንጨት ካቢኔቶች፣ ሳይድቦርዶች እና የእቃዎች ማስቀመጫዎች።',
  },
  {
    id: 'other-wood-products',
    name: 'Other Wood Products',
    nameAm: 'ሌሎች የእንጨት ውጤቶች',
    slug: 'other-wood-products',
    prefix: 'OWP',
    cover: 'cover-other-wood-products.jpg',
    description: 'Custom architectural wood wall cladding, floating shelves, divider screens, and bespoke joinery.',
    descriptionAm: 'የእንጨት ግድግዳ ማሸፈኛዎች፣ ተንሳፋፊ መደርደሪያዎች፣ ክፍል ከፋዮች እና ሌሎች የእንጨት ውጤቶች።',
  },
];

// 2. METAL WORKS CATEGORIES (3)
export const METAL_CATEGORIES: CategoryConfig[] = [
  {
    id: 'metal-gates',
    name: 'Metal Gates',
    nameAm: 'የብረት ግቢ በሮች',
    slug: 'metal-gates',
    prefix: 'MGT',
    cover: 'cover-metal-gates.jpg',
    description: 'Heavy-duty driveway gates, perimeter compound gates, and laser-cut security entrance systems.',
    descriptionAm: 'ጠንካራ የብረት ግቢ በሮች፣ የሌዘር ቅርጽ በሮች እና አስተማማኝ የጥበቃ መግቢያዎች።',
  },
  {
    id: 'metal-handrails',
    name: 'Metal Handrails',
    nameAm: 'የብረት የእጅ መደገፊያዎች',
    slug: 'metal-handrails',
    prefix: 'MHR',
    cover: 'cover-metal-handrails.jpg',
    description: 'Architectural steel handrails, balustrades, staircase safety railings, and commercial guardrails.',
    descriptionAm: 'የደረጃ እና የረንዳ የብረት የእጅ መደገፊያዎች፣ የጥበቃ አጥሮች እና ዘመናዊ የደህንነት ባሉስትሬዶች።',
  },
  {
    id: 'metal-windows',
    name: 'Metal Windows',
    nameAm: 'የብረት መስኮቶች',
    slug: 'metal-windows',
    prefix: 'MWN',
    cover: 'cover-metal-windows.jpg',
    description: 'Architectural steel frame windows, security grille systems, and contemporary casement fixtures.',
    descriptionAm: 'ዘመናዊ የብረት ፍሬም መስኮቶች፣ የጥበቃ ግሪሎች እና የብረት የመስታወት መስኮቶች።',
  },
];

// 3. HYBRID WORKS CATEGORIES (5)
export const HYBRID_CATEGORIES: CategoryConfig[] = [
  {
    id: 'hybrid-chairs',
    name: 'Hybrid Chairs',
    nameAm: 'የእንጨት እና ብረት ወንበሮች',
    slug: 'hybrid-chairs',
    prefix: 'HCH',
    cover: 'cover-hybrid-chairs.jpg',
    description: 'Contemporary industrial seating marrying heavy-gauge welded steel frames with contoured solid timber.',
    descriptionAm: 'ጠንካራ የብረት ፍሬም እና ውብ የእንጨት መቀመጫ ያላቸው ዘመናዊ የኢንዱስትሪ ዲዛይን ወንበሮች።',
  },
  {
    id: 'hybrid-tables',
    name: 'Hybrid Tables',
    nameAm: 'የእንጨት እና ብረት ጠረጴዛዎች',
    slug: 'hybrid-tables',
    prefix: 'HTB',
    cover: 'cover-hybrid-tables.jpg',
    description: 'Live-edge and solid hardwood slab dining and conference tables with structural welded steel bases.',
    descriptionAm: 'በጠንካራ የብረት እግሮች የተደገፉ ውብ የተፈጥሮ እንጨት የመመገቢያ እና የስብሰባ ጠረጴዛዎች።',
  },
  {
    id: 'hybrid-beds',
    name: 'Hybrid Beds',
    nameAm: 'የእንጨት እና ብረት አልጋዎች',
    slug: 'hybrid-beds',
    prefix: 'HBD',
    cover: 'cover-hybrid-beds.jpg',
    description: 'Architectural platform beds, canopy frames, and lofts built with steel structure and warm timber elements.',
    descriptionAm: 'የብረት እና የእንጨት ውህደት ያላቸው ዘመናዊ ፕላትፎርም፣ ካኖፒ እና ሎፍት አልጋዎች።',
  },
  {
    id: 'hybrid-shelving',
    name: 'Hybrid Shelving',
    nameAm: 'የእንጨት እና ብረት መደርደሪያዎች',
    slug: 'hybrid-shelving',
    prefix: 'HSH',
    cover: 'cover-hybrid-shelving.jpg',
    description: 'Industrial modular wall units, bookcases, and heavy-duty display shelving combining steel and timber.',
    descriptionAm: 'የብረት ፍሬም እና ጠንካራ የእንጨት ሰሌዳ ያላቸው ሞዱላር የመጻሕፍት እና የእቃ መደርደሪያዎች።',
  },
  {
    id: 'hybrid-wardrobes-cabinets',
    name: 'Hybrid Wardrobes & Cabinets',
    nameAm: 'የእንጨት እና ብረት ቁም ሳጥኖች እና ካቢኔቶች',
    slug: 'hybrid-wardrobes-cabinets',
    prefix: 'HWC',
    cover: 'cover-hybrid-wardrobes.jpg',
    description: 'Industrial mesh-front wardrobes, steel-framed credenzas, and contemporary timber armoires.',
    descriptionAm: 'ጠንካራ የብረት መዋቅር እና ውብ የእንጨት ፊት ለፊት ያላቸው ቁም ሳጥኖች፣ ካቢኔቶች እና ሳይድቦርዶች።',
  },
];

export type Material = 'metal' | 'wood' | 'hybrid';

export const MATERIALS: { id: Material; param: string; group: string; en: string; am: string; categories: CategoryConfig[] }[] = [
  { id: 'metal', param: 'metal-works', group: 'METAL_WORKS', en: 'Metal Works', am: 'የብረት ሥራ', categories: METAL_CATEGORIES },
  { id: 'wood', param: 'wood-works', group: 'WOOD_WORKS', en: 'Wood Works', am: 'የእንጨት ሥራ', categories: WOOD_CATEGORIES },
  { id: 'hybrid', param: 'hybrid-metal-wood', group: 'HYBRID_METAL_WOOD', en: 'Metal + Wood', am: 'ብረት + እንጨት', categories: HYBRID_CATEGORIES },
];
