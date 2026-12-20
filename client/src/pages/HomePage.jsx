import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck, Truck, RefreshCw, Scissors } from 'lucide-react';
import api, { resolveMediaUrl } from '../services/api';
import ProductCard from '../components/ProductCard';
import { useSiteSettings } from '../context/SiteSettingsContext';

const FILTER_TABS = ['All', 'Women', 'Men', 'Ethnic & Festive', 'Outerwear', 'Accessories'];

export default function HomePage() {
  const { settings } = useSiteSettings();
  const [products, setProducts] = useState([]);
  const [activeTab, setActiveTab] = useState('All');
  const [loading, setLoading] = useState(true);

  const loadProducts = useCallback(() => {
    setLoading(true);
    const params = activeTab === 'All' ? { limit: 24 } : { category: activeTab, limit: 24 };
    api
      .get('/products', { params })
      .then((res) => setProducts(res.data.products || []))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, [activeTab]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    const onSync = () => loadProducts();
    window.addEventListener('zavio-catalog-updated', onSync);
    window.addEventListener('storage', onSync);
    let bc;
    if (typeof BroadcastChannel !== 'undefined') {
      bc = new BroadcastChannel('zavio_catalog_channel');
      bc.onmessage = (e) => {
        if (!e.data?.type || e.data.type === 'CATALOG_UPDATED') loadProducts();
      };
    }
    return () => {
      window.removeEventListener('zavio-catalog-updated', onSync);
      window.removeEventListener('storage', onSync);
      bc?.close();
    };
  }, [loadProducts]);

  return (
    <div>
      {/* 1. Editorial Full-Bleed Hero */}
      <section className="relative min-h-[76vh] sm:min-h-[85vh] flex items-end pb-12 sm:pb-20 overflow-hidden bg-[#141414] w-full">
        <img
          src={resolveMediaUrl(settings.heroImage, '/images/lookbook-silk.jpg')}
          alt="Zavio Fashion Editorial Collection"
          className="absolute inset-0 w-full h-full object-cover object-top opacity-85"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#141414] via-[#141414]/45 to-black/20" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
          <div className="max-w-2xl space-y-5">
            <h1 className="font-editorial text-4xl sm:text-6xl lg:text-7xl text-[#FAF8F5] leading-[1.04] tracking-tight">
              {settings.heroTitleLine1} <br />
              <span className="italic font-normal text-[#E5C999]">
                {settings.heroTitleHighlight}
              </span>
            </h1>

            <p className="text-sm sm:text-base text-[#FAF8F5]/80 max-w-lg leading-relaxed">
              {settings.heroDescription}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                to="/shop"
                className="px-7 py-3.5 bg-[#FAF8F5] text-[#141414] hover:bg-[#B8925A] hover:text-[#141414] text-xs uppercase tracking-[0.2em] font-semibold inline-flex items-center gap-2 transition-colors"
              >
                <span>Shop Collection</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/shop?category=Ethnic+%26+Festive"
                className="px-7 py-3.5 border border-[#FAF8F5]/40 text-[#FAF8F5] hover:bg-white/10 text-xs uppercase tracking-[0.2em] font-medium transition-colors"
              >
                Heritage Edit
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Shop by Category Editorial Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-[#B8925A] font-semibold">
              Curated Departments
            </p>
            <h2 className="font-editorial text-3xl sm:text-5xl mt-1.5 text-[#141414]">
              Dress With Intention
            </h2>
          </div>
          <Link
            to="/shop"
            className="text-xs uppercase tracking-[0.18em] font-semibold text-[#141414] hover:text-[#B8925A] inline-flex items-center gap-1.5 border-b border-[#141414]/30 pb-1 w-fit transition-colors"
          >
            <span>View Full Catalog</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {(settings.categories || []).map((cat) => (
            <Link
              key={cat.name}
              to={cat.to}
              className="group relative aspect-[16/10] sm:aspect-[4/5] overflow-hidden bg-[#EDE8E0]"
            >
              <img
                src={resolveMediaUrl(cat.image)}
                alt={cat.name}
                loading="lazy"
                className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
              <div className="absolute inset-x-4 bottom-4 sm:inset-x-5 sm:bottom-5 text-[#FAF8F5]">
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#E5C999]">
                  {cat.subtitle}
                </p>
                <div className="flex items-center justify-between mt-1">
                  <h3 className="font-editorial text-xl sm:text-2xl font-medium">{cat.name}</h3>
                  <ArrowRight className="w-4 h-4 -translate-x-1 opacity-70 group-hover:translate-x-0 group-hover:opacity-100 transition-all" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. Curated Garments Showcase with Interactive Filter Tabs */}
      <section className="bg-[#EDE8E0]/45 py-16 sm:py-24 border-y border-[#141414]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div>
              <p className="text-xs uppercase tracking-[0.25em] text-[#B8925A] font-semibold">
                The Atelier Edit
              </p>
              <h2 className="font-editorial text-3xl sm:text-5xl mt-1.5">
                Signature Silhouettes
              </h2>
            </div>

            {/* Category Pills */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 w-full max-w-full min-w-0">
              {FILTER_TABS.map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-4 py-2 text-xs uppercase tracking-[0.16em] whitespace-nowrap transition-colors border ${
                    activeTab === tab
                      ? 'bg-[#141414] text-[#FAF8F5] border-[#141414]'
                      : 'bg-transparent text-[#141414]/75 border-[#141414]/20 hover:border-[#141414]'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="animate-pulse space-y-3">
                  <div className="aspect-[5/4] sm:aspect-[4/5] bg-[#141414]/10" />
                  <div className="h-4 bg-[#141414]/10 w-3/4" />
                  <div className="h-4 bg-[#141414]/10 w-1/3" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
              {products.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          )}

          <div className="mt-12 text-center">
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 px-8 py-3.5 border border-[#141414] text-[#141414] hover:bg-[#141414] hover:text-[#FAF8F5] text-xs uppercase tracking-[0.2em] font-semibold transition-colors"
            >
              <span>Explore All Garments</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 4. Editorial Lookbook Feature */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center bg-[#141414] text-[#FAF8F5] overflow-hidden">
          <div className="lg:col-span-6 aspect-[4/5] sm:aspect-[4/3] lg:aspect-[4/5] overflow-hidden">
            <img
              src={resolveMediaUrl(settings.lookbookImage, '/images/prod-ivory-dress.jpg')}
              alt="Zavio Silk and Flax Atelier"
              loading="lazy"
              className="w-full h-full object-cover object-top"
            />
          </div>
          <div className="lg:col-span-6 p-8 sm:p-12 lg:pr-16 space-y-6">
            <p className="text-xs uppercase tracking-[0.26em] text-[#B8925A] font-semibold">
              {settings.lookbookEyebrow}
            </p>
            <h2 className="font-editorial text-3xl sm:text-5xl leading-tight">
              {settings.lookbookTitle1} <br />
              <span className="italic text-[#E5C999]">{settings.lookbookTitleHighlight}</span>
            </h2>
            <p className="text-sm sm:text-base text-[#FAF8F5]/75 leading-relaxed">
              {settings.lookbookDescription}
            </p>
            <div className="grid grid-cols-2 gap-6 pt-2 border-t border-white/15">
              <div>
                <p className="font-editorial text-3xl text-[#E5C999]">100%</p>
                <p className="text-xs uppercase tracking-[0.15em] text-white/65 mt-1">
                  Natural &amp; Certified Fibers
                </p>
              </div>
              <div>
                <p className="font-editorial text-3xl text-[#E5C999]">48 Hr</p>
                <p className="text-xs uppercase tracking-[0.15em] text-white/65 mt-1">
                  Express Metro Dispatch
                </p>
              </div>
            </div>
            <div className="pt-2">
              <Link
                to="/shop?newArrival=true"
                className="inline-flex items-center gap-2 px-7 py-3.5 bg-[#B8925A] hover:bg-[#c9a36b] text-[#141414] text-xs uppercase tracking-[0.2em] font-semibold transition-colors"
              >
                <span>Discover New Arrivals</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Brand Pillars */}
      <section className="border-t border-[#141414]/10 bg-[#FAF8F5] py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
          <div className="space-y-2">
            <Scissors className="w-5 h-5 text-[#B8925A]" />
            <h3 className="font-editorial text-xl">Atelier Tailoring</h3>
            <p className="text-xs sm:text-sm text-[#141414]/65 leading-relaxed">
              Precision-cut patterns tested across silhouettes for enduring drape and comfort.
            </p>
          </div>
          <div className="space-y-2">
            <Truck className="w-5 h-5 text-[#B8925A]" />
            <h3 className="font-editorial text-xl">Complimentary Shipping</h3>
            <p className="text-xs sm:text-sm text-[#141414]/65 leading-relaxed">
              Insured express delivery on all orders above ₹2,999 in keepsake garment boxes.
            </p>
          </div>
          <div className="space-y-2">
            <RefreshCw className="w-5 h-5 text-[#B8925A]" />
            <h3 className="font-editorial text-xl">14-Day Exchanges</h3>
            <p className="text-xs sm:text-sm text-[#141414]/65 leading-relaxed">
              Complimentary doorstep size exchanges and effortless returns within 14 days.
            </p>
          </div>
          <div className="space-y-2">
            <ShieldCheck className="w-5 h-5 text-[#B8925A]" />
            <h3 className="font-editorial text-xl">Authentic Craft</h3>
            <p className="text-xs sm:text-sm text-[#141414]/65 leading-relaxed">
              Ethically sourced silks, merino wools, and handloom textiles with full provenance.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
