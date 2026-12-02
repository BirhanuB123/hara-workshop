import { Composer, Context, InlineKeyboard } from 'grammy';
import { prisma } from '../db.js';
import { env } from '../config.js';
import { cloudinaryReady, uploadBuffer } from '../lib/cloudinary.js';
import { isEnvAdmin, roleOf, type Role } from './auth.js';
import { HTML, esc, etb, orderCard, orderLabel, quoteCard, quoteLabel, when } from './format.js';
import { notifyCustomerOrder, notifyCustomerQuote } from './notify.js';
import {
  ORDER_DONE, ORDER_FLOW, QUOTE_CLOSED, WorkflowError, audit, convertQuoteToOrder, markUnderReview, proposePrice, rejectQuote, setOrderStatus, type Actor,
} from '../services/workflow.js';

export const staff = new Composer<Context>();

/* ---------- access ---------- */
type Who = { role: Exclude<Role, null>; actor: Actor };
async function guard(ctx: Context, need: 'staff' | 'admin'): Promise<Who | null> {
  const from = ctx.from;
  const role = from ? await roleOf(from.id) : null;
  if (!from || !role || (need === 'admin' && role !== 'admin')) {
    if (ctx.callbackQuery) await ctx.answerCallbackQuery({ text: 'Not authorised', show_alert: true });
    else await ctx.reply(`⛔ Not authorised.${role ? ' This needs an admin.' : ''}\nYour Telegram ID: <code>${from?.id ?? '?'}</code>`, HTML);
    return null;
  }
  return { role, actor: { label: `${from.first_name ?? ''} (${from.username ? '@' + from.username : from.id})`.trim(), telegram_id: String(from.id) } };
}
const arg = (ctx: Context) => String(ctx.match ?? '').trim();
const fail = (ctx: Context, err: unknown) => {
  const msg = err instanceof WorkflowError ? err.message : 'Something went wrong. Please try again.';
  if (!(err instanceof WorkflowError)) console.error('[bot] staff action failed:', err);
  return ctx.callbackQuery ? ctx.answerCallbackQuery({ text: msg, show_alert: true }) : ctx.reply(`⚠️ ${esc(msg)}`, HTML);
};
const normQuote = (a: string) => (/^\d+$/.test(a) ? `QT-${new Date().getFullYear()}-${a.padStart(4, '0')}` : a.toUpperCase());
const normOrder = (a: string) => (/^\d+$/.test(a) ? `HW-${new Date().getFullYear()}-${a.padStart(4, '0')}` : a.toUpperCase());

/* ---------- cards ---------- */
async function quoteView(number: string, role: Role) {
  const q = await prisma.quote.findUnique({ where: { quote_number: number }, include: { _count: { select: { attachments: true } } } });
  if (!q) return null;
  const kb = new InlineKeyboard();
  if (q.status === 'SUBMITTED') kb.text('🔍 Mark under review', `q:rev:${number}`).row();
  const base = Number(q.estimated_baseline_amount ?? 0);
  if (role === 'admin' && !QUOTE_CLOSED.includes(q.status)) {
    if (base > 0 && q.status !== 'PRICE_PROPOSED') kb.text(`💰 Propose ${etb(base)}`, `q:base:${number}`).row();
    kb.text('✅ Convert to order', `q:conv:${number}`).text('❌ Reject', `q:rej:${number}`);
  }
  let text = quoteCard(q, q._count.attachments);
  if (role === 'admin' && !QUOTE_CLOSED.includes(q.status) && Number(q.total_amount) <= 0) text += `\n\n<i>Set a price:</i> <code>/price ${number} 25000</code>`;
  return { text, kb, quote: q };
}
async function orderView(number: string, role: Role) {
  const o = await prisma.order.findUnique({ where: { order_number: number }, include: { production_job: true } });
  if (!o) return null;
  const kb = new InlineKeyboard();
  if (!ORDER_DONE.includes(o.status)) {
    const i = (ORDER_FLOW as readonly string[]).indexOf(o.status);
    const next = i >= 0 && i < ORDER_FLOW.length - 1 ? ORDER_FLOW[i + 1] : o.status === 'PENDING' ? 'CONFIRMED' : null;
    if (next) kb.text(`➡ ${orderLabel(next)}`, `o:next:${number}`).row();
    if (role === 'admin') kb.text('🚫 Cancel order', `o:cancel:${number}`);
  }
  return { text: orderCard(o, o.production_job), kb };
}
const show = async (ctx: Context, v: { text: string; kb: InlineKeyboard } | null, notFound = 'Not found.') =>
  v ? ctx.reply(v.text, { ...HTML, reply_markup: v.kb }) : ctx.reply(notFound);
