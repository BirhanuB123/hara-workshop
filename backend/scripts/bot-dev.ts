/** Run the bot on your own computer with long polling (no public URL needed):  npm run bot:dev */
import 'dotenv/config';
import { createBot } from '../src/bot/index.js';
import { env } from '../src/config.js';

if (!env.TELEGRAM_BOT_TOKEN) { console.error('Set TELEGRAM_BOT_TOKEN in .env'); process.exit(1); }
const bot = createBot();
await bot.api.deleteWebhook();
console.log('Bot is running (long polling). Press Ctrl+C to stop.');
await bot.start({ allowed_updates: ['message', 'callback_query'] });
