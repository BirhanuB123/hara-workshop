/**
 * Shapes served by /api/admin/* and /api/auth/*.
 *
 * These mirror the serializers in backend/src/routes/admin.ts one field at a time.
 * If a field is added there, add it here — nothing generates this file.
 */

/**
 * Decimal columns come back as fixed-point strings ("1250.00"), not numbers, because the
 * API keeps DRF's DecimalField convention (backend/src/lib/serialize.ts `money`). Null means
 * the column itself is null, which is different from "0.00".
 */
export type Money = string | null;

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  /** Present on login/refresh, absent from GET /auth/me. */
  role?: string;
}

export interface AdminSession {
  access: string;
  refresh: string;
  expires_in: number;
  user: AdminUser;
}

/* ---------- quotes ---------- */

export interface QuoteRow {
  id: string;
  quote_number: string;
  status: string;
  customer_name: string;
  customer_phone: string;
  project_title: string;
  service_type: string;
  quantity: number;
  total_amount: Money;
  estimated_baseline_amount: Money;
  created_at: string | null;
  telegram_linked: boolean;
  order_number: string | null;
}

export interface QuoteAttachment {
  id: string;
  file_name: string;
  file: string;
  created_at: string | null;
}

export interface QuoteDetail extends QuoteRow {
  customer_email: string;
  description: string;
  material_preference: string | null;
  width_cm: Money;
  height_cm: Money;
  length_cm: Money;
  calculated_volume_m3: Money;
  product_name: string;
  product_code: string;
  product_image_url: string | null;
  delivery_required: boolean;
  installation_required: boolean;
  delivery_address: string | null;
  site_location: string;
  preferred_completion_date: string | null;
  expiration_date: string | null;
  customer_notes: string | null;
  workshop_notes: string | null;
  subtotal: Money;
  updated_at: string | null;
  order: { id: string; order_number: string; status: string } | null;
  attachments: QuoteAttachment[];
  /**
   * Only the action endpoints (review/price/convert/reject) set this. It reports whether the
   * customer's Telegram message actually went out, which is the difference between "priced"
   * and "priced, and they have been told".
   */
  notified?: boolean;
}

/* ---------- orders ---------- */

export interface OrderRow {
  id: string;
  order_number: string;
  status: string;
  customer_name: string;
  customer_phone: string;
  total_amount: Money;
  paid_amount: Money;
  created_at: string | null;
  progress: number | null;
  telegram_linked: boolean;
}

export interface OrderLineItem {
  id: string;
  title: string;
  description: string | null;
  quantity: number;
  unit_price: Money;
  total_price: Money;
}

export interface OrderDetail extends OrderRow {
  customer_email: string;
  delivery_address: string | null;
  notes: string | null;
  updated_at: string | null;
  quote: { id: string; quote_number: string } | null;
  production: { job_code: string; stage: string; progress: number } | null;
  items: OrderLineItem[];
  /** The one status the workflow will advance to, or null at the end of the flow. */
  next_status: string | null;
  notified?: boolean;
}

/* ---------- products ---------- */

export interface ProductImage {
  id: string;
  image: string | null;
  is_primary: boolean;
  caption: string | null;
  order: number;
}

export interface ProductRow {
  id: string;
  name: string;
  name_am: string;
  sku: string;
  slug: string | null;
  service_category: string;
  subcategory: string;
  starting_price: Money;
  unit: string;
  stock_status: string;
  is_active: boolean;
  is_featured: boolean;
  image_count: number;
  primary_image: string | null;
  updated_at: string | null;
}

export interface ProductDetail extends ProductRow {
  product_type: string;
  subcategory_am: string;
  short_description: string;
  short_description_am: string;
  description: string;
  description_am: string;
  detailed_description: string;
  material: string;
  material_am: string;
  metal_materials: string;
  wood_materials: string;
  finish_options: string;
  applications: string;
  customization_options: string;
  estimated_production_time: string;
  dimensions_length: Money;
  dimensions_width: Money;
  dimensions_height: Money;
  dimensions_unit: string;
  is_customizable: boolean;
  service_id: string | null;
  service: { id: string; title: string; slug: string } | null;
  category_id: string | null;
  category: { id: string; name: string; slug: string } | null;
  images: ProductImage[];
  created_at: string | null;
  /** Only on GET of a single product — how much history points at it, shown before a delete. */
  usage?: { quotes: number; order_items: number };
}

export type ProductList = Paginated<ProductRow> & {
  counts: { active: number; hidden: number; all: number };
};

export interface ProductOptions {
  service_categories: {
    value: string;
    label: string;
    subcategories: { name: string; name_am: string }[];
  }[];
  stock_statuses: string[];
  categories: { id: string; name: string; name_am: string; slug: string; is_active: boolean }[];
  services: { id: string; title: string; slug: string; is_active: boolean }[];
  /** False when the server has no Cloudinary credentials — photo upload is unavailable. */
  cloudinary_ready: boolean;
}

/** Every field the product form can send. All optional: PATCH writes only what is present. */
export type ProductInput = Partial<
  Omit<ProductDetail, 'id' | 'images' | 'service' | 'category' | 'created_at' | 'updated_at' | 'usage' | 'image_count' | 'primary_image'>
>;

/* ---------- envelopes ---------- */

export interface Paginated<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

/** `counts` is keyed by status, plus the synthetic `open` and `all`. */
export type QuoteList = Paginated<QuoteRow> & { counts: Record<string, number> };

export type OrderList = Paginated<OrderRow> & {
  counts: { active: number; done: number; all: number };
};

export interface DashboardStats {
  quotes: {
    new_last_7_days: number;
    awaiting_price: number;
    waiting_over_24h: number;
    awaiting_customer: number;
  };
  orders: {
    active: number;
    completed_this_month: number;
    value_in_progress: string;
    balance_due: string;
  };
  recent_quotes: QuoteRow[];
  recent_orders: OrderRow[];
}