async function refresh(ctx: Context, v: { text: string; kb: InlineKeyboard } | null) {
  if (!v) return;
  await ctx.editMessageText(v.text, { ...HTML, reply_markup: v.kb }).catch(() => ctx.reply(v.text, { ...HTML, reply_markup: v.kb }));
}

/* ---------- anyone ---------- */
staff.command('whoami', (ctx) => ctx.reply(`Your Telegram ID: <code>${ctx.from?.id}</code>\nChat ID: <code>${ctx.chat.id}</code>`, HTML));

staff.command('help', async (ctx) => {
  const role = ctx.from ? await roleOf(ctx.from.id) : null;
  if (!role) return void (await ctx.reply('👋 <b>Hara Workshop</b>\n/myorders – your requests and orders\n/status QT-2026-0001 – check a request\n/whoami – your Telegram ID\n\n<i>/myorders – ጥያቄዎችዎና ትዕዛዞችዎ · /status – ሁኔታ ለማየት</i>', HTML));
  const lines = [
    '<b>Staff commands</b>',
    '/quotes – open quotes · /quote QT-… – one quote',
    '/orders – active orders · /order HW-… – one order',
    '/find text – search name, phone or number',
    '/today – summary · /product SKU – product card',
    ...(role === 'admin' ? [
      '\n<b>Admin</b>',
      '/price QT-… 28000 – send a price to the customer',
      '/convert QT-… · /reject QT-…',
      '/product SKU price 12000 · stock in|made|out · hide|show',
      '📷 Send a photo with the SKU as caption to add a product picture',
      '/staff · /staff add ID Name [admin|staff] · /staff remove ID',
    ] : []),
    '\nShort numbers work too: <code>/quote 3</code> means this year’s QT-…-0003.',
  ];
  await ctx.reply(lines.join('\n'), HTML);
});

/* ---------- quotes ---------- */
staff.command('quotes', async (ctx) => {
  if (!(await guard(ctx, 'staff'))) return;
  const rows = await prisma.quote.findMany({ where: { status: { in: ['SUBMITTED', 'UNDER_REVIEW', 'PRICE_PROPOSED'] } }, orderBy: { created_at: 'desc' }, take: 10 });
  if (!rows.length) return void (await ctx.reply('No open quotes 🎉'));
  const kb = new InlineKeyboard();
  rows.forEach((q) => kb.text(`${q.quote_number} · ${q.customer_name.slice(0, 18)} · ${quoteLabel(q.status)}`, `q:view:${q.quote_number}`).row());
  await ctx.reply(`<b>${rows.length} open quote${rows.length > 1 ? 's' : ''}</b> (newest first)`, { ...HTML, reply_markup: kb });
});
staff.command('quote', async (ctx) => {
  const who = await guard(ctx, 'staff'); if (!who) return;
  if (!arg(ctx)) return void (await ctx.reply('Usage: /quote QT-2026-0003'));
  await show(ctx, await quoteView(normQuote(arg(ctx)), who.role), 'Quote not found.');
});
staff.command('price', async (ctx) => {
  const who = await guard(ctx, 'admin'); if (!who) return;
  const [num, amt] = arg(ctx).split(/\s+/);
  if (!num || !amt) return void (await ctx.reply('Usage: /price QT-2026-0003 28000'));
  try {
    const q = await proposePrice(normQuote(num), Number(amt.replace(/[, ]/g, '')), who.actor);
    const sent = await notifyCustomerQuote(q, 'PRICE');
    await ctx.reply(`💰 ${esc(q.quote_number)} priced at <b>${etb(q.total_amount)}</b>.\n${sent ? 'The customer was sent the offer with Accept / Decline buttons.' : 'The customer is not linked on Telegram, so contact them directly.'}`, HTML);
  } catch (err) { await fail(ctx, err); }
});
const confirmKb = (yes: string, no: string) => new InlineKeyboard().text('Yes, do it', yes).text('Cancel', no);
staff.command('convert', async (ctx) => {
  if (!(await guard(ctx, 'admin'))) return;
  const n = normQuote(arg(ctx));
  await ctx.reply(`Convert <b>${esc(n)}</b> into an order?`, { ...HTML, reply_markup: confirmKb(`q:conv!:${n}`, `q:view:${n}`) });
});
staff.command('reject', async (ctx) => {
  if (!(await guard(ctx, 'admin'))) return;
  const n = normQuote(arg(ctx));
  await ctx.reply(`Reject <b>${esc(n)}</b>? The customer will be told the request is closed.`, { ...HTML, reply_markup: confirmKb(`q:rej!:${n}`, `q:view:${n}`) });
});

