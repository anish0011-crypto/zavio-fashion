import { useEffect, useState, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Heart,
  Ruler,
  ShoppingBag,
  Star,
  ChevronDown,
  ChevronUp,
  Truck,
  ShieldCheck,
  X,
  Zap,
  MapPin,
  RotateCcw,
  Share2,
} from 'lucide-react';
import api, { formatPrice, resolveMediaUrl } from '../services/api';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import ProductCard from '../components/ProductCard';

export default function ProductDetailPage() {
  const { idOrSlug } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { user, toggleWishlist, isWishlisted } = useAuth();
  const { showToast } = useToast();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [recentlyViewed, setRecentlyViewed] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [qty, setQty] = useState(1);
  const [openAccordion, setOpenAccordion] = useState('fabric');
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  // Amazon-style Pincode Delivery Estimator
  const [pincode, setPincode] = useState('400026');
  const [pincodeEta, setPincodeEta] = useState(null);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadProduct = useCallback(() => {
    setLoading(true);
    api
      .get(`/products/${idOrSlug}`)
      .then((res) => {
        const p = res.data.product;
        setProduct(p);
        setRelated(res.data.related || []);
        setActiveImage(0);
        setQty(1);
        const firstAvailableSize =
          p.sizeInventory?.find((s) => s.stock > 0)?.size || p.sizes?.[0] || 'M';
        setSelectedSize(firstAvailableSize);
        setSelectedColor(p.colors?.[0]?.name || 'Signature');

        // Store & read Recently Viewed garments in localStorage
        try {
          const prev = JSON.parse(localStorage.getItem('zavio_recent') || '[]');
          const filtered = prev.filter((item) => item._id !== p._id);
          setRecentlyViewed(filtered.slice(0, 4));
          const updated = [p, ...filtered].slice(0, 6);
          localStorage.setItem('zavio_recent', JSON.stringify(updated));
        } catch {
          setRecentlyViewed([]);
        }
      })
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  }, [idOrSlug]);

  useEffect(() => {
    window.scrollTo(0, 0);
    loadProduct();
  }, [loadProduct]);

  useEffect(() => {
    const onSync = () => loadProduct();
    window.addEventListener('zavio-catalog-updated', onSync);
    window.addEventListener('storage', onSync);
    let bc;
    if (typeof BroadcastChannel !== 'undefined') {
      bc = new BroadcastChannel('zavio_catalog_channel');
      bc.onmessage = onSync;
    }
    return () => {
      window.removeEventListener('zavio-catalog-updated', onSync);
      window.removeEventListener('storage', onSync);
      bc?.close();
    };
  }, [loadProduct]);

  const handleCheckPincode = (e) => {
    e.preventDefault();
    const clean = pincode.trim();
    if (!/^\d{6}$/.test(clean)) {
      showToast('Please enter a valid 6-digit pincode', 'error');
      return;
    }
    const metroPrefixes = ['11', '40', '56', '60', '70', '50', '38', '41'];
    const isMetro = metroPrefixes.some((prefix) => clean.startsWith(prefix));
    const days = isMetro ? 2 : 4;
    const d = new Date();
    d.setDate(d.getDate() + days);
    const etaStr = d.toLocaleDateString('en-IN', {
      weekday: 'long',
      day: 'numeric',
      month: 'short',
    });
    setPincodeEta({
      pincode: clean,
      etaStr,
      express: isMetro,
    });
  };

  const handleAddToBag = () => {
    if (!product) return;
    addToCart(product, { size: selectedSize, color: selectedColor, qty, openDrawer: true });
  };

  const handleBuyNow = () => {
    if (!product) return;
    addToCart(product, { size: selectedSize, color: selectedColor, qty, openDrawer: false });
    navigate('/checkout');
  };

  const handleShareGarment = async () => {
    if (!product) return;
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: product.name, text: product.description, url });
        return;
      } catch {
        // User cancelled or share unsupported, fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      showToast('Product link copied to clipboard');
    } catch {
      showToast('Copy this page link from your browser bar');
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewComment.trim()) return;
    setSubmittingReview(true);
    try {
      const { data } = await api.post(`/products/${product._id}/reviews`, {
        rating: reviewRating,
        comment: reviewComment.trim(),
      });
      setProduct(data.product);
      setReviewComment('');
      showToast('Thank you for reviewing this garment');
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not submit review', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 animate-pulse grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-7 aspect-[3/4] bg-[#EDE8E0]" />
        <div className="lg:col-span-5 space-y-4">
          <div className="h-8 bg-[#EDE8E0] w-3/4" />
          <div className="h-6 bg-[#EDE8E0] w-1/3" />
          <div className="h-32 bg-[#EDE8E0]" />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center space-y-4">
        <h1 className="font-editorial text-4xl">Garment Not Found</h1>
        <Link
          to="/shop"
          className="inline-block px-6 py-3 bg-[#141414] text-white text-xs uppercase tracking-[0.2em]"
        >
          Return to Collection
        </Link>
      </div>
    );
  }

  const images = product.images?.length
    ? product.images
    : [{ url: '/images/prod-ivory-dress.jpg', alt: product.name }];
  const wishlisted = isWishlisted(product._id);
  const savings =
    product.compareAtPrice && product.compareAtPrice > product.price
      ? product.compareAtPrice - product.price
      : 0;
  const discountPct = savings
    ? Math.round((savings / product.compareAtPrice) * 100)
    : 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-14">
      {/* Breadcrumb */}
      <nav className="text-xs uppercase tracking-[0.14em] text-[#141414]/55 mb-6 flex items-center gap-2 overflow-hidden min-w-0">
        <Link to="/" className="hover:text-[#141414]">
          Home
        </Link>
        <span>/</span>
        <Link
          to={`/shop?category=${encodeURIComponent(product.category)}`}
          className="hover:text-[#141414]"
        >
          {product.category}
        </Link>
        <span>/</span>
        <span className="text-[#141414] truncate">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
        {/* Left Gallery */}
        <div className="lg:col-span-7 flex flex-col-reverse sm:flex-row gap-4">
          {images.length > 1 && (
            <div className="flex sm:flex-col gap-3 overflow-x-auto sm:w-20 shrink-0">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveImage(idx)}
                  className={`aspect-[3/4] w-16 sm:w-full overflow-hidden border transition-all ${
                    activeImage === idx
                      ? 'border-[#141414]'
                      : 'border-transparent opacity-60 hover:opacity-100'
                  }`}
                >
                  <img src={resolveMediaUrl(img.url)} alt={img.alt} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}

          <div className="flex-1 aspect-[3/4] bg-[#EDE8E0] overflow-hidden relative">
            <img
              src={resolveMediaUrl(images[activeImage]?.url)}
              alt={product.name}
              className="w-full h-full object-cover"
            />
            {product.badge && (
              <span className="absolute top-4 left-4 bg-[#141414] text-[#FAF8F5] text-[10px] uppercase tracking-[0.18em] px-3 py-1">
                {product.badge}
              </span>
            )}
          </div>
        </div>

        {/* Right Details */}
        <div className="lg:col-span-5 space-y-5">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-[#B8925A] font-semibold">
              {product.brand} · {product.subCategory}
            </p>
            <h1 className="font-editorial text-3xl sm:text-4xl text-[#141414] mt-1.5 leading-tight">
              {product.name}
            </h1>

            <div className="flex flex-wrap items-center justify-between gap-2 mt-3">
              <div className="flex items-baseline gap-2.5">
                <span className="text-2xl font-semibold text-[#141414]">
                  {formatPrice(product.price)}
                </span>
                {savings > 0 && (
                  <>
                    <span className="text-sm text-[#141414]/45 line-through">
                      {formatPrice(product.compareAtPrice)}
                    </span>
                    <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5">
                      Save {formatPrice(savings)} ({discountPct}% OFF)
                    </span>
                  </>
                )}
              </div>
              <div className="flex items-center gap-1.5 text-xs text-[#141414]/75">
                <Star className="w-4 h-4 fill-[#B8925A] text-[#B8925A]" />
                <span className="font-medium">{product.rating?.toFixed(1) || '4.8'}</span>
                <span className="text-[#141414]/45">({product.numReviews || 0})</span>
              </div>
            </div>
            <p className="text-[11px] text-[#141414]/55 mt-1">Inclusive of all taxes</p>
          </div>

          <p className="text-sm text-[#141414]/80 leading-relaxed">{product.description}</p>

          {/* Color Selector */}
          {product.colors?.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs uppercase tracking-[0.18em] text-[#141414]/70">
                Color: <span className="text-[#141414] font-semibold">{selectedColor}</span>
              </p>
              <div className="flex items-center gap-3">
                {product.colors.map((c) => (
                  <button
                    key={c.name}
                    onClick={() => setSelectedColor(c.name)}
                    title={c.name}
                    className={`w-8 h-8 rounded-full border-2 transition-transform ${
                      selectedColor === c.name
                        ? 'border-[#141414] scale-110 ring-2 ring-[#B8925A]/40'
                        : 'border-[#141414]/20'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Size & Quantity Selector */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-xs uppercase tracking-[0.18em] text-[#141414]/70">
                Size: <span className="text-[#141414] font-semibold">{selectedSize}</span>
              </p>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(true)}
                className="inline-flex items-center gap-1.5 text-xs underline underline-offset-4 text-[#141414]/75 hover:text-[#B8925A]"
              >
                <Ruler className="w-3.5 h-3.5" />
                <span>Size Guide</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {product.sizes.map((s) => {
                const sizeEntry = product.sizeInventory?.find((item) => item.size === s);
                const sizeOut = sizeEntry ? sizeEntry.stock <= 0 : product.stock <= 0;
                return (
                  <button
                    key={s}
                    type="button"
                    disabled={sizeOut}
                    onClick={() => {
                      setSelectedSize(s);
                      setQty(1);
                    }}
                    className={`min-w-[48px] px-3 py-2.5 text-xs font-medium border transition-colors ${
                      sizeOut
                        ? 'border-[#141414]/10 text-[#141414]/30 line-through cursor-not-allowed bg-[#EDE8E0]/40'
                        : selectedSize === s
                        ? 'bg-[#141414] text-[#FAF8F5] border-[#141414]'
                        : 'border-[#141414]/20 text-[#141414] hover:border-[#141414]'
                    }`}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity + Stock badge */}
          {(() => {
            const activeSizeEntry = product.sizeInventory?.find((i) => i.size === selectedSize);
            const availableForSize = activeSizeEntry ? activeSizeEntry.stock : product.stock;
            return (
              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-3">
                  <span className="text-xs uppercase tracking-wider text-[#141414]/70">Qty:</span>
                  <select
                    value={qty}
                    onChange={(e) => setQty(Number(e.target.value))}
                    disabled={availableForSize === 0}
                    className="border border-[#141414]/20 bg-white px-3 py-1.5 text-xs font-medium"
                  >
                    {Array.from({ length: Math.max(1, Math.min(8, availableForSize || 1)) }).map(
                      (_, i) => (
                        <option key={i + 1} value={i + 1}>
                          {i + 1}
                        </option>
                      )
                    )}
                  </select>
                </div>
                <span
                  className={`text-xs font-semibold ${
                    availableForSize === 0
                      ? 'text-red-600'
                      : availableForSize <= 5
                      ? 'text-amber-700'
                      : 'text-emerald-700'
                  }`}
                >
                  {availableForSize === 0
                    ? `Size ${selectedSize} Out of Stock`
                    : availableForSize <= 5
                    ? `Only ${availableForSize} left in ${selectedSize}!`
                    : `In Stock (${availableForSize} in ${selectedSize})`}
                </span>
              </div>
            );
          })()}

          {/* Amazon-style Dual CTA: Add to Bag + Buy Now */}
          <div className="space-y-2.5 pt-1">
            <div className="flex gap-2.5">
              <button
                onClick={handleAddToBag}
                disabled={product.stock === 0}
                className="flex-1 py-3.5 bg-[#141414] hover:bg-[#2a2a2a] text-[#FAF8F5] text-xs uppercase tracking-[0.2em] font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{product.stock === 0 ? 'Sold Out' : 'Add to Bag'}</span>
              </button>
              <button
                onClick={() => toggleWishlist(product._id)}
                className="px-4 border border-[#141414]/25 hover:border-[#141414] flex items-center justify-center transition-colors"
                aria-label="Save to wishlist"
              >
                <Heart
                  className={`w-5 h-5 ${
                    wishlisted ? 'fill-[#B8925A] text-[#B8925A]' : 'text-[#141414]'
                  }`}
                />
              </button>
              <button
                type="button"
                onClick={handleShareGarment}
                className="px-4 border border-[#141414]/25 hover:border-[#141414] flex items-center justify-center transition-colors"
                aria-label="Share garment"
                title="Share Garment"
              >
                <Share2 className="w-4 h-4 text-[#141414]" />
              </button>
            </div>

            <button
              onClick={handleBuyNow}
              disabled={product.stock === 0}
              className="w-full py-3.5 bg-[#B8925A] hover:bg-[#a6804b] text-[#141414] text-xs uppercase tracking-[0.2em] font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
            >
              <Zap className="w-4 h-4" />
              <span>Buy Now · Instant Checkout</span>
            </button>
          </div>

          {/* Amazon-style Delivery Pincode Checker */}
          <div className="bg-white border border-[#141414]/15 p-4 space-y-2.5">
            <p className="text-xs uppercase tracking-[0.16em] font-semibold flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#B8925A]" />
              <span>Check Delivery &amp; Express ETA</span>
            </p>
            <form onSubmit={handleCheckPincode} className="flex gap-2 w-full min-w-0">
              <input
                type="text"
                maxLength={6}
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                placeholder="Enter 6-digit pincode"
                className="flex-1 min-w-0 border border-[#141414]/20 px-3 py-2 text-xs focus:outline-none focus:border-[#141414]"
              />
              <button
                type="submit"
                className="px-4 py-2 border border-[#141414] text-xs uppercase tracking-wider font-semibold hover:bg-[#141414] hover:text-white transition-colors shrink-0"
              >
                Check
              </button>
            </form>
            {pincodeEta && (
              <p className="text-xs text-emerald-700 font-medium">
                {pincodeEta.express ? 'Express Hub Delivery: ' : 'Standard Insured Delivery: '}
                Get it by <strong>{pincodeEta.etaStr}</strong> to {pincodeEta.pincode}
              </p>
            )}
          </div>

          {/* Trust & Returns Strip */}
          <div className="bg-[#EDE8E0]/60 p-4 space-y-2 text-xs text-[#141414]/80">
            <div className="flex items-center gap-2.5">
              <Truck className="w-4 h-4 text-[#B8925A]" />
              <span>Complimentary insured shipping above ₹2,999. Cash on Delivery available.</span>
            </div>
            <div className="flex items-center gap-2.5">
              <RotateCcw className="w-4 h-4 text-[#B8925A]" />
              <span>14-Day Easy Returns &amp; Instant Doorstep Size Exchanges.</span>
            </div>
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#B8925A]" />
              <span>Zavio Atelier Certified Authentic Textile &amp; Secure Checkout.</span>
            </div>
          </div>

          {/* Accordions */}
          <div className="border-t border-[#141414]/15 divide-y divide-[#141414]/15">
            {[
              { id: 'fabric', title: 'Fabric & Composition', body: product.fabricDetails },
              { id: 'fit', title: 'Silhouette & Fit', body: product.fit },
              { id: 'care', title: 'Garment Care', body: product.careInstructions },
            ].map((acc) => (
              <div key={acc.id} className="py-3.5">
                <button
                  onClick={() => setOpenAccordion(openAccordion === acc.id ? '' : acc.id)}
                  className="w-full flex items-center justify-between text-xs uppercase tracking-[0.18em] font-semibold text-left"
                >
                  <span>{acc.title}</span>
                  {openAccordion === acc.id ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </button>
                {openAccordion === acc.id && (
                  <p className="mt-2.5 text-sm text-[#141414]/75 leading-relaxed">{acc.body}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Customer Reviews Section */}
      <section className="mt-16 sm:mt-24 pt-12 border-t border-[#141414]/10 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5 space-y-4">
          <p className="text-xs uppercase tracking-[0.22em] text-[#B8925A] font-semibold">
            Client Impressions
          </p>
          <h2 className="font-editorial text-3xl">Reviews ({product.reviews?.length || 0})</h2>

          {user ? (
            <form
              onSubmit={handleReviewSubmit}
              className="bg-white p-5 border border-[#141414]/10 space-y-4"
            >
              <p className="text-xs uppercase tracking-[0.16em] font-semibold">Leave a Review</p>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setReviewRating(num)}
                    className="p-0.5"
                  >
                    <Star
                      className={`w-5 h-5 ${
                        num <= reviewRating ? 'fill-[#B8925A] text-[#B8925A]' : 'text-[#141414]/20'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <textarea
                rows={3}
                required
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share your thoughts on fabric, drape, and fit..."
                className="w-full border border-[#141414]/20 p-3 text-sm focus:outline-none focus:border-[#141414]"
              />
              <button
                type="submit"
                disabled={submittingReview}
                className="px-5 py-2.5 bg-[#141414] text-white text-xs uppercase tracking-[0.16em] disabled:opacity-50"
              >
                {submittingReview ? 'Submitting...' : 'Submit Review'}
              </button>
            </form>
          ) : (
            <p className="text-sm text-[#141414]/65">
              <Link to="/auth" className="underline font-medium text-[#141414]">
                Sign in
              </Link>{' '}
              to share your experience with this garment.
            </p>
          )}
        </div>

        <div className="lg:col-span-7 space-y-4">
          {product.reviews?.length > 0 ? (
            product.reviews.map((rev, i) => (
              <div key={i} className="bg-white p-5 border border-[#141414]/10 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-sm">{rev.name}</span>
                  <div className="flex items-center gap-0.5">
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star key={idx} className="w-3.5 h-3.5 fill-[#B8925A] text-[#B8925A]" />
                    ))}
                  </div>
                </div>
                <p className="text-sm text-[#141414]/75">{rev.comment}</p>
              </div>
            ))
          ) : (
            <div className="bg-[#EDE8E0]/45 p-8 text-center text-sm text-[#141414]/65">
              Be the first Zavio client to review this piece.
            </div>
          )}
        </div>
      </section>

      {/* Related Garments */}
      {related.length > 0 && (
        <section className="mt-16 pt-12 border-t border-[#141414]/10">
          <h2 className="font-editorial text-3xl sm:text-4xl mb-8">Complementary Pieces</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
            {related.map((item) => (
              <ProductCard key={item._id} product={item} />
            ))}
          </div>
        </section>
      )}

      {/* Recently Viewed (Amazon-style Browsing History) */}
      {recentlyViewed.length > 0 && (
        <section className="mt-16 pt-12 border-t border-[#141414]/10">
          <h2 className="font-editorial text-3xl sm:text-4xl mb-8">Recently Viewed by You</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
            {recentlyViewed.map((item) => (
              <ProductCard key={item._id} product={item} />
            ))}
          </div>
        </section>
      )}

      {/* Size Guide Modal */}
      {sizeGuideOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-[#FAF8F5] max-w-lg w-full p-6 sm:p-8 shadow-2xl relative">
            <button
              onClick={() => setSizeGuideOpen(false)}
              className="absolute top-4 right-4 p-1 text-[#141414]/60 hover:text-[#141414]"
              aria-label="Close size guide"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="font-editorial text-3xl mb-1">Zavio Atelier Size Guide</h3>
            <p className="text-xs text-[#141414]/60 mb-5">All garment measurements in inches.</p>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#141414]/20 uppercase tracking-wider">
                    <th className="py-2.5">Size</th>
                    <th className="py-2.5">Chest / Bust</th>
                    <th className="py-2.5">Waist</th>
                    <th className="py-2.5">Hip</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#141414]/10">
                  {[
                    ['XS', '33 – 34"', '26 – 27"', '36 – 37"'],
                    ['S', '35 – 36"', '28 – 29"', '38 – 39"'],
                    ['M', '37 – 38"', '30 – 31"', '40 – 41"'],
                    ['L', '39 – 41"', '32 – 34"', '42 – 44"'],
                    ['XL', '42 – 44"', '35 – 37"', '45 – 47"'],
                  ].map((row) => (
                    <tr key={row[0]}>
                      <td className="py-2.5 font-semibold">{row[0]}</td>
                      <td className="py-2.5">{row[1]}</td>
                      <td className="py-2.5">{row[2]}</td>
                      <td className="py-2.5">{row[3]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
