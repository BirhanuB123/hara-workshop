import { escapeHtml } from '../lib/telegram.js';

export const esc = escapeHtml;
export const HTML = { parse_mode: 'HTML' as const, link_preview_options: { is_disabled: true } };
export const etb = (n: unknown) => `ETB ${Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
export const when = (d: Date | null | undefined) =>
  d ? d.toLocaleString('en-GB', { timeZone: 'Africa/Addis_Ababa', dateStyle: 'medium', timeStyle: 'short' }) : '-';
/** English text with the Amharic version underneath. */
export const bi = (en: string, am: string) => `${en}\n\n<i>${am}</i>`;

const QUOTE: Record<string, [string, string]> = {
  SUBMITTED: ['Received', 'ተቀብለናል'], UNDER_REVIEW: ['Under review', 'በመገምገም ላይ'], PRICE_PROPOSED: ['Price sent', 'የዋጋ ሀሳብ ተልኳል'],
  CUSTOMER_ACCEPTED: ['Accepted', 'ተቀባይነት አግኝቷል'], CUSTOMER_REJECTED: ['Closed', 'ተዘግቷል'], EXPIRED: ['Expired', 'ጊዜው አልፏል'],
  CONVERTED_TO_ORDER: ['Became an order', 'ወደ ትዕዛዝ ተቀይሯል'], DRAFT: ['Draft', 'ረቂቅ'],
};
const ORDER: Record<string, [string, string]> = {
  PENDING: ['Pending', 'በመጠባበቅ ላይ'], ORDER_CONFIRMED: ['Order confirmed', 'ትዕዛዝ ተረጋግጧል'], CONFIRMED: ['Materials being prepared', 'ቁሳቁስ እየተዘጋጀ ነው'],
  IN_PRODUCTION: ['In production', 'በምርት ላይ'], QUALITY_CHECK: ['Quality check', 'የጥራት ምርመራ'], READY: ['Ready', 'ዝግጁ ነው'],
  DELIVERY: ['Out for delivery', 'በማጓጓዝ ላይ'], INSTALLATION: ['Being installed', 'በመትከል ላይ'], COMPLETED: ['Completed', 'ተጠናቋል'], CANCELLED: ['Cancelled', 'ተሰርዟል'],
};
export const quoteLabel = (s: string, lang: 0 | 1 = 0) => (QUOTE[s] ?? [s, s])[lang];
export const orderLabel = (s: string, lang: 0 | 1 = 0) => (ORDER[s] ?? [s, s])[lang];

export function quoteCard(q: any, files = 0): string {
  const total = Number(q.total_amount), base = Number(q.estimated_baseline_amount ?? 0);
  const lines = [
    `📋 <b>${esc(q.quote_number)}</b> · ${esc(quoteLabel(q.status))}`,
    `<b>${esc(q.project_title)}</b>`,
    `${esc(q.service_type)} × ${q.quantity}${q.product_name ? ` · ${esc(q.product_name)}` : ''}`,
    `👤 ${esc(q.customer_name)} · ${esc(q.customer_phone)}`,
    q.customer_email ? `✉️ ${esc(q.customer_email)}` : '',
    q.site_location ? `📍 ${esc(q.site_location)}` : '',
    `🚚 Delivery: ${q.delivery_required ? 'yes' : 'no'} · 🔧 Installation: ${q.installation_required ? 'yes' : 'no'}`,
    total > 0 ? `💰 Price: <b>${etb(total)}</b>` : base > 0 ? `💡 Estimate: ${etb(base)} (not priced yet)` : '💰 Not priced yet',
    files ? `🗂 ${files} file${files > 1 ? 's' : ''} attached` : '',
    `🕒 ${when(q.created_at)}`,
    q.description ? `\n${esc(String(q.description).slice(0, 350))}${String(q.description).length > 350 ? '…' : ''}` : '',
  ];
  return lines.filter(Boolean).join('\n');
}

export function orderCard(o: any, job?: { stage: string; progress_percentage: number } | null): string {
  return [
    `📦 <b>${esc(o.order_number)}</b> · ${esc(orderLabel(o.status))}${job ? ` (${job.progress_percentage}%)` : ''}`,
    `👤 ${esc(o.customer_name)} · ${esc(o.customer_phone)}`,
    `💰 Total: <b>${etb(o.total_amount)}</b>${Number(o.paid_amount) > 0 ? ` · paid ${etb(o.paid_amount)}` : ''}`,
    o.delivery_address ? `📍 ${esc(o.delivery_address)}` : '',
    `💬 Customer on Telegram: ${o.telegram_chat_id ? 'linked' : 'not linked'}`,
    `🕒 ${when(o.created_at)}`,
  ].filter(Boolean).join('\n');
}
