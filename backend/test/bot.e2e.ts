/**
 * Plays a full conversation against the bot with Telegram's API replaced by a recorder.
 *
 * DESTRUCTIVE: it empties the orders, order items, production jobs and bot staff tables,
 * creates quotes and overwrites a product's price. `./guard.js` makes it run against
 * SCRATCH_DATABASE_URL only -- DATABASE_URL from .env is ignored.
 *   SCRATCH_DATABASE_URL=postgresql://... npm run test:bot
 */
import './guard.js';

process.env.TELEGRAM_BOT_TOKEN = '123456:TEST';
process.env.TELEGRAM_ADMIN_IDS = '1001';
process.env.TELEGRAM_GROUP_CHAT_ID = '-100500';
process.env.CLOUDINARY_CLOUD_NAME = '';
const { createBot, setBotForTests } = await import('../src/bot/index.js');
const { prisma } = await import('../src/db.js');
const { nextQuoteNumber } = await import('../src/services/numbering.js');

type Call = { method: string; payload: any };
let calls: Call[] = [];
let mid = 100, uid = 0, failed = 0;
const bot = createBot('123456:TEST', { id: 999, is_bot: true, first_name: 'Hara', username: 'HaraTestBot', can_join_groups: true, can_read_all_group_messages: false, supports_inline_queries: false, can_connect_to_business: false, has_main_web_app: false } as any);
bot.api.config.use(async (_prev, method, payload) => {
  calls.push({ method, payload });
  if (method === 'sendMessage') return { ok: true, result: { message_id: ++mid, date: 0, chat: { id: (payload as any).chat_id, type: 'private' }, text: (payload as any).text } } as any;
  if (method === 'getFile') return { ok: true, result: { file_id: 'f', file_unique_id: 'u', file_path: 'photos/x.jpg' } } as any;
  return { ok: true, result: true } as any;
});
setBotForTests(bot);

const person = (id: number, name: string) => ({ id, is_bot: false, first_name: name, username: name.toLowerCase() });
const admin = person(1001, 'Samuel'), stranger = person(2002, 'Stranger'), customer = person(3003, 'Abebe'), other = person(4004, 'Other'), helper = person(500500, 'Helper');
const chatOf = (p: { id: number }) => ({ id: p.id, type: 'private' as const });

async function say(from: { id: number }, text: string) {
  calls = [];
  const cmd = text.startsWith('/') ? text.split(' ')[0] : null;
  await bot.handleUpdate({ update_id: ++uid, message: { message_id: ++mid, date: 0, chat: chatOf(from), from, text, ...(cmd ? { entities: [{ type: 'bot_command', offset: 0, length: cmd.length }] } : {}) } } as any);
  return calls;
}
async function press(from: { id: number }, data: string) {
  calls = [];
  await bot.handleUpdate({ update_id: ++uid, callback_query: { id: String(uid), from, chat_instance: 'ci', data, message: { message_id: ++mid, date: 0, chat: chatOf(from), text: 'x' } } } as any);
  return calls;
}
const to = (c: Call[], chat: number | string) => c.filter((x) => x.method === 'sendMessage' && String(x.payload.chat_id) === String(chat)).map((x) => x.payload.text as string).join('\n---\n');
const alertOf = (c: Call[]) => c.find((x) => x.method === 'answerCallbackQuery')?.payload.text ?? '';
const check = (cond: unknown, label: string) => { if (!cond) failed++; console.log(`${cond ? 'PASS' : 'FAIL'}  ${label}`); };

// ---- fresh data for this run
await prisma.telegramOrderLink.deleteMany({ where: { token: 'TESTTOKEN123' } });
await prisma.productionJob.deleteMany(); await prisma.orderItem.deleteMany(); await prisma.order.deleteMany(); await prisma.botStaff.deleteMany();
const product = await prisma.product.findFirstOrThrow({ orderBy: { created_at: 'asc' } });
const QN = await nextQuoteNumber();
const quote0 = await prisma.quote.create({
  data: { quote_number: QN, customer_name: 'Abebe Kebede', customer_phone: '0911223344', customer_email: 'abebe@example.com', project_title: 'Oak dining table', service_type: 'Wood Works', description: 'Six seater, solid oak', quantity: 2, estimated_baseline_amount: 28000, status: 'SUBMITTED', site_location: 'Bole' },
});
await prisma.telegramOrderLink.create({ data: { quote_id: quote0.id, token: 'TESTTOKEN123', expires_at: new Date(Date.now() + 3600e3) } });
const SKU = product.sku;

