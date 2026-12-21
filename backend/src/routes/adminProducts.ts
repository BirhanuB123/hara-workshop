/**
 * Product management for the web admin: create, edit, hide, delete, and the photo gallery.
 *
 * Kept apart from admin.ts, which owns the quote and order workflow. Both routers declare
 * `requireAdmin` independently — neither depends on the other having run.
 *
 * Unlike the older routes here, request bodies are validated with zod rather than by hand.
 * Field limits mirror the column widths in schema.prisma, so an over-long value comes back
 * as a readable 400 instead of a Postgres error surfacing as a 500.
 */
import path from 'node:path';
import { Router, type Request } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { Prisma } from '../generated/prisma/client.js';
import { prisma } from '../db.js';
import { HttpError, asyncHandler, isUuid } from '../lib/http.js';
import { mediaUrl } from '../lib/media.js';
import { pageParams, paginated } from '../lib/pagination.js';
import { iso, money } from '../lib/serialize.js';
import { cloudinaryReady, destroyUpload, uploadBuffer } from '../lib/cloudinary.js';
import { STANDARD_SUBCATEGORIES, SUBCATEGORY_AMHARIC_MAP } from '../lib/subcategories.js';
import { requireAdmin } from '../middleware/adminAuth.js';
import { audit } from '../services/workflow.js';

export const adminProductsRouter = Router();
adminProductsRouter.use('/admin', requireAdmin);

const SERVICE_CATEGORIES = ['METAL_WORKS', 'WOOD_WORKS', 'HYBRID_METAL_WOOD'] as const;
const STOCK_STATUSES = ['IN_STOCK', 'MADE_TO_ORDER', 'OUT_OF_STOCK'] as const;

/* ---------- validation ---------- */

const str = (max: number) => z.string().trim().max(max, `Must be ${max} characters or fewer.`);
const uuid = z.string().refine(isUuid, 'Not a valid id.');

/** Accepts "12,500", 12500 or "" and lands on a number or null. */
const toDecimal = (raw: unknown, label: string, max: number): number | null => {
  if (raw === null || raw === undefined) return null;
  const s = String(raw).replace(/[, ]/g, '').trim();
  if (s === '') return null;
  if (!/^\d+(\.\d+)?$/.test(s)) throw new HttpError(400, { detail: `${label} must be a positive number.` });
  const n = Number(s);
  if (!Number.isFinite(n)) throw new HttpError(400, { detail: `${label} must be a positive number.` });
  if (n > max) throw new HttpError(400, { detail: `${label} must be ${max.toLocaleString('en-US')} or less.` });
  return Math.round(n * 100) / 100;
};

const decimalInput = z.union([z.string(), z.number(), z.null()]).optional();

/** Every editable column. `create` requires the four the database has no default for. */
const productShape = {
  name: str(200),
  name_am: str(200),
  slug: str(220),
  sku: str(50),
  service_category: z.enum(SERVICE_CATEGORIES),
  service_id: uuid.nullable(),
  category_id: uuid.nullable(),
  product_type: str(100),
  subcategory: str(100),
  subcategory_am: str(100),
  short_description: str(350),
  short_description_am: str(350),
  description: z.string().trim(),
  description_am: z.string().trim(),
  detailed_description: z.string().trim(),
  material: str(200),
  material_am: str(200),
  metal_materials: str(255),
  wood_materials: str(255),
  finish_options: str(255),
  applications: str(255),
  customization_options: z.string().trim(),
  estimated_production_time: str(100),
  dimensions_length: decimalInput,
  dimensions_width: decimalInput,
  dimensions_height: decimalInput,
  dimensions_unit: str(10),
  starting_price: decimalInput,
  unit: str(30),
  is_featured: z.boolean(),
  is_active: z.boolean(),
  stock_status: z.enum(STOCK_STATUSES),
  is_customizable: z.boolean(),
};

const createSchema = z.object(productShape).partial().required({
  name: true, sku: true, description: true, material: true,
});
/** PATCH is partial: only the keys actually sent are written. */
const updateSchema = z.object(productShape).partial();

const parse = <T>(schema: z.ZodType<T>, body: unknown): T => {
  const result = schema.safeParse(body ?? {});
  if (result.success) return result.data;
  const first = result.error.issues[0];
  const field = first?.path?.join('.') ?? 'request';
  throw new HttpError(400, { detail: `${field}: ${first?.message ?? 'Invalid value.'}` });
};

