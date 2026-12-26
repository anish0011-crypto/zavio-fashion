import { createContext, useContext, useState, useEffect, useMemo } from 'react';
import api, { resolveMediaUrl } from '../services/api';
import { useToast } from './ToastContext';

const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
  const { showToast } = useToast();
  const [items, setItems] = useState(() => {
    try {
      const saved = localStorage.getItem('zavio_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [promoCode, setPromoCode] = useState('');
  const [discountPercent, setDiscountPercent] = useState(0);
  const [minOrderAmount, setMinOrderAmount] = useState(0);

  useEffect(() => {
    localStorage.setItem('zavio_cart', JSON.stringify(items));
  }, [items]);

  const addToCart = (product, { size, color, qty = 1, openDrawer = true } = {}) => {
    const chosenSize = size || product.sizes?.[0] || 'M';
    const chosenColor = color || product.colors?.[0]?.name || 'Signature';
    const key = `${product._id}-${chosenSize}-${chosenColor}`;
    const sizeEntry = product.sizeInventory?.find((s) => s.size === chosenSize);
    const maxStock = sizeEntry ? sizeEntry.stock : product.stock || 20;

    setItems((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) =>
          i.key === key ? { ...i, qty: Math.min(maxStock, i.qty + qty), maxStock } : i
        );
      }
      return [
        ...prev,
        {
          key,
          productId: product._id,
          name: product.name,
          slug: product.slug,
          price: product.price,
          image: resolveMediaUrl(product.images?.[0]?.url),
          size: chosenSize,
          color: chosenColor,
          qty,
          maxStock,
        },
      ];
    });
    if (openDrawer) {
      setIsCartOpen(true);
      showToast(`Added ${product.name} (${chosenSize}) to bag`);
    }
  };

  const updateQty = (key, delta) => {
    setItems((prev) =>
      prev
        .map((item) => {
          if (item.key !== key) return item;
          const nextQty = item.qty + delta;
          if (nextQty <= 0) return null;
          return { ...item, qty: Math.min(item.maxStock || 20, nextQty) };
        })
        .filter(Boolean)
    );
  };

  const removeItem = (key) => {
    setItems((prev) => prev.filter((item) => item.key !== key));
  };

  const clearCart = () => {
    setItems([]);
    setPromoCode('');
    setDiscountPercent(0);
    setMinOrderAmount(0);
  };

  const totals = useMemo(() => {
    const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
    const promoEligible = Boolean(promoCode) && subtotal >= minOrderAmount;
    const activePct = promoEligible ? discountPercent : 0;
    const discountAmount = Math.round((subtotal * activePct) / 100);
    const discountedSubtotal = Math.max(0, subtotal - discountAmount);
    const shipping = items.length === 0 ? 0 : discountedSubtotal >= 2999 ? 0 : 199;
    const tax = Math.round(discountedSubtotal * 0.05);
    const total = discountedSubtotal + shipping + tax;
    const freeShippingThreshold = 2999;
    const remainingForFreeShipping = Math.max(0, freeShippingThreshold - discountedSubtotal);
    const totalCount = items.reduce((sum, i) => sum + i.qty, 0);

    return {
      subtotal,
      discountAmount,
      promoEligible,
      minOrderAmount,
      shipping,
      tax,
      total,
      freeShippingThreshold,
      remainingForFreeShipping,
      totalCount,
    };
  }, [items, promoCode, discountPercent, minOrderAmount]);

  const applyPromo = async (code) => {
    const clean = code.trim().toUpperCase();
    if (!clean) {
      setPromoCode('');
      setDiscountPercent(0);
      setMinOrderAmount(0);
      return false;
    }
    try {
      const { data } = await api.post('/admin/coupons/validate', {
        code: clean,
        subtotal: totals.subtotal,
      });
      setPromoCode(data.coupon.code);
      setDiscountPercent(data.coupon.discountPercent);
      setMinOrderAmount(data.coupon.minOrderAmount || 0);
      showToast(`Code ${data.coupon.code} applied (${data.coupon.discountPercent}% off)`);
      return true;
    } catch (err) {
      showToast(err.response?.data?.message || 'Invalid or expired promo code', 'error');
      return false;
    }
  };

  return (
    <CartContext.Provider
      value={{
        items,
        isCartOpen,
        setIsCartOpen,
        promoCode,
        applyPromo,
        addToCart,
        updateQty,
        removeItem,
        clearCart,
        totals,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);
