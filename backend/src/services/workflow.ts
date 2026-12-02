/**
 * Business rules for quotes and orders, shared by the Telegram bot (and any future admin/API).
 * Mirrors the Django logic: propose_price, accept/convert_to_order (Order + OrderItem + ProductionJob), reject.
 */
import { Prisma } from '../generated/prisma/client.js';
import { prisma } from '../db.js';
import { nextJobCode, nextOrderNumber } from './numbering.js';

export class WorkflowError extends Error {}
export type Actor = { label: string; telegram_id?: string; byCustomer?: boolean };

export const ORDER_FLOW = ['ORDER_CONFIRMED', 'CONFIRMED', 'IN_PRODUCTION', 'QUALITY_CHECK', 'READY', 'DELIVERY', 'INSTALLATION', 'COMPLETED'] as const;
export const ORDER_DONE = ['COMPLETED', 'CANCELLED'];
export const QUOTE_CLOSED = ['CONVERTED_TO_ORDER', 'CUSTOMER_REJECTED', 'EXPIRED'];

/** Which production stage and progress each order status corresponds to. */
const JOB_FOR_STATUS: Record<string, [string, number]> = {
  ORDER_CONFIRMED: ['ORDER_CONFIRMED', 5], CONFIRMED: ['MATERIAL_PREP', 10], IN_PRODUCTION: ['FABRICATION', 40],
  QUALITY_CHECK: ['QUALITY_INSPECTION', 80], READY: ['READY_FOR_DELIVERY', 90], DELIVERY: ['READY_FOR_DELIVERY', 95],
  INSTALLATION: ['INSTALLATION', 98], COMPLETED: ['COMPLETED', 100],
};

export async function audit(action: string, resource: string, resource_id: string, metadata: Record<string, unknown>) {
  await prisma.auditLog.create({ data: { action, resource, resource_id, metadata: metadata as Prisma.InputJsonValue } }).catch(() => undefined);
}

export async function proposePrice(quote_number: string, amount: number, actor: Actor) {
  if (!Number.isFinite(amount) || amount <= 0 || amount > 1_000_000_000) throw new WorkflowError('Enter a valid amount, e.g. 28000.');
  const q = await prisma.quote.findUnique({ where: { quote_number } });
  if (!q) throw new WorkflowError(`Quote ${quote_number} was not found.`);
  if (QUOTE_CLOSED.includes(q.status)) throw new WorkflowError(`Quote ${quote_number} is already ${q.status.toLowerCase().replace(/_/g, ' ')}.`);
  const updated = await prisma.quote.update({
    where: { id: q.id },
    data: { materials_cost: amount, labor_cost: 0, transportation_cost: 0, installation_cost: 0, additional_charges: 0, discount: 0, subtotal: amount, total_amount: amount, status: 'PRICE_PROPOSED' },
  });
  await audit('PRICE_PROPOSAL', 'Quote', quote_number, { total_amount: amount, by: actor.label, telegram_id: actor.telegram_id });
  return updated;
}

export async function markUnderReview(quote_number: string, actor: Actor) {
  const q = await prisma.quote.findUnique({ where: { quote_number } });
  if (!q) throw new WorkflowError(`Quote ${quote_number} was not found.`);
  if (q.status !== 'SUBMITTED') throw new WorkflowError(`Quote ${quote_number} is ${q.status.toLowerCase().replace(/_/g, ' ')}.`);
  const updated = await prisma.quote.update({ where: { id: q.id }, data: { status: 'UNDER_REVIEW' } });
  await audit('QUOTE_REVIEW', 'Quote', quote_number, { by: actor.label, telegram_id: actor.telegram_id });
  return updated;
}

export async function rejectQuote(quote_number: string, actor: Actor) {
  const q = await prisma.quote.findUnique({ where: { quote_number } });
  if (!q) throw new WorkflowError(`Quote ${quote_number} was not found.`);
  if (q.status === 'CONVERTED_TO_ORDER') throw new WorkflowError('This quote has already become an order.');
  if (q.status === 'CUSTOMER_REJECTED') throw new WorkflowError('This quote is already closed.');
  const updated = await prisma.quote.update({ where: { id: q.id }, data: { status: 'CUSTOMER_REJECTED' } });
  await audit(actor.byCustomer ? 'QUOTE_DECLINE' : 'QUOTE_REJECT', 'Quote', quote_number, { by: actor.label, telegram_id: actor.telegram_id });
  return updated;
}