/* ---------- serializers ---------- */

const imageRow = (i: any) => ({
  id: i.id, image: mediaUrl(i.image), is_primary: i.is_primary,
  caption: i.caption, order: i.order,
});

const sortImages = (images: any[]) =>
  [...(images ?? [])].sort((a, b) =>
    (a.order ?? 0) - (b.order ?? 0) || Number(b.is_primary) - Number(a.is_primary) || +b.created_at - +a.created_at);

const productRow = (p: any) => ({
  id: p.id, name: p.name, name_am: p.name_am, sku: p.sku, slug: p.slug,
  service_category: p.service_category, subcategory: p.subcategory,
  starting_price: money(p.starting_price), unit: p.unit,
  stock_status: p.stock_status, is_active: p.is_active, is_featured: p.is_featured,
  image_count: p._count?.images ?? (p.images?.length ?? 0),
  primary_image: mediaUrl(sortImages(p.images ?? [])[0]?.image) ?? null,
  updated_at: iso(p.updated_at),
});

const productDetail = (p: any, usage?: { quotes: number; order_items: number }) => ({
  ...productRow(p),
  product_type: p.product_type, subcategory_am: p.subcategory_am,
  short_description: p.short_description, short_description_am: p.short_description_am,
  description: p.description, description_am: p.description_am,
  detailed_description: p.detailed_description,
  material: p.material, material_am: p.material_am,
  metal_materials: p.metal_materials, wood_materials: p.wood_materials,
  finish_options: p.finish_options, applications: p.applications,
  customization_options: p.customization_options,
  estimated_production_time: p.estimated_production_time,
  dimensions_length: money(p.dimensions_length), dimensions_width: money(p.dimensions_width),
  dimensions_height: money(p.dimensions_height), dimensions_unit: p.dimensions_unit,
  is_customizable: p.is_customizable,
  service_id: p.service_id, service: p.service ? { id: p.service.id, title: p.service.title, slug: p.service.slug } : null,
  category_id: p.category_id, category: p.category ? { id: p.category.id, name: p.category.name, slug: p.category.slug } : null,
  images: sortImages(p.images).map(imageRow),
  created_at: iso(p.created_at),
  // Shown before a delete, so the consequence is visible rather than guessed at.
  ...(usage ? { usage } : {}),
});

const detailInclude = { images: true, category: true, service: true } as const;

/* ---------- helpers ---------- */

const q = (req: Request, k: string) => (typeof req.query[k] === 'string' ? (req.query[k] as string).trim() : '');

const slugify = (value: string) =>
  value.toLowerCase().trim().replace(/[^\w\s-]/g, '').replace(/[\s_]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 220);

async function loadProduct(ref: string) {
  const where: Prisma.ProductWhereInput = isUuid(ref) ? { id: ref } : { sku: { equals: ref, mode: 'insensitive' } };
  const p = await prisma.product.findFirst({ where, include: detailInclude });
  if (!p) throw new HttpError(404, { detail: 'Product not found.' });
  return p;
}

const reload = async (id: string) =>
  prisma.product.findUniqueOrThrow({ where: { id }, include: detailInclude });

/** Turns the decimal-ish inputs into numbers and drops keys the caller did not send. */
function toData(input: Record<string, unknown>): Prisma.ProductUncheckedUpdateInput {
  const data: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    if (value === undefined) continue;
    if (key === 'starting_price') data[key] = toDecimal(value, 'Starting price', 9_999_999_999) ?? 0;
    else if (key === 'dimensions_length') data[key] = toDecimal(value, 'Length', 999_999);
    else if (key === 'dimensions_width') data[key] = toDecimal(value, 'Width', 999_999);
    else if (key === 'dimensions_height') data[key] = toDecimal(value, 'Height', 999_999);
    else data[key] = value;
  }
  return data as Prisma.ProductUncheckedUpdateInput;
}

/** A referenced row must exist, or Prisma raises a foreign-key error the admin cannot read. */
async function assertRelations(data: { service_id?: unknown; category_id?: unknown }) {
  if (typeof data.service_id === 'string') {
    const found = await prisma.service.count({ where: { id: data.service_id } });
    if (!found) throw new HttpError(400, { detail: 'That service no longer exists.' });
  }
  if (typeof data.category_id === 'string') {
    const found = await prisma.category.count({ where: { id: data.category_id } });
    if (!found) throw new HttpError(400, { detail: 'That category no longer exists.' });
  }
}

