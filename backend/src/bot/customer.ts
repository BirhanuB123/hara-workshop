import { Composer, Context, InlineKeyboard } from 'grammy';
import { prisma } from '../db.js';
import { roleOf } from './auth.js';
import { HTML, bi, esc, etb, orderLabel, quoteLabel } from './format.js';
import { notifyStaff } from './notify.js';
import { WorkflowError, convertQuoteToOrder, rejectQuote } from '../services/workflow.js';

export const customer = new Composer<Context>();
const chatOf = (ctx: Context) => String(ctx.chat?.id ?? '');

const WELCOME = bi(
  '👋 Welcome to <b>Hara Workshop</b>.\nTo follow a request, open the link shown after you submit it on our website, or send its number, e.g. <code>/status QT-2026-0001</code>.\n\n/myorders – your requests and orders\n/help – all commands',
  '👋 እንኳን ወደ <b>ሃራ ወርክሾፕ</b> በደህና መጡ።\nጥያቄዎን ለመከታተል በድረ-ገጻችን ከላኩ በኋላ የሚታየውን አገናኝ ይክፈቱ፣ ወይም ቁጥሩን ይላኩ፣ ምሳሌ <code>/status QT-2026-0001</code>።\n\n/myorders – ጥያቄዎችዎና ትዕዛዞችዎ',
);

customer.command('start', async (ctx) => {
  const token = String(ctx.match ?? '').trim();
  if (!token) return void (await ctx.reply(WELCOME, HTML));
  const link = await prisma.telegramOrderLink.findUnique({ where: { token }, include: { quote: true, order: true } });
  if (!link || link.is_used || link.expires_at < new Date()) {
    return void (await ctx.reply(bi('⚠️ This link is invalid or has expired. Please contact the workshop and we will send you a new one.', '⚠️ ይህ አገናኝ ትክክል አይደለም ወይም ጊዜው አልፏል። እባክዎ ወርክሾፑን ያነጋግሩ፤ አዲስ እንልክልዎታለን።'), HTML));
  }
  const chat = chatOf(ctx), now = new Date();
  await prisma.$transaction([
    prisma.telegramOrderLink.update({
      where: { id: link.id },
      data: { is_used: true, linked_at: now, telegram_user_id: String(ctx.from?.id ?? ''), telegram_username: ctx.from?.username ?? '', telegram_first_name: ctx.from?.first_name ?? '' },
    }),
    ...(link.quote_id ? [prisma.quote.update({ where: { id: link.quote_id }, data: { telegram_chat_id: chat, telegram_linked_at: now } })] : []),
    ...(link.order_id ? [prisma.order.update({ where: { id: link.order_id }, data: { telegram_chat_id: chat, telegram_linked_at: now } })] : []),
  ]);
  if (link.quote_id) await prisma.order.updateMany({ where: { quote_id: link.quote_id }, data: { telegram_chat_id: chat, telegram_linked_at: now } });
  const label = link.quote ? `<b>${esc(link.quote.quote_number)}</b> “${esc(link.quote.project_title)}”` : link.order ? `<b>${esc(link.order.order_number)}</b>` : 'your request';
  await ctx.reply(bi(`✅ ${label} is now linked to this chat. I will message you here whenever something changes.\nSend /myorders to see everything.`, `✅ ${label} ከዚህ ውይይት ጋር ተገናኝቷል። ማንኛውም ለውጥ ሲኖር እዚሁ እናሳውቅዎታለን።\nሁሉንም ለማየት /myorders ይላኩ።`), HTML);
});

async function mine(chat: string) {
  const [quotes, orders] = await Promise.all([
    prisma.quote.findMany({ where: { telegram_chat_id: chat, status: { not: 'CONVERTED_TO_ORDER' } }, orderBy: { created_at: 'desc' }, take: 10 }),
    prisma.order.findMany({ where: { telegram_chat_id: chat }, orderBy: { created_at: 'desc' }, take: 10 }),
  ]);
  return { quotes, orders };
}

customer.command(['myorders', 'my_orders'], async (ctx) => {
  const { quotes, orders } = await mine(chatOf(ctx));
  if (!quotes.length && !orders.length)
    return void (await ctx.reply(bi('You have no linked requests yet. Open the link shown after you submit a request on our website.', 'እስካሁን የተገናኘ ጥያቄ የለዎትም። በድረ-ገጻችን ጥያቄ ከላኩ በኋላ የሚታየውን አገናኝ ይክፈቱ።'), HTML));
  const lines = [
    ...orders.map((o) => `📦 <b>${esc(o.order_number)}</b> – ${esc(orderLabel(o.status))} / ${esc(orderLabel(o.status, 1))}`),
    ...quotes.map((q) => `📋 <b>${esc(q.quote_number)}</b> – ${esc(quoteLabel(q.status))} / ${esc(quoteLabel(q.status, 1))}\n     ${esc(q.project_title)}`),
  ];
  await ctx.reply(lines.join('\n'), HTML);
});

