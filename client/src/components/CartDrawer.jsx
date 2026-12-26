import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Minus, Plus, Trash2, ShoppingBag, Truck, ArrowRight } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatPrice, resolveMediaUrl } from '../services/api';

export default function CartDrawer() {
  const {
    items,
    isCartOpen,
    setIsCartOpen,
    updateQty,
    removeItem,
    totals,
    promoCode,
    applyPromo,
  } = useCart();
  const [promoInput, setPromoInput] = useState(promoCode || '');
  const navigate = useNavigate();

  if (!isCartOpen) return null;

  const progressPct = Math.min(
    100,
    Math.round(((totals.freeShippingThreshold - totals.remainingForFreeShipping) / totals.freeShippingThreshold) * 100)
  );

  const handleCheckout = () => {
    setIsCartOpen(false);
    navigate('/checkout');
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity"
        onClick={() => setIsCartOpen(false)}
      />

      {/* Drawer Panel */}
      <aside className="relative w-full max-w-md bg-[#FAF8F5] h-full shadow-2xl flex flex-col">
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#141414]/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#141414]" />
            <h2 className="font-editorial text-2xl tracking-wide">
              Shopping Bag ({totals.totalCount})
            </h2>
          </div>
          <button
            onClick={() => setIsCartOpen(false)}
            className="p-1.5 text-[#141414]/60 hover:text-[#141414] transition-colors"
            aria-label="Close bag"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Shipping Progress */}
        <div className="px-6 py-3 bg-[#EDE8E0]/60 border-b border-[#141414]/10">
          <div className="flex items-center gap-2 text-xs text-[#141414]/80 mb-2">
            <Truck className="w-4 h-4 text-[#B8925A] shrink-0" />
            {totals.remainingForFreeShipping === 0 ? (
              <span>
                You have unlocked <strong className="font-semibold">Complimentary Express Shipping</strong>
              </span>
            ) : (
              <span>
                Add <strong>{formatPrice(totals.remainingForFreeShipping)}</strong> more for free
                express delivery
              </span>
            )}
          </div>
          <div className="w-full h-1 bg-[#141414]/10 overflow-hidden">
            <div
              className="h-full bg-[#B8925A] transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Bag Items */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-4">
              <div className="w-16 h-16 rounded-full bg-[#EDE8E0] flex items-center justify-center">
                <ShoppingBag className="w-7 h-7 text-[#141414]/40" />
              </div>
              <div>
                <p className="font-editorial text-2xl text-[#141414]">Your bag is empty</p>
                <p className="text-sm text-[#141414]/60 mt-1">
                  Explore our curated silks, linen tailoring, and heritage pieces.
                </p>
              </div>
              <button
                onClick={() => {
                  setIsCartOpen(false);
                  navigate('/shop');
                }}
                className="px-6 py-3 bg-[#141414] text-[#FAF8F5] text-xs uppercase tracking-[0.18em] font-medium hover:bg-[#B8925A] hover:text-[#141414] transition-colors"
              >
                Explore Collection
              </button>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.key}
                className="flex gap-4 pb-5 border-b border-[#141414]/10 last:border-none"
              >
                <img
                  src={resolveMediaUrl(item.image)}
                  alt={item.name}
                  className="w-20 h-26 object-cover bg-[#EDE8E0] shrink-0"
                />
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-editorial text-base leading-snug text-[#141414] line-clamp-2">
                        {item.name}
                      </h3>
                      <button
                        onClick={() => removeItem(item.key)}
                        className="text-[#141414]/40 hover:text-red-600 transition-colors p-0.5"
                        aria-label="Remove item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-[#141414]/60 mt-1">
                      Size: <span className="text-[#141414] font-medium">{item.size}</span> ·{' '}
                      <span>{item.color}</span>
                    </p>
                  </div>

                  <div className="flex items-center justify-between mt-3">
                    <div className="inline-flex items-center border border-[#141414]/20">
                      <button
                        onClick={() => updateQty(item.key, -1)}
                        className="p-1.5 hover:bg-[#EDE8E0] transition-colors"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="px-3 text-xs font-medium">{item.qty}</span>
                      <button
                        onClick={() => updateQty(item.key, 1)}
                        className="p-1.5 hover:bg-[#EDE8E0] transition-colors"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <span className="text-sm font-semibold">
                      {formatPrice(item.price * item.qty)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer Totals */}
        {items.length > 0 && (
          <div className="border-t border-[#141414]/10 bg-white px-6 py-5 space-y-4">
            {/* Promo Code */}
            <div className="flex gap-2 w-full min-w-0">
              <input
                type="text"
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value)}
                placeholder="Promo code (e.g. ZAVIO10)"
                className="flex-1 min-w-0 border border-[#141414]/20 px-3 py-2 text-xs uppercase tracking-wider focus:outline-none focus:border-[#141414]"
              />
              <button
                type="button"
                onClick={() => applyPromo(promoInput)}
                className="px-4 py-2 border border-[#141414] text-xs uppercase tracking-[0.16em] font-medium hover:bg-[#141414] hover:text-white transition-colors shrink-0"
              >
                Apply
              </button>
            </div>

            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#141414]/70">
                <span>Subtotal</span>
                <span>{formatPrice(totals.subtotal)}</span>
              </div>
              {totals.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span>Promo ({promoCode})</span>
                  <span>-{formatPrice(totals.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#141414]/70">
                <span>Shipping</span>
                <span>{totals.shipping === 0 ? 'Complimentary' : formatPrice(totals.shipping)}</span>
              </div>
              <div className="flex justify-between font-semibold text-base pt-2 border-t border-[#141414]/10">
                <span>Estimated Total</span>
                <span>{formatPrice(totals.total)}</span>
              </div>
            </div>

            <button
              onClick={handleCheckout}
              className="w-full py-3.5 bg-[#141414] hover:bg-[#B8925A] text-[#FAF8F5] hover:text-[#141414] text-xs uppercase tracking-[0.2em] font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