staff.callbackQuery(/^q:(view|rev|base|conv|conv!|rej|rej!):(.+)$/, async (ctx) => {
  const [, action, number] = ctx.match as RegExpMatchArray;
  const needAdmin = !['view', 'rev'].includes(action);
  const who = await guard(ctx, needAdmin ? 'admin' : 'staff'); if (!who) return;
  try {
    if (action === 'view') { await ctx.answerCallbackQuery(); return void (await show(ctx, await quoteView(number, who.role), 'Quote not found.')); }
    if (action === 'rev') {
      const q = await markUnderReview(number, who.actor); await ctx.answerCallbackQuery({ text: 'Marked under review' });
      await notifyCustomerQuote(q, 'REVIEW'); return void (await refresh(ctx, await quoteView(number, who.role)));
    }
    if (action === 'base') {
      const cur = await prisma.quote.findUnique({ where: { quote_number: number } });
      const q = await proposePrice(number, Number(cur?.estimated_baseline_amount ?? 0), who.actor); await ctx.answerCallbackQuery({ text: 'Price sent' });
      const sent = await notifyCustomerQuote(q, 'PRICE'); await refresh(ctx, await quoteView(number, who.role));
      if (!sent) await ctx.reply('ℹ️ The customer is not linked on Telegram. Contact them directly.'); return;
    }
    if (action === 'conv' || action === 'rej') {
      await ctx.answerCallbackQuery();
      return void (await ctx.reply(action === 'conv' ? `Convert <b>${esc(number)}</b> into an order?` : `Reject <b>${esc(number)}</b>?`, { ...HTML, reply_markup: confirmKb(`q:${action}!:${number}`, `q:view:${number}`) }));
    }
    if (action === 'conv!') {
      const order = await convertQuoteToOrder(number, who.actor); await ctx.answerCallbackQuery({ text: 'Order created' });
      await notifyCustomerQuote({ ...(await prisma.quote.findUnique({ where: { quote_number: number } }))! }, 'CONVERTED', order.order_number);
      return void (await ctx.editMessageText(`✅ <b>${esc(number)}</b> became order <b>${esc(order.order_number)}</b>.`, { ...HTML, reply_markup: new InlineKeyboard().text('Open order', `o:view:${order.order_number}`) }));
    }
    const q = await rejectQuote(number, who.actor); await ctx.answerCallbackQuery({ text: 'Rejected' });
    await notifyCustomerQuote(q, 'CLOSED');
    await ctx.editMessageText(`❌ <b>${esc(number)}</b> was rejected.`, HTML);
  } catch (err) { await fail(ctx, err); }
});

/* ---------- orders ---------- */
staff.command('orders', async (ctx) => {
  if (!(await guard(ctx, 'staff'))) return;
  const rows = await prisma.order.findMany({ where: { status: { notIn: ORDER_DONE } }, orderBy: { created_at: 'desc' }, take: 10 });
  if (!rows.length) return void (await ctx.reply('No active orders.'));
  const kb = new InlineKeyboard();
  rows.forEach((o) => kb.text(`${o.order_number} · ${o.customer_name.slice(0, 18)} · ${orderLabel(o.status)}`, `o:view:${o.order_number}`).row());
  await ctx.reply(`<b>${rows.length} active order${rows.length > 1 ? 's' : ''}</b>`, { ...HTML, reply_markup: kb });
});
staff.command('order', async (ctx) => {
  const who = await guard(ctx, 'staff'); if (!who) return;
  if (!arg(ctx)) return void (await ctx.reply('Usage: /order HW-2026-0001'));
  await show(ctx, await orderView(normOrder(arg(ctx)), who.role), 'Order not found.');
});
staff.callbackQuery(/^o:(view|next|cancel|cancel!):(.+)$/, async (ctx) => {
  const [, action, number] = ctx.match as RegExpMatchArray;
  const who = await guard(ctx, action.startsWith('cancel') ? 'admin' : 'staff'); if (!who) return;
  try {
    if (action === 'view') { await ctx.answerCallbackQuery(); return void (await show(ctx, await orderView(number, who.role), 'Order not found.')); }
    if (action === 'cancel') {
      await ctx.answerCallbackQuery();
      return void (await ctx.reply(`Cancel order <b>${esc(number)}</b>?`, { ...HTML, reply_markup: confirmKb(`o:cancel!:${number}`, `o:view:${number}`) }));
    }
    const { order } = await setOrderStatus(number, action === 'next' ? 'NEXT' : 'CANCELLED', who.actor);
    await ctx.answerCallbackQuery({ text: orderLabel(order.status) });
    const sent = await notifyCustomerOrder(order);
    await refresh(ctx, await orderView(number, who.role));
    if (!sent && order.telegram_chat_id === '') await ctx.reply('ℹ️ This customer is not linked on Telegram, so no message was sent.');
  } catch (err) { await fail(ctx, err); }
});

