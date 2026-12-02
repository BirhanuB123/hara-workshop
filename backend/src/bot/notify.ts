import { InlineKeyboard } from 'grammy';
import { env } from '../config.js';
import { getBot } from './index.js';
import { HTML, bi, esc, etb, orderLabel } from './format.js';
import { groupChatId } from '../lib/telegram.js';

async function send(chatId: string, html: string, kb?: InlineKeyboard): Promise<boolean> {
  const bot = getBot();
  if (!bot || !chatId) return false;
  try { await bot.api.sendMessage(chatId, html, { ...HTML, ...(kb ? { reply_markup: kb } : {}) }); return true; }
  catch (err) { console.error('[bot] notify failed:', (err as Error).message); return false; }
}

/** Message to the management group (or the manager's chat). */
export const notifyStaff = (html: string, kb?: InlineKeyboard) => send(groupChatId(), html, kb);

export function notifyCustomerQuote(q: any, kind: 'REVIEW' | 'PRICE' | 'CLOSED' | 'CONVERTED', orderNumber?: string) {
  const chat = q.telegram_chat_id as string;
  if (!chat) return Promise.resolve(false);
  const n = `<b>${esc(q.quote_number)}</b>`, p = esc(q.project_title);
  if (kind === 'REVIEW') return send(chat, bi(`🔍 We are reviewing ${n} “${p}”. We will send you a price soon.`, `🔍 ${n} «${p}» በመገምገም ላይ ነው። ዋጋውን በቅርቡ እንልካለን።`));
  if (kind === 'PRICE') {
    const price = `<b>${etb(q.total_amount)}</b>`;
    const kb = new InlineKeyboard().text('✅ Accept / ተቀበል', `c:acc:${q.quote_number}`).text('❌ Decline / አልቀበልም', `c:dec:${q.quote_number}`);
    return send(chat, bi(`💰 Price for ${n} “${p}”: ${price}\nDo you accept this offer?`, `💰 የ${n} «${p}» ዋጋ፦ ${price}\nይህን ዋጋ ይቀበላሉ?`), kb);
  }
  if (kind === 'CONVERTED')
    return send(chat, bi(`✅ Your request ${n} is now order <b>${esc(orderNumber ?? '')}</b>. We will keep you updated here.`, `✅ ጥያቄዎ ${n} ወደ ትዕዛዝ <b>${esc(orderNumber ?? '')}</b> ተቀይሯል። እዚሁ ሁኔታውን እናሳውቅዎታለን።`));
  return send(chat, bi(`Your request ${n} has been closed. Contact us any time if you would like to continue.`, `ጥያቄዎ ${n} ተዘግቷል። መቀጠል ከፈለጉ በማንኛውም ጊዜ ያግኙን።`));
}

export function notifyCustomerOrder(o: any) {
  if (!o.telegram_chat_id) return Promise.resolve(false);
  const n = `<b>${esc(o.order_number)}</b>`;
  return send(o.telegram_chat_id, bi(`📦 Order ${n}: <b>${esc(orderLabel(o.status))}</b>`, `📦 ትዕዛዝ ${n}፦ <b>${esc(orderLabel(o.status, 1))}</b>`));
}
export const botConfigured = () => Boolean(env.TELEGRAM_BOT_TOKEN);
