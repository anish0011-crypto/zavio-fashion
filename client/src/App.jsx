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
import TrackOrderPage from './pages/TrackOrderPage';
import { Link } from 'react-router-dom';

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
                        <Route path="/track-order" element={<TrackOrderPage />} />
                        <Route
                          path="*"
                          element={
                            <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-4">
                              <p className="text-xs uppercase tracking-[0.25em] text-[#B8925A] font-semibold">
                                404 — Page Not Found
                              </p>
                              <h1 className="font-editorial text-4xl sm:text-5xl">
                                This Atelier Room Does Not Exist
                              </h1>
                              <Link
                                to="/shop"
                                className="inline-block px-7 py-3.5 bg-[#141414] text-[#FAF8F5] text-xs uppercase tracking-[0.2em] font-semibold"
                              >
                                Explore Collection
                              </Link>
                            </div>
                          }
                        />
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
