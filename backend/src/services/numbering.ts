import { prisma } from '../db.js';

type Db = Pick<typeof prisma, 'quote' | 'order' | 'productionJob'>;

/** QT-2026-0001, HW-2026-0001, JOB-2026-0001 (same scheme as the Django models). */
async function next(prefix: string, lastNumber: string | undefined, fallbackCount: () => Promise<number>) {
  const year = new Date().getFullYear();
  let seq = 1;
  if (lastNumber) seq = (parseInt(lastNumber.split('-').pop() ?? '', 10) || (await fallbackCount())) + 1;
  return `${prefix}-${year}-${String(seq).padStart(4, '0')}`;
}
const yr = () => new Date().getFullYear();

export async function nextQuoteNumber(db: Db = prisma) {
  const last = await db.quote.findFirst({ where: { quote_number: { startsWith: `QT-${yr()}` } }, orderBy: { created_at: 'desc' } });
  return next('QT', last?.quote_number, () => db.quote.count());
}
export async function nextOrderNumber(db: Db = prisma) {
  const last = await db.order.findFirst({ where: { order_number: { startsWith: `HW-${yr()}` } }, orderBy: { created_at: 'desc' } });
  return next('HW', last?.order_number, () => db.order.count());
}
export async function nextJobCode(db: Db = prisma) {
  const last = await db.productionJob.findFirst({ where: { job_code: { startsWith: `JOB-${yr()}` } }, orderBy: { created_at: 'desc' } });
  return next('JOB', last?.job_code, () => db.productionJob.count());
}
