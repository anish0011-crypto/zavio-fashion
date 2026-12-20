import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { GeofenceProvider } from './context/GeofenceContext';
import { NotificationProvider } from './context/NotificationContext';
import { SiteSettingsProvider } from './context/SiteSettingsContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import CartDrawer from './components/CartDrawer';
import GeofenceModal from './components/GeofenceModal';
import LiveNotificationBanner from './components/LiveNotificationBanner';
import HomePage from './pages/HomePage';
import ShopPage from './pages/ShopPage';
import ProductDetailPage from './pages/ProductDetailPage';
import CheckoutPage from './pages/CheckoutPage';
import AuthPage from './pages/AuthPage';
import AccountPage from './pages/AccountPage';
import AdminPage from './pages/AdminPage';

function ScrollToTop() {
  const { pathname, search } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [pathname, search]);

  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <ToastProvider>
        <AuthProvider>
          <SiteSettingsProvider>
            <GeofenceProvider>
              <NotificationProvider>
                <CartProvider>
                  <div className="min-h-screen w-full overflow-x-clip flex flex-col bg-[#FAF8F5] text-[#141414]">
                    <Navbar />
                    <CartDrawer />
                    <GeofenceModal />
                    <LiveNotificationBanner />
                    <main className="flex-1 w-full min-w-0 overflow-x-clip">
                      <Routes>
                        <Route path="/" element={<HomePage />} />
                        <Route path="/shop" element={<ShopPage />} />
                        <Route path="/product/:idOrSlug" element={<ProductDetailPage />} />
                        <Route path="/checkout" element={<CheckoutPage />} />
                        <Route path="/auth" element={<AuthPage />} />
                        <Route path="/account" element={<AccountPage />} />
                        <Route path="/admin" element={<AdminPage />} />
                      </Routes>
                    </main>
                    <Footer />
                  </div>
                </CartProvider>
              </NotificationProvider>
            </GeofenceProvider>
          </SiteSettingsProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