export async function convertQuoteToOrder(quote_number: string, actor: Actor) {
  const q = await prisma.quote.findUnique({ where: { quote_number }, include: { order: true } });
  if (!q) throw new WorkflowError(`Quote ${quote_number} was not found.`);
  if (q.order) throw new WorkflowError(`Order ${q.order.order_number} already exists for this quote.`);
  if (q.status === 'CONVERTED_TO_ORDER') throw new WorkflowError('This quotation has already been converted to an active order.');
  if (q.status === 'CUSTOMER_REJECTED') throw new WorkflowError('Cannot convert a rejected quotation to an order.');
  if (q.status === 'EXPIRED') throw new WorkflowError('Cannot convert an expired quotation to an order.');

  const total = q.total_amount;
  const qty = Math.max(q.quantity, 1);
  const delivery = q.delivery_address || q.site_location || 'Addis Ababa';

  for (let attempt = 0; ; attempt++) {
    try {
      const order = await prisma.$transaction(async (tx) => {
        const order_number = await nextOrderNumber(tx as never);
        const o = await tx.order.create({
          data: {
            order_number, quote_id: q.id, customer_id: q.customer_id, customer_name: q.customer_name, customer_phone: q.customer_phone,
            customer_email: q.customer_email, status: 'ORDER_CONFIRMED', total_amount: total, delivery_address: delivery,
            notes: `Auto-created from quote ${q.quote_number} (by ${actor.byCustomer ? 'Customer' : 'Admin'})`,
            telegram_chat_id: q.telegram_chat_id || '', telegram_linked_at: q.telegram_linked_at,
          },
        });
        await tx.orderItem.create({
          data: {
            order_id: o.id, item_title: q.project_title, description: `${q.service_type} - ${(q.description || '').slice(0, 100)}`,
            quantity: qty, unit_price: total.div(qty), total_price: total,
          },
        });
        await tx.productionJob.create({
          data: { order_id: o.id, job_code: await nextJobCode(tx as never), stage: 'ORDER_CONFIRMED', priority: 'MEDIUM', progress_percentage: 5, notes: `Production initiated for Order ${order_number}` },
        });
        await tx.quote.update({ where: { id: q.id }, data: { status: 'CONVERTED_TO_ORDER' } });
        return o;
      });
      await audit(actor.byCustomer ? 'QUOTE_ACCEPT' : 'ORDER_CONVERT', 'Quote', quote_number, { order_number: order.order_number, by: actor.label, telegram_id: actor.telegram_id });
      return order;
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002' && attempt < 2) continue; // number race
      throw err;
    }
  }
}

export async function setOrderStatus(order_number: string, target: string, actor: Actor) {
  const o = await prisma.order.findUnique({ where: { order_number } });
  if (!o) throw new WorkflowError(`Order ${order_number} was not found.`);
  if (ORDER_DONE.includes(o.status)) throw new WorkflowError(`Order ${order_number} is already ${o.status.toLowerCase()}.`);
  let status = target;
  if (target === 'NEXT') {
    const i = (ORDER_FLOW as readonly string[]).indexOf(o.status);
    status = i >= 0 && i < ORDER_FLOW.length - 1 ? ORDER_FLOW[i + 1] : o.status === 'PENDING' ? 'CONFIRMED' : '';
    if (!status) throw new WorkflowError('There is no next step for this order.');
  }
  if (status !== 'CANCELLED' && !(ORDER_FLOW as readonly string[]).includes(status)) throw new WorkflowError('Unknown order status.');
  const updated = await prisma.order.update({ where: { id: o.id }, data: { status } });
  const job = JOB_FOR_STATUS[status];
  if (job) await prisma.productionJob.updateMany({ where: { order_id: o.id }, data: { stage: job[0], progress_percentage: job[1] } });
  await audit('ORDER_STATUS', 'Order', order_number, { from: o.status, to: status, by: actor.label, telegram_id: actor.telegram_id });
  return { order: updated, previous: o.status };
}
