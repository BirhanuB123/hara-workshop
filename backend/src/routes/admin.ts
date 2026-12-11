import { Router, type Request } from 'express';
import type { Prisma } from '../generated/prisma/client.js';
import { prisma } from '../db.js';
import { HttpError, asyncHandler, clean, isUuid } from '../lib/http.js';
import { mediaUrl } from '../lib/media.js';
import { pageParams, paginated } from '../lib/pagination.js';
import { iso, money } from '../lib/serialize.js';
import { requireAdmin } from '../middleware/adminAuth.js';
import { notifyCustomerOrder, notifyCustomerQuote } from '../bot/notify.js';
import {
  ORDER_DONE, ORDER_FLOW, QUOTE_CLOSED, WorkflowError, audit, convertQuoteToOrder, markUnderReview, proposePrice, rejectQuote, setOrderStatus, type Actor,
} from '../services/workflow.js';

export const adminRouter = Router();
adminRouter.use('/admin', requireAdmin);

const actorOf = (req: Request): Actor => ({ label: `${req.admin!.name} <${req.admin!.email}>`, telegram_id: undefined });
const day = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : null);
const q = (req: Request, k: string) => (typeof req.query[k] === 'string' ? (req.query[k] as string).trim() : '');
const byRef = (ref: string, numberField: 'quote_number' | 'order_number') => (isUuid(ref) ? { id: ref } : { [numberField]: ref.toUpperCase() });

/* ---------- serializers ---------- */
const quoteRow = (x: any) => ({
  id: x.id, quote_number: x.quote_number, status: x.status, customer_name: x.customer_name, customer_phone: x.customer_phone,
  project_title: x.project_title, service_type: x.service_type, quantity: x.quantity, total_amount: money(x.total_amount),
  estimated_baseline_amount: money(x.estimated_baseline_amount), created_at: iso(x.created_at),
  telegram_linked: Boolean(x.telegram_chat_id), order_number: x.order?.order_number ?? null,
});
const quoteDetail = (x: any) => ({
  ...quoteRow(x),
  customer_email: x.customer_email, description: x.description, material_preference: x.material_preference,
  width_cm: money(x.width_cm), height_cm: money(x.height_cm), length_cm: money(x.length_cm), calculated_volume_m3: money(x.calculated_volume_m3, 4),
  product_name: x.product_name, product_code: x.product_code, product_image_url: x.product_image_url || null,
  delivery_required: x.delivery_required, installation_required: x.installation_required, delivery_address: x.delivery_address, site_location: x.site_location,
  preferred_completion_date: day(x.preferred_completion_date), expiration_date: day(x.expiration_date), customer_notes: x.customer_notes, workshop_notes: x.workshop_notes,
  subtotal: money(x.subtotal), updated_at: iso(x.updated_at),
  order: x.order ? { id: x.order.id, order_number: x.order.order_number, status: x.order.status } : null,
  attachments: (x.attachments ?? []).map((a: any) => ({ id: a.id, file_name: a.file_name, file: mediaUrl(a.file), created_at: iso(a.created_at) })),
});
const orderRow = (o: any) => ({
  id: o.id, order_number: o.order_number, status: o.status, customer_name: o.customer_name, customer_phone: o.customer_phone,
  total_amount: money(o.total_amount), paid_amount: money(o.paid_amount), created_at: iso(o.created_at),
  progress: o.production_job?.progress_percentage ?? null, telegram_linked: Boolean(o.telegram_chat_id),
});
const orderDetail = (o: any) => ({
  ...orderRow(o),
  customer_email: o.customer_email, delivery_address: o.delivery_address, notes: o.notes, updated_at: iso(o.updated_at),
  quote: o.quote ? { id: o.quote.id, quote_number: o.quote.quote_number } : null,
  production: o.production_job ? { job_code: o.production_job.job_code, stage: o.production_job.stage, progress: o.production_job.progress_percentage } : null,
  items: (o.items ?? []).map((i: any) => ({ id: i.id, title: i.item_title, description: i.description, quantity: i.quantity, unit_price: money(i.unit_price), total_price: money(i.total_price) })),
  next_status: (() => { const i = (ORDER_FLOW as readonly string[]).indexOf(o.status); return i >= 0 && i < ORDER_FLOW.length - 1 ? ORDER_FLOW[i + 1] : o.status === 'PENDING' ? 'CONFIRMED' : null; })(),
});

const loadQuote = async (ref: string) => {
  const x = await prisma.quote.findFirst({ where: byRef(ref, 'quote_number') as Prisma.QuoteWhereInput, include: { attachments: true, order: true } });
  if (!x) throw new HttpError(404, { detail: 'Quote not found.' });
  return x;
};
const loadOrder = async (ref: string) => {
  const o = await prisma.order.findFirst({ where: byRef(ref, 'order_number') as Prisma.OrderWhereInput, include: { items: true, production_job: true, quote: true } });
  if (!o) throw new HttpError(404, { detail: 'Order not found.' });
  return o;
};
const wrap = (e: unknown) => (e instanceof WorkflowError ? new HttpError(400, { detail: e.message }) : e);