// ---- access control
let c = await say(stranger, '/quotes');
check(to(c, 2002).includes('Not authorised') && to(c, 2002).includes('2002'), 'stranger is refused staff commands and told their ID');
c = await say(stranger, '/whoami'); check(to(c, 2002).includes('2002'), '/whoami works for anyone');
c = await press(stranger, `q:conv!:${QN}`); check(alertOf(c) === 'Not authorised', 'stranger cannot press admin buttons');
c = await say(stranger, '/help'); check(!to(c, 2002).includes('/price'), 'help for a stranger hides staff commands');
c = await say(admin, '/help'); check(to(c, 1001).includes('/price') && to(c, 1001).includes('/staff'), 'help for an admin lists admin commands');

// ---- manager sees the quote
c = await say(admin, '/quotes'); check(to(c, 1001).includes('open quote') && JSON.stringify(c[0]?.payload.reply_markup).includes(`q:view:${QN}`), '/quotes lists the open quote with a button');
c = await say(admin, `/quote ${QN.split('-').pop()}`); check(to(c, 1001).includes(QN) && to(c, 1001).includes('Estimate') && JSON.stringify(c[0].payload.reply_markup).includes('q:base:'), 'short number works and the card offers the estimate as a price');

// ---- customer links the chat
c = await say(customer, '/start WRONG'); check(to(c, 3003).includes('invalid or has expired'), 'a wrong link token is rejected');
c = await say(customer, '/start TESTTOKEN123'); check(to(c, 3003).includes('linked to this chat'), 'customer links the request with the website token');
check((await prisma.quote.findUniqueOrThrow({ where: { id: quote0.id } })).telegram_chat_id === '3003', 'the quote now stores the customer chat');
c = await say(other, '/start TESTTOKEN123'); check(to(c, 4004).includes('invalid or has expired'), 'a used token cannot be reused');
c = await say(customer, '/myorders'); check(to(c, 3003).includes(QN), '/myorders shows the linked request');
c = await say(other, `/status ${QN}`); check(to(c, 4004).includes('could not find'), 'another customer cannot read someone else’s status');
c = await say(customer, `/status ${QN}`); check(to(c, 3003).includes('Received'), 'customer can read their own status (English + Amharic)');

// ---- review, price
c = await press(admin, `q:rev:${QN}`); check((await prisma.quote.findUniqueOrThrow({ where: { id: quote0.id } })).status === 'UNDER_REVIEW', '“Mark under review” changes the status');
check(to(c, 3003).includes('reviewing'), 'the customer is told it is being reviewed');
c = await say(admin, `/price ${QN} abc`); check(to(c, 1001).includes('valid amount'), 'a bad price is rejected');
c = await say(admin, `/price ${QN} 28,000`); const priced = await prisma.quote.findUniqueOrThrow({ where: { id: quote0.id } });
check(priced.status === 'PRICE_PROPOSED' && Number(priced.total_amount) === 28000, '/price stores the total and sets PRICE_PROPOSED');
const offer = c.find((x) => String(x.payload.chat_id) === '3003');
check(offer?.payload.text.includes('28,000') && JSON.stringify(offer.payload.reply_markup).includes(`c:acc:${QN}`), 'customer receives the price with Accept / Decline buttons');

// ---- customer decision
c = await press(other, `c:acc:${QN}`); check(alertOf(c) === 'Not available', 'someone else cannot accept the offer');
c = await press(customer, `c:acc:${QN}`);
const order = await prisma.order.findFirstOrThrow({ include: { production_job: true, items: true } });
check(order.status === 'ORDER_CONFIRMED' && Number(order.total_amount) === 28000 && order.telegram_chat_id === '3003', 'accepting creates the order with the customer chat attached');
check(order.production_job?.stage === 'ORDER_CONFIRMED' && order.production_job.progress_percentage === 5 && order.items.length === 1, 'a production job (5%) and an order item were created');
check((await prisma.quote.findUniqueOrThrow({ where: { id: quote0.id } })).status === 'CONVERTED_TO_ORDER', 'the quote is marked converted');
check(to(c, 3003).includes(order.order_number) && to(c, '-100500').includes('accepted'), 'customer is thanked and the management group is told');
c = await press(customer, `c:acc:${QN}`); check(alertOf(c).includes('no longer open'), 'a second tap on Accept does nothing');

