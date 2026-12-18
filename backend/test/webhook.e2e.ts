/**
 * Exercises the Express side: webhook secret check, and the new-quote alert with its button.
 * Telegram's HTTP API is replaced by a recorder.
 *
 * DESTRUCTIVE: it submits a real quote through the API. `./guard.js` makes it run against
 * SCRATCH_DATABASE_URL only -- DATABASE_URL from .env is ignored.
 */
import './guard.js';

process.env.TELEGRAM_BOT_TOKEN = '123456:TEST';
process.env.TELEGRAM_WEBHOOK_SECRET = 'S3CRET';
process.env.TELEGRAM_ADMIN_IDS = '1001';
process.env.TELEGRAM_GROUP_CHAT_ID = '-100500';
process.env.PUBLIC_API_URL = 'http://localhost';
const { createBot, setBotForTests } = await import('../src/bot/index.js');
const { app } = await import('../src/app.js');
const { prisma } = await import('../src/db.js');

const realFetch = globalThis.fetch;
const telegramRequests: any[] = [];
globalThis.fetch = (async (url: any, init?: any) => {
  if (String(url).includes('api.telegram.org')) { telegramRequests.push({ url: String(url), body: init?.body ? JSON.parse(init.body) : null }); return new Response(JSON.stringify({ ok: true, result: { message_id: 1 } })); }
  return realFetch(url, init);
}) as typeof fetch;

const sent: any[] = [];
const bot = createBot('123456:TEST', { id: 999, is_bot: true, first_name: 'Hara', username: 'HaraTestBot', can_join_groups: true, can_read_all_group_messages: false, supports_inline_queries: false, can_connect_to_business: false, has_main_web_app: false } as any);
bot.api.config.use(async (_p, method, payload) => { sent.push({ method, payload }); return { ok: true, result: method === 'sendMessage' ? { message_id: 5, date: 0, chat: { id: (payload as any).chat_id, type: 'private' }, text: '' } : true } as any; });
setBotForTests(bot);

const server = app.listen(0); const port = (server.address() as any).port; const base = `http://127.0.0.1:${port}`;
let failed = 0;
const check = (cond: unknown, label: string) => { if (!cond) failed++; console.log(`${cond ? 'PASS' : 'FAIL'}  ${label}`); };
const update = { update_id: 1, message: { message_id: 1, date: 0, chat: { id: 1001, type: 'private' }, from: { id: 1001, is_bot: false, first_name: 'Samuel' }, text: '/whoami', entities: [{ type: 'bot_command', offset: 0, length: 7 }] } };
const post = (headers: Record<string, string>) => realFetch(`${base}/api/telegram/webhook`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(update) });

let r = await post({});
check(r.status === 401 || r.status === 403, `webhook without the secret header is refused (${r.status})`);
r = await post({ 'X-Telegram-Bot-Api-Secret-Token': 'wrong' });
check(r.status === 401 || r.status === 403, `webhook with the wrong secret is refused (${r.status})`);
check(sent.length === 0, 'nothing was processed for the refused calls');
r = await post({ 'X-Telegram-Bot-Api-Secret-Token': 'S3CRET' });
check(r.status === 200 && sent.some((s) => s.method === 'sendMessage' && s.payload.text.includes('1001')), 'webhook with the right secret runs the bot');
r = await realFetch(`${base}/api/quotations/telegram-webhook`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Telegram-Bot-Api-Secret-Token': 'S3CRET' }, body: JSON.stringify({ ...update, update_id: 2 }) });
check(r.status === 200, 'the old Django webhook path still works');

// a visitor submits a quote on the website
const form = new FormData();
Object.entries({ customer_name: 'Test Visitor', customer_phone: '0911000111', customer_email: 'v@example.com', project_title: 'Gate', service_type: 'metal-works', description: 'Steel gate' }).forEach(([k, v]) => form.append(k, v));
r = await realFetch(`${base}/api/quotations/`, { method: 'POST', body: form });
const created: any = await r.json();
check(r.status === 201 && created.quote_number, `a website quote is created (${created.quote_number})`);
const alert = telegramRequests.find((t) => t.url.endsWith('/sendMessage') && String(t.body?.chat_id) === '-100500');
check(alert && alert.body.text.includes(created.quote_number), 'the management group is alerted');
check(alert && JSON.stringify(alert.body.reply_markup).includes(`q:view:${created.quote_number}`), 'the alert carries an “Open in bot” button for that quote');
check(alert && alert.body.text.includes('\n') && !alert.body.text.includes('\\n'), 'the alert uses real line breaks');
const link = await prisma.telegramOrderLink.findFirst({ where: { quote: { quote_number: created.quote_number } } });
check(link && created.telegram_deep_link.includes(link.token), 'the customer’s Telegram deep link matches the stored token');

server.close(); globalThis.fetch = realFetch;
console.log(failed ? `\n${failed} check(s) FAILED` : '\nAll checks passed');
await prisma.$disconnect(); process.exit(failed ? 1 : 0);