/* ---------- dashboard ---------- */
adminRouter.get('/admin/dashboard', asyncHandler(async (_req, res) => {
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1) - 3 * 3600 * 1000); // Addis Ababa month start
  const [new7d, awaitingPrice, stale, awaitingCustomer, active, doneMonth, recentQuotes, recentOrders] = await Promise.all([
    prisma.quote.count({ where: { created_at: { gte: new Date(now.getTime() - 7 * 86400e3) } } }),
    prisma.quote.count({ where: { status: { in: ['SUBMITTED', 'UNDER_REVIEW'] } } }),
    prisma.quote.count({ where: { status: 'SUBMITTED', created_at: { lt: new Date(now.getTime() - 86400e3) } } }),
    prisma.quote.count({ where: { status: 'PRICE_PROPOSED' } }),
    prisma.order.findMany({ where: { status: { notIn: ORDER_DONE } }, select: { total_amount: true, paid_amount: true } }),
    prisma.order.count({ where: { status: 'COMPLETED', updated_at: { gte: monthStart } } }),
    prisma.quote.findMany({ orderBy: { created_at: 'desc' }, take: 6, include: { order: true } }),
    prisma.order.findMany({ orderBy: { created_at: 'desc' }, take: 6, include: { production_job: true } }),
  ]);
  const sum = (f: (o: { total_amount: any; paid_amount: any }) => number) => active.reduce((n, o) => n + f(o), 0);
  res.json({
    quotes: { new_last_7_days: new7d, awaiting_price: awaitingPrice, waiting_over_24h: stale, awaiting_customer: awaitingCustomer },
    orders: { active: active.length, completed_this_month: doneMonth, value_in_progress: sum((o) => Number(o.total_amount)).toFixed(2), balance_due: sum((o) => Number(o.total_amount) - Number(o.paid_amount)).toFixed(2) },
    recent_quotes: recentQuotes.map(quoteRow), recent_orders: recentOrders.map(orderRow),
  });
}));

/* ---------- quotes ---------- */
adminRouter.get('/admin/quotes', asyncHandler(async (req, res) => {
  const { size, page, skip } = pageParams(req, 25, 100);
  const and: Prisma.QuoteWhereInput[] = [];
  const status = q(req, 'status');
  if (status === 'open') and.push({ status: { in: ['SUBMITTED', 'UNDER_REVIEW', 'PRICE_PROPOSED'] } });
  else if (status) and.push({ status: { in: status.split(',') } });
  for (const t of q(req, 'q').split(/\s+/).filter(Boolean))
    and.push({ OR: ['quote_number', 'customer_name', 'customer_phone', 'customer_email', 'project_title'].map((f) => ({ [f]: { contains: t, mode: 'insensitive' as const } })) });
  const where: Prisma.QuoteWhereInput = and.length ? { AND: and } : {};
  const [count, rows, groups] = await Promise.all([
    prisma.quote.count({ where }),
    prisma.quote.findMany({ where, orderBy: { created_at: 'desc' }, skip, take: size, include: { order: true } }),
    prisma.quote.groupBy({ by: ['status'], _count: { _all: true } }),
  ]);
  const counts: Record<string, number> = Object.fromEntries(groups.map((g) => [g.status, g._count._all]));
  counts.open = (counts.SUBMITTED ?? 0) + (counts.UNDER_REVIEW ?? 0) + (counts.PRICE_PROPOSED ?? 0);
  counts.all = groups.reduce((n, g) => n + g._count._all, 0);
  res.json({ ...paginated(req, rows.map(quoteRow), count, page, size), counts });
}));

adminRouter.get('/admin/quotes/:ref', asyncHandler(async (req, res) => { res.json(quoteDetail(await loadQuote(String(req.params.ref)))); }));