// ---- production
c = await say(admin, '/orders'); check(JSON.stringify(c[0]?.payload.reply_markup).includes(`o:view:${order.order_number}`), '/orders lists the new order');
c = await press(admin, `o:next:${order.order_number}`);
let o2 = await prisma.order.findUniqueOrThrow({ where: { id: order.id }, include: { production_job: true } });
check(o2.status === 'CONFIRMED' && o2.production_job?.stage === 'MATERIAL_PREP' && o2.production_job.progress_percentage === 10, '“next step” advances the order and the production job');
check(to(c, 3003).includes('Materials being prepared'), 'customer is notified of the new status');
for (let i = 0; i < 6; i++) await press(admin, `o:next:${order.order_number}`);
o2 = await prisma.order.findUniqueOrThrow({ where: { id: order.id }, include: { production_job: true } });
check(o2.status === 'COMPLETED' && o2.production_job?.progress_percentage === 100, 'the order can be walked all the way to COMPLETED (100%)');
c = await press(admin, `o:next:${order.order_number}`); check(alertOf(c).includes('already completed'), 'a completed order cannot move again');

// ---- team and permissions
c = await say(admin, `/staff add 500500 Helper staff`); check(to(c, 1001).includes('added') && (await prisma.botStaff.count()) === 1, 'admin adds a staff member');
c = await say(helper, '/today'); check(to(c, 500500).includes('Today'), 'staff can use read commands');
c = await say(helper, `/price ${QN} 100`); check(to(c, 500500).includes('needs an admin'), 'staff cannot price quotes');
c = await say(helper, '/staff'); check(to(c, 500500).includes('needs an admin'), 'staff cannot manage the team');
c = await say(admin, '/staff remove 1001'); check(to(c, 1001).includes('cannot be removed'), 'server-configured admins cannot be removed from chat');
c = await say(admin, '/staff remove 500500'); c = await say(helper, '/today'); check(to(c, 500500).includes('Not authorised'), 'a removed staff member loses access immediately');

// ---- search, products, photos
c = await say(admin, '/find Abebe'); check(JSON.stringify(c[0]?.payload.reply_markup).includes(order.order_number), '/find matches by customer name');
c = await say(admin, '/find zz'); check(to(c, 1001).includes('Nothing found'), '/find says so when nothing matches');
c = await say(admin, `/product ${SKU} price 13,500`); check(to(c, 1001).includes('13,500') && Number((await prisma.product.findFirstOrThrow({ where: { sku: SKU } })).starting_price) === 13500, 'admin changes a product price');
c = await say(admin, `/product ${SKU} hide`); check(to(c, 1001).includes('hidden'), 'admin hides a product');
c = await say(admin, `/product ${SKU} show`); check(to(c, 1001).includes('visible'), 'admin shows it again');
await say(admin, '/staff add 500500 Helper staff'); c = await say(helper, `/product ${SKU} price 1`); check(to(c, 500500).includes('needs an admin'), 'staff cannot edit prices');
c = await say(admin, '/product NOPE-1'); check(to(c, 1001).includes('not found'), 'unknown SKU is reported');
calls = []; await bot.handleUpdate({ update_id: ++uid, message: { message_id: ++mid, date: 0, chat: chatOf(admin), from: admin, caption: SKU, photo: [{ file_id: 'a', file_unique_id: 'a', width: 90, height: 90 }, { file_id: 'b', file_unique_id: 'b', width: 800, height: 800 }] } } as any);
check(to(calls, 1001).includes('Cloudinary is not configured'), 'a product photo is refused politely until Cloudinary is configured');
c = await say(stranger, 'hello there'); check(to(c, 2002).includes('/help'), 'free text gets a pointer to /help');

// ---- audit trail
const audits = await prisma.auditLog.findMany({ where: { action: { in: ['PRICE_PROPOSAL', 'QUOTE_ACCEPT', 'ORDER_STATUS', 'STAFF_ADD', 'PRODUCT_UPDATE'] } } });
check(new Set(audits.map((a) => a.action)).size === 5, 'every staff action left an audit record');

console.log(failed ? `\n${failed} check(s) FAILED` : '\nAll checks passed');
await prisma.$disconnect();
process.exit(failed ? 1 : 0);