/* ---------- search and summary ---------- */
staff.command('find', async (ctx) => {
  if (!(await guard(ctx, 'staff'))) return;
  const text = arg(ctx);
  if (text.length < 2) return void (await ctx.reply('Usage: /find Abebe  or  /find 0911'));
  const ci = { contains: text, mode: 'insensitive' as const };
  const [quotes, orders] = await Promise.all([
    prisma.quote.findMany({ where: { OR: [{ quote_number: ci }, { customer_name: ci }, { customer_phone: ci }, { project_title: ci }] }, orderBy: { created_at: 'desc' }, take: 5 }),
    prisma.order.findMany({ where: { OR: [{ order_number: ci }, { customer_name: ci }, { customer_phone: ci }] }, orderBy: { created_at: 'desc' }, take: 5 }),
  ]);
  if (!quotes.length && !orders.length) return void (await ctx.reply(`Nothing found for “${text}”.`));
  const kb = new InlineKeyboard();
  orders.forEach((o) => kb.text(`📦 ${o.order_number} · ${o.customer_name.slice(0, 18)}`, `o:view:${o.order_number}`).row());
  quotes.forEach((q) => kb.text(`📋 ${q.quote_number} · ${q.customer_name.slice(0, 18)}`, `q:view:${q.quote_number}`).row());
  await ctx.reply(`Results for “${esc(text)}”:`, { ...HTML, reply_markup: kb });
});

staff.command('today', async (ctx) => {
  if (!(await guard(ctx, 'staff'))) return;
  const now = new Date();
  const day = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - 3 * 3600 * 1000); // midnight in Addis Ababa (UTC+3)
  if (day > now) day.setUTCDate(day.getUTCDate() - 1);
  const [newQ, openQ, priced, active, done] = await Promise.all([
    prisma.quote.count({ where: { created_at: { gte: day } } }),
    prisma.quote.count({ where: { status: { in: ['SUBMITTED', 'UNDER_REVIEW'] } } }),
    prisma.quote.count({ where: { status: 'PRICE_PROPOSED' } }),
    prisma.order.count({ where: { status: { notIn: ORDER_DONE } } }),
    prisma.order.count({ where: { status: 'COMPLETED', updated_at: { gte: day } } }),
  ]);
  await ctx.reply(`📊 <b>Today</b> · ${when(now)}\nNew quotes: <b>${newQ}</b>\nWaiting for a price: <b>${openQ}</b>\nAwaiting customer answer: <b>${priced}</b>\nOrders in progress: <b>${active}</b>\nCompleted today: <b>${done}</b>`, HTML);
});

/* ---------- products ---------- */
const STOCK: Record<string, string> = { in: 'IN_STOCK', made: 'MADE_TO_ORDER', out: 'OUT_OF_STOCK' };
const productCard = (p: any) => `🛠 <b>${esc(p.name)}</b> · <code>${esc(p.sku)}</code>\n💰 ${etb(p.starting_price)}${p.unit ? ` / ${esc(p.unit)}` : ''}\n📦 ${esc(p.stock_status)} · ${p.is_active ? '✅ visible' : '🙈 hidden'}\n🖼 ${p._count.images} picture${p._count.images === 1 ? '' : 's'}`;
staff.command('product', async (ctx) => {
  const who = await guard(ctx, 'staff'); if (!who) return;
  const [sku, cmd, val] = arg(ctx).split(/\s+/);
  if (!sku) return void (await ctx.reply('Usage: /product CHR-001  ·  /product CHR-001 price 6500'));
  const find = () => prisma.product.findFirst({ where: { sku: { equals: sku, mode: 'insensitive' } }, include: { _count: { select: { images: true } } } });
  let p = await find();
  if (!p) return void (await ctx.reply('Product not found.'));
  if (cmd) {
    if (who.role !== 'admin') { await guard(ctx, 'admin'); return; }
    let data: Record<string, unknown> | null = null;
    if (cmd === 'price') { const n = Number((val ?? '').replace(/[, ]/g, '')); if (!(n > 0)) return void (await ctx.reply('Usage: /product CHR-001 price 6500')); data = { starting_price: n }; }
    else if (cmd === 'stock' && STOCK[val ?? '']) data = { stock_status: STOCK[val] };
    else if (cmd === 'hide' || cmd === 'show') data = { is_active: cmd === 'show' };
    if (!data) return void (await ctx.reply('Use: price N · stock in|made|out · hide · show'));
    await prisma.product.update({ where: { id: p.id }, data });
    await audit('PRODUCT_UPDATE', 'Product', p.sku, { ...data, by: who.actor.label, telegram_id: who.actor.telegram_id });
    p = (await find())!;
  }
  await ctx.reply(productCard(p), HTML);
});