const duplicateSku = (err: unknown) =>
  err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002';

/* ---------- form options ---------- */

/**
 * Everything the product form needs to render its dropdowns, in one request. The public
 * /products/subcategories endpoint also returns counts, which costs one COUNT per
 * subcategory — the form does not need them, so this stays cheap.
 */
adminProductsRouter.get('/admin/product-options', asyncHandler(async (_req, res) => {
  const [categories, services] = await Promise.all([
    prisma.category.findMany({ orderBy: { name: 'asc' }, select: { id: true, name: true, name_am: true, slug: true, is_active: true } }),
    prisma.service.findMany({ orderBy: { title: 'asc' }, select: { id: true, title: true, slug: true, is_active: true } }),
  ]);
  res.json({
    service_categories: SERVICE_CATEGORIES.map((value) => ({
      value,
      label: value.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      subcategories: (STANDARD_SUBCATEGORIES[value] ?? []).map((name) => ({ name, name_am: SUBCATEGORY_AMHARIC_MAP[name] ?? '' })),
    })),
    stock_statuses: STOCK_STATUSES,
    categories, services,
    cloudinary_ready: cloudinaryReady(),
  });
}));

/* ---------- list and read ---------- */

adminProductsRouter.get('/admin/products', asyncHandler(async (req, res) => {
  const { size, page, skip } = pageParams(req, 24, 100);
  const and: Prisma.ProductWhereInput[] = [];

  const visibility = q(req, 'visibility');
  if (visibility === 'active') and.push({ is_active: true });
  else if (visibility === 'hidden') and.push({ is_active: false });

  const sc = q(req, 'service_category');
  if (sc) and.push({ service_category: sc });
  const sub = q(req, 'subcategory');
  if (sub) and.push({ subcategory: { equals: sub, mode: 'insensitive' } });
  const stock = q(req, 'stock_status');
  if (stock) and.push({ stock_status: stock });

  for (const term of q(req, 'q').split(/\s+/).filter(Boolean)) {
    and.push({
      OR: ['name', 'name_am', 'sku', 'subcategory', 'material', 'product_type'].map((f) => ({
        [f]: { contains: term, mode: 'insensitive' as const },
      })),
    });
  }

  const where: Prisma.ProductWhereInput = and.length ? { AND: and } : {};
  const [count, rows, active, all] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where, orderBy: [{ updated_at: 'desc' }], skip, take: size,
      include: { images: true, _count: { select: { images: true } } },
    }),
    prisma.product.count({ where: { is_active: true } }),
    prisma.product.count(),
  ]);

  res.json({
    ...paginated(req, rows.map(productRow), count, page, size),
    counts: { active, hidden: all - active, all },
  });
}));

adminProductsRouter.get('/admin/products/:ref', asyncHandler(async (req, res) => {
  const p = await loadProduct(String(req.params.ref));
  const [quotes, order_items] = await Promise.all([
    prisma.quote.count({ where: { product_id: p.id } }),
    prisma.orderItem.count({ where: { product_id: p.id } }),
  ]);
  res.json(productDetail(p, { quotes, order_items }));
}));

/* ---------- create, update, delete ---------- */

adminProductsRouter.post('/admin/products', asyncHandler(async (req, res) => {
  const input = parse(createSchema, req.body);
  await assertRelations(input);

  const data = toData(input) as Prisma.ProductUncheckedCreateInput;
  data.slug = (input.slug && slugify(input.slug)) || slugify(input.name) || null;
  data.sku = input.sku.toUpperCase();

  let created;
  try {
    created = await prisma.product.create({ data, include: detailInclude });
  } catch (err) {
    if (duplicateSku(err)) throw new HttpError(400, { detail: `SKU ${data.sku} is already used by another product.` });
    throw err;
  }
  await audit('PRODUCT_CREATE', 'Product', created.sku, { name: created.name, by: req.admin!.email });
  res.status(201).json(productDetail(created));
}));

