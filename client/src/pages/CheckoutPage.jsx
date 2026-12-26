import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Lock,
  ShoppingBag,
  ArrowRight,
  MapPin,
  XCircle,
} from 'lucide-react';
import api, { formatPrice, resolveMediaUrl } from '../services/api';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useGeofence } from '../context/GeofenceContext';
import { useNotifications } from '../context/NotificationContext';

export default function CheckoutPage() {
  const { items, totals, promoCode, clearCart } = useCart();
  const { user } = useAuth();
  const { showToast } = useToast();
  const { locationData, setModalOpen } = useGeofence();
  const { notifications, trackGuestEmail, requestPushPermission } = useNotifications();

  const defaultAddr = user?.addresses?.[0];
  const [form, setForm] = useState({
    customerEmail: user?.email || '',
    fullName: defaultAddr?.fullName || user?.name || '',
    phone: defaultAddr?.phone || user?.phone || '',
    street: defaultAddr?.street || '',
    city: defaultAddr?.city || locationData?.city || '',
    state: defaultAddr?.state || locationData?.state || '',
    postalCode: defaultAddr?.postalCode || '',
    country: defaultAddr?.country || locationData?.country || 'India',
    paymentMethod: 'Card / UPI',
  });

  const [placing, setPlacing] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [placedOrder, setPlacedOrder] = useState(null);

  // Sync user profile into checkout form if auth resolves after mount
  useEffect(() => {
    if (!user) return;
    const addr = user.addresses?.[0];
    setForm((prev) => ({
      ...prev,
      customerEmail: prev.customerEmail || user.email || '',
      fullName: prev.fullName || addr?.fullName || user.name || '',
      phone: prev.phone || addr?.phone || user.phone || '',
      street: prev.street || addr?.street || '',
      city: prev.city || addr?.city || locationData?.city || '',
      state: prev.state || addr?.state || locationData?.state || '',
      postalCode: prev.postalCode || addr?.postalCode || '',
      country: prev.country || addr?.country || locationData?.country || 'India',
    }));
  }, [user, locationData]);

  // Reflect real-time SSE status changes on confirmation screen
  useEffect(() => {
    if (!placedOrder) return;
    const match = notifications.find((n) => n.orderNumber === placedOrder.orderNumber);
    if (match) {
      if (match.type === 'ORDER_ACCEPTED') {
        setPlacedOrder((prev) => ({ ...prev, orderStatus: 'Accepted' }));
      } else if (match.type === 'ORDER_REJECTED') {
        setPlacedOrder((prev) => ({ ...prev, orderStatus: 'Rejected' }));
      } else if (match.type === 'ORDER_CANCELLED') {
        setPlacedOrder((prev) => ({ ...prev, orderStatus: 'Cancelled' }));
      }
    }
  }, [notifications, placedOrder]);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const applySavedAddress = (addr) => {
    setForm((prev) => ({
      ...prev,
      fullName: addr.fullName || prev.fullName,
      phone: addr.phone || prev.phone,
      street: addr.street || prev.street,
      city: addr.city || prev.city,
      state: addr.state || prev.state,
      postalCode: addr.postalCode || prev.postalCode,
      country: addr.country || 'India',
    }));
    showToast(`Applied ${addr.label || 'saved'} address`);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (items.length === 0) return;

    requestPushPermission();
    setPlacing(true);
    try {
      const payload = {
        customerEmail: form.customerEmail,
        items: items.map((i) => ({
          productId: i.productId,
          name: i.name,
          size: i.size,
          color: i.color,
          qty: i.qty,
        })),
        shippingAddress: {
          fullName: form.fullName,
          phone: form.phone,
          street: form.street,
          city: form.city,
          state: form.state,
          postalCode: form.postalCode,
          country: form.country,
        },
        paymentMethod: form.paymentMethod,
        promoCode,
        clientLocation: locationData
          ? {
              latitude: locationData.latitude,
              longitude: locationData.longitude,
              accuracyMeters: locationData.accuracyMeters,
              city: locationData.city,
              state: locationData.state,
              country: locationData.country,
              formattedAddress: locationData.formattedAddress,
              deviceType: locationData.deviceType,
            }
          : null,
      };

      const { data } = await api.post('/orders', payload);
      trackGuestEmail(form.customerEmail);
      setPlacedOrder(data.order);
      clearCart();
      showToast(`Order ${data.order.orderNumber} placed! Awaiting Atelier acceptance.`);
    } catch (err) {
      showToast(err.response?.data?.message || 'Unable to place order', 'error');
    } finally {
      setPlacing(false);
    }
  };

  const handleCancelOrder = async () => {
    if (!placedOrder) return;
    if (!window.confirm(`Cancel order ${placedOrder.orderNumber}?`)) return;
    setCancelling(true);
    try {
      const { data } = await api.put(`/orders/${placedOrder._id}/cancel`, {
        customerEmail: placedOrder.customerEmail,
        reason: 'Cancelled by customer after order placement',
      });
      setPlacedOrder(data.order);
      showToast(`Order ${data.order.orderNumber} cancelled`);
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not cancel order', 'error');
    } finally {
      setCancelling(false);
    }
  };

  if (placedOrder) {
    const canCancel = ['Placed', 'Accepted', 'Processing'].includes(placedOrder.orderStatus);

    return (
      <div className="max-w-2xl mx-auto px-4 py-14 sm:py-20 text-center space-y-6">
        <div
          className={`w-16 h-16 mx-auto rounded-full flex items-center justify-center ${
            placedOrder.orderStatus === 'Cancelled' || placedOrder.orderStatus === 'Rejected'
              ? 'bg-red-900/10'
              : 'bg-emerald-900/10'
          }`}
        >
          {placedOrder.orderStatus === 'Cancelled' || placedOrder.orderStatus === 'Rejected' ? (
            <XCircle className="w-9 h-9 text-red-600" />
          ) : (
            <CheckCircle2 className="w-9 h-9 text-emerald-700" />
          )}
        </div>
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-[#B8925A] font-semibold">
            {placedOrder.orderStatus === 'Accepted'
              ? 'Accepted by Zavio Atelier'
              : placedOrder.orderStatus === 'Cancelled'
              ? 'Order Cancelled'
              : placedOrder.orderStatus === 'Rejected'
              ? 'Order Declined'
              : 'Order Placed'}
          </p>
          <h1 className="font-editorial text-4xl sm:text-5xl mt-2">
            Thank You, {placedOrder.shippingAddress.fullName}
          </h1>
          <p className="text-sm text-[#141414]/70 mt-2 leading-relaxed">
            Your Zavio Fashion order is placed. Live order updates will appear directly inside your
            application notifications as soon as our Atelier accepts your order.
          </p>
        </div>

        <div className="bg-white border border-[#141414]/10 p-6 text-left space-y-4">
          <div className="flex flex-wrap justify-between gap-2 pb-4 border-b border-[#141414]/10 text-sm">
            <div>
              <p className="text-xs uppercase tracking-wider text-[#141414]/55">Order Number</p>
              <p className="font-semibold text-base">{placedOrder.orderNumber}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-[#141414]/55">Total</p>
              <p className="font-semibold text-base">{formatPrice(placedOrder.totalPrice)}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-[#141414]/55">Status</p>
              <span
                className={`inline-block px-2.5 py-0.5 text-xs font-semibold ${
                  placedOrder.orderStatus === 'Accepted'
                    ? 'bg-emerald-100 text-emerald-800'
                    : placedOrder.orderStatus === 'Cancelled' ||
                      placedOrder.orderStatus === 'Rejected'
                    ? 'bg-red-100 text-red-800'
                    : 'bg-[#EDE8E0] text-[#141414]'
                }`}
              >
                {placedOrder.orderStatus}
              </span>
            </div>
          </div>

          <div className="space-y-3">
            {placedOrder.items.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-3">
                  <img
                    src={resolveMediaUrl(item.image)}
                    alt={item.name}
                    className="w-12 h-14 object-cover"
                  />
                  <div>
                    <p className="font-medium">{item.name}</p>
                    <p className="text-xs text-[#141414]/60">
                      Size {item.size} · {item.color} · Qty {item.qty}
                    </p>
                  </div>
                </div>
                <span className="font-medium">{formatPrice(item.price * item.qty)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-3">
          {canCancel && (
            <button
              type="button"
              onClick={handleCancelOrder}
              disabled={cancelling}
              className="px-6 py-3.5 border border-red-600 text-red-700 hover:bg-red-600 hover:text-white text-xs uppercase tracking-[0.2em] font-semibold transition-colors disabled:opacity-50"
            >
              {cancelling ? 'Cancelling...' : 'Cancel Order'}
            </button>
          )}
          <Link
            to={`/track-order?orderNumber=${encodeURIComponent(
              placedOrder.orderNumber
            )}&email=${encodeURIComponent(placedOrder.customerEmail)}`}
            className="px-7 py-3.5 border border-[#B8925A] text-[#8F6C38] hover:bg-[#B8925A] hover:text-[#141414] text-xs uppercase tracking-[0.2em] font-semibold transition-colors"
          >
            Track Order
          </Link>
          <Link
            to="/shop"
            className="px-7 py-3.5 bg-[#141414] text-[#FAF8F5] text-xs uppercase tracking-[0.2em] font-semibold"
          >
            Continue Shopping
          </Link>
          {user && (
            <Link
              to="/account"
              className="px-7 py-3.5 border border-[#141414] text-xs uppercase tracking-[0.2em] font-semibold"
            >
              View My Orders
            </Link>
          )}
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-5">
        <ShoppingBag className="w-10 h-10 mx-auto text-[#141414]/40" />
        <h1 className="font-editorial text-4xl">Your Shopping Bag is Empty</h1>
        <p className="text-sm text-[#141414]/65">
          Select garments from our collection before proceeding to checkout.
        </p>
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 px-7 py-3.5 bg-[#141414] text-white text-xs uppercase tracking-[0.2em]"
        >
          <span>Explore Collection</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.24em] text-[#B8925A] font-semibold">
            Zavio Atelier Checkout
          </p>
          <h1 className="font-editorial text-4xl mt-1">Shipping &amp; Payment</h1>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#EDE8E0] text-xs text-[#141414] w-fit"
        >
          <MapPin className="w-3.5 h-3.5 text-[#B8925A]" />
          <span>
            {locationData?.city
              ? `Live Location: ${locationData.city} (${locationData.insideGeofence ? 'Express Geofence' : 'Standard Zone'})`
              : 'Attach Live GPS Location'}
          </span>
        </button>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Left Form */}
        <div className="lg:col-span-7 space-y-8">
          <div className="bg-white p-6 sm:p-8 border border-[#141414]/10 space-y-5">
            <h2 className="font-editorial text-2xl border-b border-[#141414]/10 pb-3">
              Delivery &amp; Notification Details
            </h2>

            {user?.addresses?.length > 0 && (
              <div className="space-y-2">
                <p className="text-[11px] uppercase tracking-[0.18em] text-[#141414]/60 font-semibold">
                  Select Saved Address (1-Click Fill)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {user.addresses.map((addr, idx) => (
                    <button
                      type="button"
                      key={addr._id || idx}
                      onClick={() => applySavedAddress(addr)}
                      className="text-left p-3 border border-[#141414]/15 hover:border-[#B8925A] bg-[#FAF8F5] text-xs space-y-0.5 transition-colors"
                    >
                      <p className="font-semibold">
                        {addr.label || 'Address'} — {addr.fullName}
                      </p>
                      <p className="text-[#141414]/65 truncate">
                        {addr.street}, {addr.city}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs uppercase tracking-wider text-[#141414]/70 mb-1.5">
                  Email Address (for Order Alerts) *
                </label>
                <input
                  type="email"
                  name="customerEmail"
                  required
                  value={form.customerEmail}
                  onChange={handleChange}
                  className="w-full border border-[#141414]/20 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#141414]"
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-[#141414]/70 mb-1.5">
                  Full Name *
                </label>
                <input
                  type="text"
                  name="fullName"
                  required
                  value={form.fullName}
                  onChange={handleChange}
                  className="w-full border border-[#141414]/20 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#141414]"
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-[#141414]/70 mb-1.5">
                  Phone Number (for SMS Alerts) *
                </label>
                <input
                  type="tel"
                  name="phone"
                  required
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="+91 98XXXXXXXX"
                  className="w-full border border-[#141414]/20 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#141414]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs uppercase tracking-wider text-[#141414]/70 mb-1.5">
                  Street Address &amp; Landmark *
                </label>
                <input
                  type="text"
                  name="street"
                  required
                  value={form.street}
                  onChange={handleChange}
                  className="w-full border border-[#141414]/20 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#141414]"
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-[#141414]/70 mb-1.5">
                  City *
                </label>
                <input
                  type="text"
                  name="city"
                  required
                  value={form.city}
                  onChange={handleChange}
                  className="w-full border border-[#141414]/20 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#141414]"
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-[#141414]/70 mb-1.5">
                  State *
                </label>
                <input
                  type="text"
                  name="state"
                  required
                  value={form.state}
                  onChange={handleChange}
                  className="w-full border border-[#141414]/20 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#141414]"
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-[#141414]/70 mb-1.5">
                  Postal Code *
                </label>
                <input
                  type="text"
                  name="postalCode"
                  required
                  value={form.postalCode}
                  onChange={handleChange}
                  className="w-full border border-[#141414]/20 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#141414]"
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-[#141414]/70 mb-1.5">
                  Country
                </label>
                <input
                  type="text"
                  name="country"
                  value={form.country}
                  onChange={handleChange}
                  className="w-full border border-[#141414]/20 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#141414]"
                />
              </div>
            </div>
          </div>

          <div className="bg-white p-6 sm:p-8 border border-[#141414]/10 space-y-4">
            <h2 className="font-editorial text-2xl border-b border-[#141414]/10 pb-3">
              Payment Method
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {['Card / UPI', 'Cash on Delivery'].map((method) => (
                <label
                  key={method}
                  className={`flex items-center gap-3 p-4 border cursor-pointer transition-colors ${
                    form.paymentMethod === method
                      ? 'border-[#141414] bg-[#EDE8E0]/40'
                      : 'border-[#141414]/20'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={method}
                    checked={form.paymentMethod === method}
                    onChange={handleChange}
                    className="accent-[#141414]"
                  />
                  <span className="text-sm font-medium">{method}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Right Summary */}
        <div className="lg:col-span-5">
          <div className="bg-white p-6 sm:p-8 border border-[#141414]/10 sticky top-28 space-y-5">
            <h2 className="font-editorial text-2xl border-b border-[#141414]/10 pb-3">
              Order Summary
            </h2>

            <div className="space-y-4 max-h-72 overflow-y-auto pr-1">
              {items.map((item) => (
                <div key={item.key} className="flex gap-3 text-sm">
                  <img
                    src={resolveMediaUrl(item.image)}
                    alt={item.name}
                    className="w-14 h-18 object-cover bg-[#EDE8E0] shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{item.name}</p>
                    <p className="text-xs text-[#141414]/60">
                      {item.size} · {item.color} · Qty {item.qty}
                    </p>
                  </div>
                  <span className="font-medium">{formatPrice(item.price * item.qty)}</span>
                </div>
              ))}
            </div>

            <div className="border-t border-[#141414]/10 pt-4 space-y-2 text-sm">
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
                <span>Express Shipping</span>
                <span>{totals.shipping === 0 ? 'Complimentary' : formatPrice(totals.shipping)}</span>
              </div>
              <div className="flex justify-between text-[#141414]/70">
                <span>Estimated GST (5%)</span>
                <span>{formatPrice(totals.tax)}</span>
              </div>
              <div className="flex justify-between font-semibold text-lg pt-3 border-t border-[#141414]/10">
                <span>Total</span>
                <span>{formatPrice(totals.total)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={placing}
              className="w-full py-4 bg-[#141414] hover:bg-[#B8925A] text-[#FAF8F5] hover:text-[#141414] text-xs uppercase tracking-[0.2em] font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
            >
              <Lock className="w-4 h-4" />
              <span>{placing ? 'Confirming Order...' : `Place Order · ${formatPrice(totals.total)}`}</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