customer.command('status', async (ctx) => {
  const chat = chatOf(ctx), arg = String(ctx.match ?? '').trim().toUpperCase();
  const staff = ctx.from ? await roleOf(ctx.from.id) : null;
  let quote = null, order = null;
  if (arg) {
    if (arg.startsWith('HW-')) order = await prisma.order.findUnique({ where: { order_number: arg } });
    else quote = await prisma.quote.findUnique({ where: { quote_number: arg } });
  } else {
    order = await prisma.order.findFirst({ where: { telegram_chat_id: chat }, orderBy: { created_at: 'desc' } });
    if (!order) quote = await prisma.quote.findFirst({ where: { telegram_chat_id: chat }, orderBy: { created_at: 'desc' } });
  }
  const item: any = order ?? quote;
  if (!item || (item.telegram_chat_id !== chat && !staff))
    return void (await ctx.reply(bi('I could not find that request linked to this chat. Check the number or use the link from our website.', 'ይህን ጥያቄ ከዚህ ውይይት ጋር ተገናኝቶ አላገኘሁም። ቁጥሩን ያረጋግጡ ወይም ከድረ-ገጻችን የተላከውን አገናኝ ይጠቀሙ።'), HTML));
  const text = order
    ? `📦 <b>${esc(order.order_number)}</b>: ${esc(orderLabel(order.status))} / ${esc(orderLabel(order.status, 1))}`
    : `📋 <b>${esc(quote!.quote_number)}</b>: ${esc(quoteLabel(quote!.status))} / ${esc(quoteLabel(quote!.status, 1))}${Number(quote!.total_amount) > 0 ? `\n💰 ${etb(quote!.total_amount)}` : ''}`;
  await ctx.reply(text, HTML);
});

// The customer answers a price offer with the two buttons.
customer.callbackQuery(/^c:(acc|dec):(.+)$/, async (ctx) => {
  const [, action, number] = ctx.match as RegExpMatchArray;
  const q = await prisma.quote.findUnique({ where: { quote_number: number } });
  if (!q || q.telegram_chat_id !== chatOf(ctx)) return void (await ctx.answerCallbackQuery({ text: 'Not available', show_alert: true }));
  if (q.status !== 'PRICE_PROPOSED') return void (await ctx.answerCallbackQuery({ text: 'This offer is no longer open.', show_alert: true }));
  const actor = { label: `Customer ${q.customer_name}`, telegram_id: String(ctx.from.id), byCustomer: true };
  try {
    if (action === 'acc') {
      const order = await convertQuoteToOrder(number, actor);
      await ctx.answerCallbackQuery({ text: 'Accepted ✅' });
      await ctx.editMessageReplyMarkup({ reply_markup: new InlineKeyboard() }).catch(() => undefined);
      await ctx.reply(bi(`✅ Thank you! Order <b>${esc(order.order_number)}</b> is confirmed. We will keep you updated here.`, `✅ እናመሰግናለን! ትዕዛዝ <b>${esc(order.order_number)}</b> ተረጋግጧል። እዚሁ ሁኔታውን እናሳውቅዎታለን።`), HTML);
      await notifyStaff(`✅ <b>${esc(q.customer_name)}</b> accepted ${esc(number)} (${etb(q.total_amount)}). Order <b>${esc(order.order_number)}</b> was created.`, new InlineKeyboard().text('Open order', `o:view:${order.order_number}`));
    } else {
      await rejectQuote(number, actor);
      await ctx.answerCallbackQuery({ text: 'Declined' });
      await ctx.editMessageReplyMarkup({ reply_markup: new InlineKeyboard() }).catch(() => undefined);
      await ctx.reply(bi('Understood. The request is closed. Contact us any time if you change your mind.', 'ተረድተናል። ጥያቄው ተዘግቷል። ሀሳብዎን ከቀየሩ በማንኛውም ጊዜ ያግኙን።'), HTML);
      await notifyStaff(`❌ <b>${esc(q.customer_name)}</b> declined the offer for ${esc(number)} (${etb(q.total_amount)}).`);
    }
  } catch (err) {
    await ctx.answerCallbackQuery({ text: err instanceof WorkflowError ? err.message : 'Something went wrong', show_alert: true });
  }
});
