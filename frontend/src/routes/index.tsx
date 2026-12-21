import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

// Public Layout
import { PublicLayout } from '../layouts/PublicLayout';

// Public Pages
import { HomePage } from '../pages/public/HomePage';
import { AboutPage } from '../pages/public/AboutPage';
import { ServicesPage } from '../pages/public/ServicesPage';
import { ServiceDetailPage } from '../pages/public/ServiceDetailPage';
import { ProductsPage } from '../pages/public/ProductsPage';
import { ProductDetailPage } from '../pages/public/ProductDetailPage';
import { RequestQuotePage } from '../pages/public/RequestQuotePage';
import { ContactPage } from '../pages/public/ContactPage';

/*
 * The admin is lazy and every page resolves from the same module, so Vite emits one
 * admin chunk that a visitor to the public site never downloads. Keep these imports
 * pointing at the barrel — importing a page directly would split the chunk and add a
 * request per screen.
 */
const adminChunk = () => import('../pages/admin');
const AdminShell = lazy(() => adminChunk().then((m) => ({ default: m.AdminShell })));
const AdminLoginPage = lazy(() => adminChunk().then((m) => ({ default: m.AdminLoginPage })));
const AdminDashboardPage = lazy(() => adminChunk().then((m) => ({ default: m.AdminDashboardPage })));
const AdminQuotesPage = lazy(() => adminChunk().then((m) => ({ default: m.AdminQuotesPage })));
const AdminQuoteDetailPage = lazy(() => adminChunk().then((m) => ({ default: m.AdminQuoteDetailPage })));
const AdminOrdersPage = lazy(() => adminChunk().then((m) => ({ default: m.AdminOrdersPage })));
const AdminOrderDetailPage = lazy(() => adminChunk().then((m) => ({ default: m.AdminOrderDetailPage })));
const AdminProductsPage = lazy(() => adminChunk().then((m) => ({ default: m.AdminProductsPage })));
const AdminProductEditPage = lazy(() => adminChunk().then((m) => ({ default: m.AdminProductEditPage })));

const AdminFallback: React.FC = () => (
  <div className="min-h-screen bg-lime flex items-center justify-center">
    <span className="text-sm text-forge-500">Loading the admin…</span>
  </div>
);

export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      {/* 1. Public Pages (Account-Free Browsing & Ordering) */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/services" element={<ServicesPage />} />
        <Route path="/services/:slug" element={<ServiceDetailPage />} />
        <Route path="/services/:serviceSlug/products/:productSlug" element={<ProductDetailPage />} />
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/products/:id" element={<ProductDetailPage />} />
        <Route path="/projects/*" element={<Navigate to="/products" replace />} />
        <Route path="/portfolio/*" element={<Navigate to="/products" replace />} />
        <Route path="/request-quote" element={<RequestQuotePage />} />
        <Route path="/order" element={<Navigate to="/request-quote" replace />} />
        <Route path="/contact" element={<ContactPage />} />
      </Route>

      {/* 2. Workshop admin. AdminShell redirects to the login screen when there is no session. */}
      <Route
        path="/admin/login"
        element={<Suspense fallback={<AdminFallback />}><AdminLoginPage /></Suspense>}
      />
      <Route path="/admin" element={<Suspense fallback={<AdminFallback />}><AdminShell /></Suspense>}>
        <Route index element={<AdminDashboardPage />} />
        <Route path="quotes" element={<AdminQuotesPage />} />
        <Route path="quotes/:ref" element={<AdminQuoteDetailPage />} />
        <Route path="orders" element={<AdminOrdersPage />} />
        <Route path="orders/:ref" element={<AdminOrderDetailPage />} />
        <Route path="products" element={<AdminProductsPage />} />
        {/* "new" is handled by the same component — it reads :ref === 'new' as create mode. */}
        <Route path="products/:ref" element={<AdminProductEditPage />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Route>

      {/* 3. Legacy Auth & Portal URLs safely redirect to public home.
             Staff reach the admin at /admin — /login stays pointed at the public site so
             the sign-in screen is not advertised on a URL customers once used. */}
      <Route path="/login" element={<Navigate to="/" replace />} />
      <Route path="/register" element={<Navigate to="/" replace />} />
      <Route path="/customer/*" element={<Navigate to="/" replace />} />
      <Route path="/portal/*" element={<Navigate to="/" replace />} />

      {/* 4. Global Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};