adminProductsRouter.patch('/admin/products/:ref', asyncHandler(async (req, res) => {
  const current = await loadProduct(String(req.params.ref));
  const input = parse(updateSchema, req.body);
  if (!Object.keys(input).length) throw new HttpError(400, { detail: 'Nothing to update.' });
  await assertRelations(input);

  const data = toData(input);
  if (input.slug !== undefined) data.slug = slugify(String(input.slug)) || null;
  if (input.sku !== undefined) data.sku = String(input.sku).toUpperCase();

  try {
    await prisma.product.update({ where: { id: current.id }, data });
  } catch (err) {
    if (duplicateSku(err)) throw new HttpError(400, { detail: `SKU ${data.sku} is already used by another product.` });
    throw err;
  }
  await audit('PRODUCT_UPDATE', 'Product', current.sku, { fields: Object.keys(input), by: req.admin!.email });
  res.json(productDetail(await reload(current.id)));
}));

/**
 * Hard delete. Quotes and order items keep their denormalised product_name/product_code
 * and have their foreign key set to null, so history survives — but the catalog entry and
 * every one of its photos are gone for good. Hiding (is_active = false) is the reversible
 * option and is what the UI offers first.
 */
adminProductsRouter.delete('/admin/products/:ref', asyncHandler(async (req, res) => {
  const current = await loadProduct(String(req.params.ref));
  const [quotes, order_items] = await Promise.all([
    prisma.quote.count({ where: { product_id: current.id } }),
    prisma.orderItem.count({ where: { product_id: current.id } }),
  ]);

  // Remove the database row first: a failed Cloudinary call must not leave the product
  // half-deleted. Orphaned files cost storage; a half-deleted product corrupts the catalog.
  await prisma.product.delete({ where: { id: current.id } });
  for (const image of current.images) {
    if (image.public_id) await destroyUpload(image.public_id, 'image');
  }

  await audit('PRODUCT_DELETE', 'Product', current.sku, {
    name: current.name, images: current.images.length, detached_quotes: quotes, detached_order_items: order_items, by: req.admin!.email,
  });
  res.json({ detail: `${current.sku} deleted.`, detached: { quotes, order_items } });
}));

/* ---------- photos ---------- */

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const ALLOWED_IMAGE = new Set(['.png', '.jpg', '.jpeg', '.webp']);
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_IMAGE_BYTES + 1, files: 10 } }).any();

/**
 * Trust the bytes, not the file name. A renamed .exe passes an extension check; it does
 * not pass this. Products only ever take images, so the set is narrower than the one the
 * quote-attachment route uses.
 */
function looksLikeImage(ext: string, b: Buffer): boolean {
  if (ext === '.png') return b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (ext === '.jpg' || ext === '.jpeg') return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  if (ext === '.webp') return b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP';
  return false;
}

adminProductsRouter.post('/admin/products/:ref/images', (req, res, next) => {
  upload(req, res, (err: unknown) => {
    if (!err) return next();
    const tooBig = err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE';
    res.status(400).json({ detail: tooBig ? 'Each picture must be 10MB or smaller.' : 'Could not read the upload.' });
  });
}, asyncHandler(async (req, res) => {
  const current = await loadProduct(String(req.params.ref));
  const files = (req.files as Express.Multer.File[] | undefined) ?? [];
  if (!files.length) throw new HttpError(400, { detail: 'Choose at least one picture.' });
  if (!cloudinaryReady()) throw new HttpError(503, { detail: 'Cloudinary is not configured on the server, so pictures cannot be stored.' });

  // Validate everything before uploading anything, so a bad third file does not leave two
  // strays on Cloudinary.
  const checked = files.map((f) => {
    const safe = path.basename(f.originalname || '').replace(/[^\w.\- ]+/g, '_').slice(0, 255) || 'photo';
    const ext = path.extname(safe).toLowerCase();
    if (!ALLOWED_IMAGE.has(ext)) throw new HttpError(400, { detail: `“${safe}” is not a PNG, JPG or WEBP image.` });
    if (f.size <= 0) throw new HttpError(400, { detail: `“${safe}” is empty.` });
    if (f.size > MAX_IMAGE_BYTES) throw new HttpError(400, { detail: `“${safe}” is larger than 10MB.` });
    if (!looksLikeImage(ext, f.buffer)) throw new HttpError(400, { detail: `“${safe}” could not be verified as a real image.` });
    return { file: f, safe };
  });

  const existing = current.images.length;
  let nextOrder = current.images.reduce((max, i) => Math.max(max, i.order), -1) + 1;
  const uploaded: { public_id: string }[] = [];
  try {
    for (const { file, safe } of checked) {
      const up = await uploadBuffer(file.buffer, 'products', `${current.sku}_${safe}`);
      uploaded.push({ public_id: up.public_id });
      await prisma.productImage.create({
        data: {
          product_id: current.id, image: up.url, public_id: up.public_id,
          // The first picture a product ever gets becomes its main one; later uploads queue behind.
          is_primary: existing === 0 && nextOrder === 0,
          order: nextOrder,
        },
      });
      nextOrder += 1;
    }
  } catch (err) {
    for (const u of uploaded) await destroyUpload(u.public_id, 'image');
    throw err;
  }

  await audit('PRODUCT_PHOTO_ADD', 'Product', current.sku, { count: checked.length, by: req.admin!.email });
  res.status(201).json(productDetail(await reload(current.id)));
}));

