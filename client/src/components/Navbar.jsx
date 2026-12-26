import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  ShoppingBag,
  User,
  Heart,
  Menu,
  X,
  ShieldCheck,
  ChevronRight,
  MapPin,
  Bell,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useGeofence } from '../context/GeofenceContext';
import { useNotifications } from '../context/NotificationContext';
import { useSiteSettings } from '../context/SiteSettingsContext';

const NAV_LINKS = [
  { label: 'New Arrivals', to: '/shop?newArrival=true' },
  { label: 'Women', to: '/shop?category=Women' },
  { label: 'Men', to: '/shop?category=Men' },
  { label: 'Ethnic & Festive', to: '/shop?category=Ethnic+%26+Festive' },
  { label: 'Outerwear', to: '/shop?category=Outerwear' },
];

export default function Navbar() {
  const { totals, setIsCartOpen } = useCart();
  const { user } = useAuth();
  const { locationData, geoStatus, setModalOpen } = useGeofence();
  const { notifications, unreadCount, markAllRead } = useNotifications();
  const { settings } = useSiteSettings();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearchOpen(false);
    setMobileMenuOpen(false);
    navigate(`/shop?search=${encodeURIComponent(searchQuery.trim())}`);
    setSearchQuery('');
  };

  const toggleNotifDrawer = () => {
    const next = !notifOpen;
    setNotifOpen(next);
    if (next && unreadCount > 0) {
      markAllRead();
    }
  };

  return (
    <>
      {/* Top Announcement + Live Geofence Location Bar */}
      <div className="bg-[#141414] text-[#FAF8F5] text-[10px] sm:text-xs py-2 px-3 sm:px-4 flex items-center justify-between gap-2 w-full">
        <div className="tracking-[0.1em] sm:tracking-[0.15em] uppercase truncate min-w-0 flex-1">
          <span className="sm:hidden">Free Ship ₹2,999+</span>
          <span className="hidden sm:inline">{settings.announcementText}</span>
          {settings.announcementCode && (
            <>
              <span className="hidden md:inline text-[#B8925A] mx-2">•</span>
              <span className="hidden md:inline text-[#D8C5A5]">{settings.announcementCode}</span>
            </>
          )}
        </div>

        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] px-2 sm:px-2.5 py-0.5 rounded-full bg-white/10 hover:bg-[#B8925A] hover:text-[#141414] transition-colors shrink-0 max-w-[54vw] sm:max-w-none truncate"
          title="View Live Geofence & Device Location"
        >
          <MapPin className="w-3 h-3 text-[#E5C999] shrink-0" />
          {locationData?.city ? (
            <span className="truncate">
              <span className="hidden sm:inline">Opened in: </span>
              <strong>{locationData.city}</strong>
              {locationData.insideGeofence ? ' · Express' : ''}
            </span>
          ) : (
            <span className="truncate">
              {geoStatus === 'detecting' ? 'Locating...' : 'GPS Geofence'}
            </span>
          )}
        </button>
      </div>

      {/* Main Sticky Header */}
      <header className="sticky top-0 z-40 bg-[#FAF8F5]/95 backdrop-blur-md border-b border-[#141414]/10 w-full">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-2 sm:gap-4">
          {/* Mobile Menu Trigger + Left Nav */}
          <div className="flex items-center gap-2 lg:flex-1 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 text-[#141414] hover:text-[#B8925A] transition-colors"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <nav className="hidden lg:flex items-center gap-6">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.label}
                  to={link.to}
                  className="text-xs uppercase tracking-[0.16em] font-medium text-[#141414]/80 hover:text-[#B8925A] transition-colors whitespace-nowrap"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>

          {/* Center Brand Logo */}
          <Link to="/" className="flex flex-col items-center group shrink-0">
            <span className="font-editorial text-xl sm:text-3xl font-semibold tracking-[0.16em] sm:tracking-[0.22em] text-[#141414] group-hover:text-[#B8925A] transition-colors">
              {settings.brandName}
            </span>
            <span className="text-[8px] sm:text-[9px] tracking-[0.34em] sm:tracking-[0.42em] uppercase text-[#141414]/60 -mt-1">
              {settings.brandSubName}
            </span>
          </Link>

          {/* Right Actions */}
          <div className="flex items-center justify-end gap-0.5 sm:gap-2.5 lg:flex-1 relative shrink-0">
            <button
              onClick={() => setSearchOpen((v) => !v)}
              className="p-1.5 sm:p-2 text-[#141414] hover:text-[#B8925A] transition-colors"
              aria-label="Search garments"
            >
              <Search className="w-[18px] h-[18px]" />
            </button>

            {/* Notifications Bell */}
            <div className="relative">
              <button
                onClick={toggleNotifDrawer}
                className="p-1.5 sm:p-2 text-[#141414] hover:text-[#B8925A] transition-colors relative"
                aria-label="Order Notifications"
              >
                <Bell className="w-[18px] h-[18px]" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#B8925A] text-[#141414] text-[9px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="fixed inset-x-3 top-24 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96 bg-white border border-[#141414]/15 shadow-2xl z-50 p-4 max-h-96 overflow-y-auto">
                  <div className="flex items-center justify-between pb-2.5 border-b border-[#141414]/10 mb-3">
                    <span className="text-xs uppercase tracking-[0.18em] font-semibold">
                      Order Notifications
                    </span>
                    <button
                      onClick={() => setNotifOpen(false)}
                      className="text-[#141414]/50 hover:text-[#141414]"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {notifications.length === 0 ? (
                    <p className="text-xs text-[#141414]/60 py-6 text-center">
                      No order notifications yet. Live updates appear here inside the application
                      when your order is accepted or updated.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {notifications.map((n, idx) => (
                        <div
                          key={n._id || idx}
                          className="p-3 bg-[#FAF8F5] border border-[#141414]/10 space-y-1"
                        >
                          <p className="text-xs font-semibold text-[#141414]">{n.title}</p>
                          <p className="text-xs text-[#141414]/75 leading-relaxed">{n.message}</p>
                          {n.createdAt && (
                            <p className="text-[10px] text-[#141414]/45">
                              {new Date(n.createdAt).toLocaleString('en-IN', {
                                day: 'numeric',
                                month: 'short',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <Link
              to={user ? '/account' : '/auth'}
              className="hidden sm:flex p-2 text-[#141414] hover:text-[#B8925A] transition-colors relative"
              aria-label="Wishlist"
            >
              <Heart className="w-[18px] h-[18px]" />
              {user?.wishlist?.length > 0 && (
                <span className="absolute top-1.5 right-1 w-1.5 h-1.5 rounded-full bg-[#B8925A]" />
              )}
            </Link>

            {user?.role === 'admin' && (
              <Link
                to="/admin"
                className="hidden md:inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] px-2.5 py-1 border border-[#B8925A]/50 text-[#8F6C38] hover:bg-[#B8925A] hover:text-white transition-colors"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Atelier Admin
              </Link>
            )}

            <Link
              to={user ? '/account' : '/auth'}
              className="p-1.5 sm:p-2 text-[#141414] hover:text-[#B8925A] transition-colors flex items-center gap-1.5"
              aria-label="Account"
            >
              <User className="w-[18px] h-[18px]" />
              {user && (
                <span className="hidden xl:inline text-xs font-medium tracking-wide">
                  {user.name.split(' ')[0]}
                </span>
              )}
            </Link>

            <button
              onClick={() => setIsCartOpen(true)}
              className="p-1.5 sm:p-2 text-[#141414] hover:text-[#B8925A] transition-colors relative flex items-center gap-1.5"
              aria-label="Shopping Bag"
            >
              <ShoppingBag className="w-[18px] h-[18px]" />
              {totals.totalCount > 0 && (
                <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#141414] text-[#FAF8F5] text-[10px] font-semibold flex items-center justify-center">
                  {totals.totalCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Expandable Search Bar */}
        {searchOpen && (
          <div className="border-t border-[#141414]/10 bg-[#FAF8F5] px-4 py-3 sm:py-4">
            <form
              onSubmit={handleSearchSubmit}
              className="max-w-2xl mx-auto flex items-center gap-3 border-b border-[#141414]/30 pb-2"
            >
              <Search className="w-4 h-4 text-[#141414]/50" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search silk dresses, linen blazers, bandhgalas, wool coats..."
                className="w-full bg-transparent text-sm focus:outline-none placeholder:text-[#141414]/40"
              />
              <button
                type="submit"
                className="text-xs uppercase tracking-[0.16em] font-semibold text-[#141414] hover:text-[#B8925A] whitespace-nowrap"
              >
                Search
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="p-1 text-[#141414]/50 hover:text-[#141414]"
                aria-label="Close search"
              >
                <X className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}
      </header>

      {/* Mobile Slide-Over Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-[84vw] max-w-xs bg-[#FAF8F5] h-full shadow-2xl flex flex-col justify-between p-6 overflow-y-auto">
            <div>
              <div className="flex items-center justify-between pb-5 border-b border-[#141414]/10">
                <div>
                  <p className="font-editorial text-2xl font-semibold tracking-[0.2em]">ZAVIO</p>
                  <p className="text-[9px] tracking-[0.35em] uppercase text-[#141414]/60">
                    Atelier & Boutique
                  </p>
                </div>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-2 text-[#141414]/70 hover:text-[#141414]"
                  aria-label="Close menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  setModalOpen(true);
                }}
                className="mt-4 w-full flex items-center gap-2 bg-[#EDE8E0] px-3 py-2.5 text-left text-xs"
              >
                <MapPin className="w-4 h-4 text-[#B8925A] shrink-0" />
                <span className="truncate">
                  {locationData?.city
                    ? `Opened in ${locationData.city}`
                    : 'View Live Geofence Location'}
                </span>
              </button>

              <form onSubmit={handleSearchSubmit} className="mt-4 mb-6">
                <div className="flex items-center gap-2 bg-[#EDE8E0]/70 px-3 py-2.5 rounded-sm">
                  <Search className="w-4 h-4 text-[#141414]/50" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search garments..."
                    className="w-full bg-transparent text-sm focus:outline-none"
                  />
                </div>
              </form>

              <div className="space-y-1">
                <Link
                  to="/shop"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-between py-3 text-sm uppercase tracking-[0.15em] font-medium border-b border-[#141414]/10"
                >
                  <span>All Collections</span>
                  <ChevronRight className="w-4 h-4 text-[#141414]/40" />
                </Link>
                {NAV_LINKS.map((link) => (
                  <Link
                    key={link.label}
                    to={link.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-between py-3 text-sm uppercase tracking-[0.15em] font-medium border-b border-[#141414]/10"
                  >
                    <span>{link.label}</span>
                    <ChevronRight className="w-4 h-4 text-[#141414]/40" />
                  </Link>
                ))}
                <Link
                  to="/track-order"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-between py-3 text-sm uppercase tracking-[0.15em] font-medium border-b border-[#141414]/10"
                >
                  <span>Track Order</span>
                  <ChevronRight className="w-4 h-4 text-[#141414]/40" />
                </Link>
              </div>
            </div>

            <div className="pt-6 space-y-3">
              {user?.role === 'admin' && (
                <Link
                  to="/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-center gap-2 w-full py-2.5 border border-[#B8925A] text-[#8F6C38] text-xs uppercase tracking-[0.16em] font-medium"
                >
                  <ShieldCheck className="w-4 h-4" />
                  Atelier Admin Dashboard
                </Link>
              )}
              <Link
                to={user ? '/account' : '/auth'}
                onClick={() => setMobileMenuOpen(false)}
                className="block w-full text-center py-3 bg-[#141414] text-[#FAF8F5] text-xs uppercase tracking-[0.18em] font-medium"
              >
                {user ? `My Account (${user.name.split(' ')[0]})` : 'Sign In / Join Zavio'}
              </Link>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