// Photo with the SKU as caption -> Cloudinary -> product picture
staff.on('message:photo', async (ctx) => {
  const caption = (ctx.message.caption ?? '').trim();
  if (!caption) return;
  const who = await guard(ctx, 'admin'); if (!who) return;
  const [sku, flag] = caption.split(/\s+/);
  const product = await prisma.product.findFirst({ where: { sku: { equals: sku, mode: 'insensitive' } }, include: { _count: { select: { images: true } } } });
  if (!product) return void (await ctx.reply(`No product with SKU “${esc(sku)}”. Put the SKU as the photo caption.`, HTML));
  if (!cloudinaryReady()) return void (await ctx.reply('⚠️ Cloudinary is not configured on the server, so I cannot store pictures yet.'));
  try {
    const best = ctx.message.photo[ctx.message.photo.length - 1];
    const file = await ctx.api.getFile(best.file_id);
    const res = await fetch(`https://api.telegram.org/file/bot${env.TELEGRAM_BOT_TOKEN}/${file.file_path}`);
    const up = await uploadBuffer(Buffer.from(await res.arrayBuffer()), 'products', product.sku);
    const primary = product._count.images === 0 || flag?.toLowerCase() === 'primary';
    if (primary) await prisma.productImage.updateMany({ where: { product_id: product.id }, data: { is_primary: false } });
    await prisma.productImage.create({ data: { product: { connect: { id: product.id } }, image: up.url, is_primary: primary } });
    await audit('PRODUCT_PHOTO', 'Product', product.sku, { by: who.actor.label, telegram_id: who.actor.telegram_id, primary });
    await ctx.reply(`🖼 Picture added to <b>${esc(product.name)}</b>${primary ? ' (main picture)' : ''}.`, HTML);
  } catch (err) { console.error('[bot] photo upload failed:', err); await ctx.reply('⚠️ Could not save that picture. Please try again.'); }
});

/* ---------- team ---------- */
staff.command('staff', async (ctx) => {
  const who = await guard(ctx, 'admin'); if (!who) return;
  const [sub, id, ...rest] = arg(ctx).split(/\s+/).filter(Boolean);
  if (sub === 'add') {
    if (!/^\d{5,15}$/.test(id ?? '')) return void (await ctx.reply('Usage: /staff add 123456789 Samuel admin|staff\n(the person can send /whoami to the bot to see their ID)'));
    const role = rest[rest.length - 1] === 'admin' || rest[rest.length - 1] === 'staff' ? rest.pop()! : 'staff';
    const name = rest.join(' ').slice(0, 100);
    await prisma.botStaff.upsert({ where: { telegram_id: id }, update: { name, role, is_active: true }, create: { telegram_id: id, name, role } });
    await audit('STAFF_ADD', 'BotStaff', id, { role, by: who.actor.label });
    return void (await ctx.reply(`✅ ${esc(name || id)} added as <b>${role}</b>.`, HTML));
  }
  if (sub === 'remove') {
    if (!id) return void (await ctx.reply('Usage: /staff remove 123456789'));
    if (isEnvAdmin(id)) return void (await ctx.reply('That account is set in TELEGRAM_ADMIN_IDS on the server and cannot be removed here.'));
    const r = await prisma.botStaff.updateMany({ where: { telegram_id: id }, data: { is_active: false } });
    if (r.count) await audit('STAFF_REMOVE', 'BotStaff', id, { by: who.actor.label });
    return void (await ctx.reply(r.count ? '✅ Removed.' : 'No such staff member.'));
  }
  const rows = await prisma.botStaff.findMany({ where: { is_active: true }, orderBy: { created_at: 'asc' } });
  const envIds = env.TELEGRAM_ADMIN_IDS.split(',').map((s) => s.trim()).filter(Boolean);
  await ctx.reply(`<b>Team</b>\n${envIds.map((i) => `• <code>${i}</code> admin (server setting)`).join('\n')}${rows.length ? '\n' : ''}${rows.map((r) => `• <code>${r.telegram_id}</code> ${esc(r.name)} · ${r.role}`).join('\n')}\n\n/staff add ID Name admin|staff\n/staff remove ID`, HTML);
});