const imagePatchSchema = z.object({
  is_primary: z.boolean().optional(),
  caption: str(150).nullable().optional(),
});

adminProductsRouter.patch('/admin/products/:ref/images/:imageId', asyncHandler(async (req, res) => {
  const current = await loadProduct(String(req.params.ref));
  const imageId = String(req.params.imageId);
  const image = current.images.find((i) => i.id === imageId);
  if (!image) throw new HttpError(404, { detail: 'Picture not found on this product.' });

  const input = parse(imagePatchSchema, req.body);
  if (input.is_primary) {
    // Exactly one main picture: clear the rest in the same transaction as setting this one.
    await prisma.$transaction([
      prisma.productImage.updateMany({ where: { product_id: current.id }, data: { is_primary: false } }),
      prisma.productImage.update({ where: { id: image.id }, data: { is_primary: true } }),
    ]);
  } else if (input.is_primary === false) {
    throw new HttpError(400, { detail: 'Choose another picture as the main one instead of unsetting this one.' });
  }
  if (input.caption !== undefined) {
    await prisma.productImage.update({ where: { id: image.id }, data: { caption: input.caption || null } });
  }

  await audit('PRODUCT_PHOTO_UPDATE', 'Product', current.sku, { image: image.id, by: req.admin!.email });
  res.json(productDetail(await reload(current.id)));
}));

adminProductsRouter.delete('/admin/products/:ref/images/:imageId', asyncHandler(async (req, res) => {
  const current = await loadProduct(String(req.params.ref));
  const imageId = String(req.params.imageId);
  const image = current.images.find((i) => i.id === imageId);
  if (!image) throw new HttpError(404, { detail: 'Picture not found on this product.' });

  await prisma.productImage.delete({ where: { id: image.id } });
  // Rows from the Django era carry no public_id. Deleting by a public_id guessed from the
  // URL could destroy an unrelated asset, so those files are left on Cloudinary.
  if (image.public_id) await destroyUpload(image.public_id, 'image');

  // Close the gap in the ordering, and make sure a product never ends up with photos but
  // no main one.
  const remaining = sortImages(current.images.filter((i) => i.id !== image.id));
  await prisma.$transaction(
    remaining.map((i, index) =>
      prisma.productImage.update({
        where: { id: i.id },
        data: { order: index, is_primary: image.is_primary ? index === 0 : i.is_primary },
      })
    )
  );

  await audit('PRODUCT_PHOTO_DELETE', 'Product', current.sku, { image: image.id, by: req.admin!.email });
  res.json(productDetail(await reload(current.id)));
}));

const reorderSchema = z.object({ ids: z.array(uuid).min(1, 'Send the pictures in their new order.') });

adminProductsRouter.put('/admin/products/:ref/images/order', asyncHandler(async (req, res) => {
  const current = await loadProduct(String(req.params.ref));
  const { ids } = parse(reorderSchema, req.body);

  const known = new Set(current.images.map((i) => i.id));
  if (ids.length !== known.size || ids.some((id) => !known.has(id))) {
    throw new HttpError(400, { detail: 'Send every picture of this product exactly once.' });
  }

  await prisma.$transaction(
    ids.map((id, index) => prisma.productImage.update({ where: { id }, data: { order: index } }))
  );
  await audit('PRODUCT_PHOTO_REORDER', 'Product', current.sku, { by: req.admin!.email });
  res.json(productDetail(await reload(current.id)));
}));
