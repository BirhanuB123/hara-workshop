import { Bot, type BotConfig, type Context } from 'grammy';
import { env } from '../config.js';
import { customer } from './customer.js';
import { staff } from './staff.js';

export function createBot(token = env.TELEGRAM_BOT_TOKEN, botInfo?: BotConfig<Context>['botInfo']) {
  const bot = new Bot(token, botInfo ? { botInfo } : undefined);
  bot.use(staff);     // staff commands and buttons first, they check the allow-list themselves
  bot.use(customer);
  bot.on('message:text', async (ctx) => {
    if (ctx.chat.type === 'private') await ctx.reply('Send /help to see what I can do. / ምን ማድረግ እንደምችል ለማየት /help ይላኩ።');
  });
  bot.catch((err) => console.error('[bot] update failed:', err.error));
  return bot;
}

let singleton: Bot | null = null;
export function getBot(): Bot | null {
  if (!env.TELEGRAM_BOT_TOKEN) return null;
  return (singleton ??= createBot());
}
/** Tests inject a bot whose API calls are captured instead of sent. */
export function setBotForTests(bot: Bot | null) { singleton = bot; }
