/**
 * Registers the webhook and the command menus with Telegram. Run after every deploy that changes the URL.
 *   npm run bot:setup -- https://your-api.up.railway.app
 */
import 'dotenv/config';
import { createBot } from '../src/bot/index.js';
import { env } from '../src/config.js';
import { prisma } from '../src/db.js';

const base = (process.argv[2] ?? '').replace(/\/+$/, '');
if (!env.TELEGRAM_BOT_TOKEN) { console.error('Set TELEGRAM_BOT_TOKEN.'); process.exit(1); }
if (!base.startsWith('https://')) { console.error('Usage: npm run bot:setup -- https://<public api url>'); process.exit(1); }
if (!env.TELEGRAM_WEBHOOK_SECRET) { console.error('Set TELEGRAM_WEBHOOK_SECRET (any long random string) first.'); process.exit(1); }

const bot = createBot();
const customerMenu = [
  { command: 'start', description: 'Welcome / link your request' }, { command: 'myorders', description: 'My requests and orders' },
  { command: 'status', description: 'Check a request: /status QT-2026-0001' }, { command: 'help', description: 'Help' }, { command: 'whoami', description: 'My Telegram ID' },
];
const staffMenu = [
  { command: 'quotes', description: 'Open quotes' }, { command: 'orders', description: 'Active orders' }, { command: 'find', description: 'Search name, phone, number' },
  { command: 'today', description: 'Today at a glance' }, { command: 'product', description: 'Product card / quick edit' }, { command: 'help', description: 'All commands' },
];
const adminMenu = [...staffMenu.slice(0, 4), { command: 'price', description: 'Price a quote' }, { command: 'convert', description: 'Quote to order' }, ...staffMenu.slice(4), { command: 'staff', description: 'Manage the team' }];

await bot.api.setWebhook(`${base}/api/telegram/webhook`, { secret_token: env.TELEGRAM_WEBHOOK_SECRET, allowed_updates: ['message', 'callback_query'] });
await bot.api.setMyCommands(customerMenu);
const envAdmins = env.TELEGRAM_ADMIN_IDS.split(',').map((s) => s.trim()).filter(Boolean);
const rows = await prisma.botStaff.findMany({ where: { is_active: true } });
const people = [...envAdmins.map((id) => ({ id, role: 'admin' })), ...rows.map((r) => ({ id: r.telegram_id, role: r.role }))];
for (const p of people) {
  try { await bot.api.setMyCommands(p.role === 'admin' ? adminMenu : staffMenu, { scope: { type: 'chat', chat_id: Number(p.id) } }); }
  catch (e) { console.warn(`Could not set the menu for ${p.id} (they must press Start in the bot first):`, (e as Error).message); }
}
const info = await bot.api.getWebhookInfo();
console.log(`Webhook: ${info.url}  pending=${info.pending_update_count}${info.last_error_message ? `  last error: ${info.last_error_message}` : ''}`);
await prisma.$disconnect();
