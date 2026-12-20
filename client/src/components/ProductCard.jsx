import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, Star } from 'lucide-react';
import { formatPrice } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function ProductCard({ product }) {
  const { toggleWishlist, isWishlisted } = useAuth();
  const { addToCart } = useCart();

  const availableSizes = product.sizes?.length ? product.sizes : ['M'];
  const firstInStockSize =
    product.sizeInventory?.find((s) => s.stock > 0)?.size || availableSizes[0];
  const [selectedSize, setSelectedSize] = useState(firstInStockSize);

  const wishlisted = isWishlisted(product._id);
  const primaryImg = product.images?.[0]?.url || '/images/prod-ivory-dress.jpg';
  const discountPct =
    product.compareAtPrice && product.compareAtPrice > product.price
      ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
      : 0;

  return (
    <div className="group flex flex-col bg-white border border-[#141414]/12 shadow-2xs hover:shadow-lg hover:border-[#B8925A]/60 transition-all duration-300 overflow-hidden">
      {/* Compact Image Frame (shorter on mobile, 4:5 on tablet/desktop) */}
      <div className="relative aspect-[5/4] sm:aspect-[4/5] bg-[#EDE8E0] overflow-hidden">
        <Link to={`/product/${product.slug}`} className="block w-full h-full">
          <img
            src={primaryImg}
            alt={product.name}
            loading="lazy"
            className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
          />
        </Link>

        {/* Top Badges */}
        <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5 pointer-events-none">
          {product.badge && (
            <span className="bg-[#141414]/85 backdrop-blur-xs text-[#FAF8F5] text-[10px] uppercase tracking-[0.14em] px-2 py-0.5">
              {product.badge}
            </span>
          )}
          {discountPct > 0 && (
            <span className="bg-[#B8925A] text-[#141414] text-[10px] font-semibold uppercase tracking-[0.12em] px-2 py-0.5">
              -{discountPct}%
            </span>
          )}
        </div>

        {/* Wishlist Button */}
        <button
          onClick={() => toggleWishlist(product._id)}
          aria-label="Toggle wishlist"
          className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-[#FAF8F5]/95 backdrop-blur-xs flex items-center justify-center text-[#141414] hover:scale-105 transition-transform shadow-sm"
        >
          <Heart
            className={`w-4 h-4 ${wishlisted ? 'fill-[#B8925A] text-[#B8925A]' : 'text-[#141414]'}`}
          />
        </button>
      </div>

      {/* Card Body (no text truncation so full details stay readable on mobile) */}
      <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2 text-[11px] text-[#141414]/60 uppercase tracking-[0.12em]">
            <span>{product.category}</span>
            <span className="flex items-center gap-1 text-[#141414]/80 shrink-0">
              <Star className="w-3 h-3 fill-[#B8925A] text-[#B8925A]" />
              {product.rating?.toFixed(1) || '4.8'}
            </span>
          </div>

          <Link
            to={`/product/${product.slug}`}
            className="block mt-1 font-editorial text-lg leading-snug text-[#141414] hover:text-[#B8925A] transition-colors"
          >
            {product.name}
          </Link>

          <p className="text-xs text-[#141414]/60 mt-0.5">
            {product.subCategory} · {product.brand || 'Zavio Atelier'}
          </p>
        </div>

        {/* Price & Color Swatches */}
        <div className="flex items-center justify-between pt-0.5">
          <div className="flex items-baseline gap-2">
            <span className="text-base font-semibold text-[#141414]">
              {formatPrice(product.price)}
            </span>
            {product.compareAtPrice && product.compareAtPrice > product.price && (
              <span className="text-xs text-[#141414]/45 line-through">
                {formatPrice(product.compareAtPrice)}
              </span>
            )}
          </div>

          {product.colors?.length > 0 && (
            <div className="flex items-center gap-1.5">
              {product.colors.slice(0, 3).map((c) => (
                <span
                  key={c.name}
                  title={c.name}
                  className="w-3.5 h-3.5 rounded-full border border-[#141414]/20"
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          )}
        </div>

        {/* Visible Size Picker + Add to Bag */}
        <div className="pt-2 border-t border-[#141414]/10 space-y-2">
          {availableSizes.length > 0 && product.stock > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {availableSizes.map((sz) => {
                const szEntry = product.sizeInventory?.find((i) => i.size === sz);
                const out = szEntry ? szEntry.stock <= 0 : false;
                return (
                  <button
                    key={sz}
                    type="button"
                    disabled={out}
                    onClick={() => setSelectedSize(sz)}
                    className={`px-2.5 py-0.5 text-[11px] font-semibold border transition-colors ${
                      out
                        ? 'opacity-35 line-through cursor-not-allowed border-[#141414]/10'
                        : selectedSize === sz
                        ? 'bg-[#141414] text-white border-[#141414]'
                        : 'border-[#141414]/20 text-[#141414]/80 hover:border-[#141414]'
                    }`}
                  >
                    {sz}
                  </button>
                );
              })}
            </div>
          )}

          <button
            onClick={() =>
              addToCart(product, {
                size: selectedSize || availableSizes[0] || 'M',
                color: product.colors?.[0]?.name || 'Signature',
              })
            }
            disabled={product.stock === 0}
            className="w-full bg-[#141414] hover:bg-[#B8925A] text-[#FAF8F5] hover:text-[#141414] py-2.5 px-3 text-[11px] uppercase tracking-[0.16em] font-semibold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>{product.stock === 0 ? 'Sold Out' : `Add · Size ${selectedSize}`}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