adminRouter.post('/admin/quotes/:ref/review', asyncHandler(async (req, res) => {
  const cur = await loadQuote(String(req.params.ref));
  try { const upd = await markUnderReview(cur.quote_number, actorOf(req)); const notified = await notifyCustomerQuote(upd, 'REVIEW'); res.json({ ...quoteDetail(await loadQuote(cur.id)), notified }); }
  catch (e) { throw wrap(e); }
}));
adminRouter.post('/admin/quotes/:ref/price', asyncHandler(async (req, res) => {
  const cur = await loadQuote(String(req.params.ref));
  const amount = Number(String(req.body?.amount ?? '').replace(/[, ]/g, ''));
  try { const upd = await proposePrice(cur.quote_number, amount, actorOf(req)); const notified = await notifyCustomerQuote(upd, 'PRICE'); res.json({ ...quoteDetail(await loadQuote(cur.id)), notified }); }
  catch (e) { throw wrap(e); }
}));
adminRouter.post('/admin/quotes/:ref/convert', asyncHandler(async (req, res) => {
  const cur = await loadQuote(String(req.params.ref));
  try {
    const order = await convertQuoteToOrder(cur.quote_number, actorOf(req));
    const notified = await notifyCustomerQuote(await prisma.quote.findUniqueOrThrow({ where: { id: cur.id } }), 'CONVERTED', order.order_number);
    res.json({ ...quoteDetail(await loadQuote(cur.id)), notified });
  } catch (e) { throw wrap(e); }
}));
adminRouter.post('/admin/quotes/:ref/reject', asyncHandler(async (req, res) => {
  const cur = await loadQuote(String(req.params.ref));
  try { const upd = await rejectQuote(cur.quote_number, actorOf(req)); const notified = await notifyCustomerQuote(upd, 'CLOSED'); res.json({ ...quoteDetail(await loadQuote(cur.id)), notified }); }
  catch (e) { throw wrap(e); }
}));
adminRouter.patch('/admin/quotes/:ref', asyncHandler(async (req, res) => {
  const cur = await loadQuote(String(req.params.ref));
  const notes = clean(req.body?.workshop_notes);
  if (notes.length > 5000) throw new HttpError(400, { detail: 'Notes are limited to 5000 characters.' });
  await prisma.quote.update({ where: { id: cur.id }, data: { workshop_notes: notes } });
  await audit('QUOTE_NOTES', 'Quote', cur.quote_number, { by: req.admin!.email });
  res.json(quoteDetail(await loadQuote(cur.id)));
}));

/* ---------- orders ---------- */
adminRouter.get('/admin/orders', asyncHandler(async (req, res) => {
  const { size, page, skip } = pageParams(req, 25, 100);
  const and: Prisma.OrderWhereInput[] = [];
  const status = q(req, 'status');
  if (status === 'active') and.push({ status: { notIn: ORDER_DONE } });
  else if (status === 'done') and.push({ status: { in: ORDER_DONE } });
  else if (status) and.push({ status: { in: status.split(',') } });
  for (const t of q(req, 'q').split(/\s+/).filter(Boolean))
    and.push({ OR: ['order_number', 'customer_name', 'customer_phone'].map((f) => ({ [f]: { contains: t, mode: 'insensitive' as const } })) });
  const where: Prisma.OrderWhereInput = and.length ? { AND: and } : {};
  const [count, rows, active, all] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({ where, orderBy: { created_at: 'desc' }, skip, take: size, include: { production_job: true } }),
    prisma.order.count({ where: { status: { notIn: ORDER_DONE } } }), prisma.order.count(),
  ]);
  res.json({ ...paginated(req, rows.map(orderRow), count, page, size), counts: { active, done: all - active, all } });
}));
adminRouter.get('/admin/orders/:ref', asyncHandler(async (req, res) => { res.json(orderDetail(await loadOrder(String(req.params.ref)))); }));

adminRouter.post('/admin/orders/:ref/status', asyncHandler(async (req, res) => {
  const cur = await loadOrder(String(req.params.ref));
  const target = clean(req.body?.status).toUpperCase() || 'NEXT';
  try {
    const { order } = await setOrderStatus(cur.order_number, target, actorOf(req));
    const notified = await notifyCustomerOrder(order);
    res.json({ ...orderDetail(await loadOrder(cur.id)), notified });
  } catch (e) { throw wrap(e); }
}));
adminRouter.patch('/admin/orders/:ref', asyncHandler(async (req, res) => {
  const cur = await loadOrder(String(req.params.ref));
  const data: Prisma.OrderUpdateInput = {};
  if (req.body?.paid_amount !== undefined) {
    const paid = Number(String(req.body.paid_amount).replace(/[, ]/g, ''));
    if (!Number.isFinite(paid) || paid < 0) throw new HttpError(400, { detail: 'Enter a valid amount paid.' });
    if (paid > Number(cur.total_amount)) throw new HttpError(400, { detail: 'The amount paid cannot be more than the order total.' });
    data.paid_amount = paid;
  }
  if (req.body?.notes !== undefined) { const n = clean(req.body.notes); if (n.length > 5000) throw new HttpError(400, { detail: 'Notes are limited to 5000 characters.' }); data.notes = n; }
  if (!Object.keys(data).length) throw new HttpError(400, { detail: 'Nothing to update.' });
  await prisma.order.update({ where: { id: cur.id }, data });
  await audit('ORDER_UPDATE', 'Order', cur.order_number, { ...(data.paid_amount !== undefined ? { paid_amount: Number(data.paid_amount) } : {}), by: req.admin!.email });
  res.json(orderDetail(await loadOrder(cur.id)));
}));
