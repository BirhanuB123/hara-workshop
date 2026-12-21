/**
 * One entry point for the whole admin, so `import('../pages/admin')` in the router
 * produces a single lazy chunk. Nothing in here is reachable from the public pages, which
 * is what keeps the admin's JavaScript out of the bundle a customer downloads.
 */
export { AdminShell } from '../../layouts/AdminLayout';
export { AdminLoginPage } from './AdminLoginPage';
export { AdminDashboardPage } from './AdminDashboardPage';
export { AdminQuotesPage } from './AdminQuotesPage';
export { AdminQuoteDetailPage } from './AdminQuoteDetailPage';
export { AdminOrdersPage } from './AdminOrdersPage';
export { AdminOrderDetailPage } from './AdminOrderDetailPage';
export { AdminProductsPage } from './AdminProductsPage';
export { AdminProductEditPage } from './AdminProductEditPage';
