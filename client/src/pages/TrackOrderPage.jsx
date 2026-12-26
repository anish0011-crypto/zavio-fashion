import { useState, useEffect, useCallback } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Search, Truck, Check, Package, XCircle, ArrowRight } from 'lucide-react';
import api, { formatPrice, resolveMediaUrl } from '../services/api';
import { useToast } from '../context/ToastContext';

const TRACKING_STEPS = ['Placed', 'Accepted', 'Processing', 'Shipped', 'Delivered'];

export default function TrackOrderPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();

  const [orderNumber, setOrderNumber] = useState(searchParams.get('orderNumber') || '');
  const [email, setEmail] = useState(searchParams.get('email') || '');
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const lookupOrder = useCallback(async (num, mail) => {
    if (!num?.trim() || !mail?.trim()) return;
    setLoading(true);
    setErrorMsg('');
    try {
      const { data } = await api.get('/orders/track', {
        params: { orderNumber: num.trim(), email: mail.trim() },
      });
      setOrder(data.order);
    } catch (err) {
      setOrder(null);
      setErrorMsg(err.response?.data?.message || 'Order not found.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const qNum = searchParams.get('orderNumber');
    const qEmail = searchParams.get('email');
    if (qNum && qEmail) {
      lookupOrder(qNum, qEmail);
    }
  }, [searchParams, lookupOrder]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSearchParams({ orderNumber: orderNumber.trim(), email: email.trim() });
  };

  const handleCancelOrder = async () => {
    if (!order) return;
    if (!window.confirm(`Cancel order ${order.orderNumber}?`)) return;
    setCancelling(true);
    try {
      const { data } = await api.put(`/orders/${order._id}/cancel`, {
        customerEmail: order.customerEmail,
        reason: 'Cancelled from Order Tracker',
      });
      setOrder(data.order);
      showToast(`Order ${order.orderNumber} has been cancelled`);
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not cancel order', 'error');
    } finally {
      setCancelling(false);
    }
  };

  const stepIdx = order ? TRACKING_STEPS.indexOf(order.orderStatus) : -1;
  const canCancel = order && ['Placed', 'Accepted', 'Processing'].includes(order.orderStatus);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-8">
      <div className="text-center space-y-2">
        <p className="text-xs uppercase tracking-[0.25em] text-[#B8925A] font-semibold">
          Zavio Client Care
        </p>
        <h1 className="font-editorial text-4xl sm:text-5xl">Track Your Order</h1>
        <p className="text-sm text-[#141414]/65">
          Enter your Order Number (e.g. ZAV-123456) and Email Address to check live Atelier &amp;
          courier status.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#141414]/15 p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-12 gap-3"
      >
        <input
          type="text"
          required
          value={orderNumber}
          onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
          placeholder="Order Number (ZAV-XXXXXX)"
          className="sm:col-span-5 border border-[#141414]/20 px-3.5 py-2.5 text-sm uppercase focus:outline-none focus:border-[#141414]"
        />
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email Address"
          className="sm:col-span-5 border border-[#141414]/20 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#141414]"
        />
        <button
          type="submit"
          disabled={loading}
          className="sm:col-span-2 bg-[#141414] hover:bg-[#B8925A] text-white hover:text-[#141414] px-4 py-2.5 text-xs uppercase tracking-[0.16em] font-semibold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60"
        >
          <Search className="w-3.5 h-3.5" />
          <span>{loading ? '...' : 'Track'}</span>
        </button>
      </form>

      {errorMsg && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 text-center">
          {errorMsg}
        </div>
      )}

      {order && (
        <div className="bg-white border border-[#141414]/15 p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#141414]/10">
            <div>
              <div className="flex items-center gap-2.5">
                <Package className="w-4 h-4 text-[#B8925A]" />
                <span className="font-editorial text-2xl font-semibold">{order.orderNumber}</span>
              </div>
              <p className="text-xs text-[#141414]/60 mt-0.5">
                Placed on{' '}
                {new Date(order.createdAt).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
                {order.estimatedDelivery &&
                  !['Cancelled', 'Rejected', 'Delivered', 'Returned'].includes(
                    order.orderStatus
                  ) && ` · Est. Delivery: ${order.estimatedDelivery}`}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span
                className={`px-3 py-1 text-xs uppercase tracking-wider font-semibold ${
                  order.orderStatus === 'Delivered' || order.orderStatus === 'Accepted'
                    ? 'bg-emerald-100 text-emerald-800'
                    : ['Rejected', 'Cancelled', 'Returned'].includes(order.orderStatus)
                    ? 'bg-red-100 text-red-800'
                    : 'bg-[#EDE8E0] text-[#141414]'
                }`}
              >
                {order.orderStatus}
              </span>
              <span className="font-semibold text-base">{formatPrice(order.totalPrice)}</span>
            </div>
          </div>

          {stepIdx !== -1 && (
            <div className="space-y-3">
              <div className="grid grid-cols-5 gap-1">
                {TRACKING_STEPS.map((st, idx) => {
                  const done = idx <= stepIdx;
                  return (
                    <div key={st} className="flex flex-col items-center text-center gap-1.5">
                      <div
                        className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${
                          done ? 'bg-emerald-700 text-white' : 'bg-[#EDE8E0] text-[#141414]/45'
                        }`}
                      >
                        {done ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                      </div>
                      <span
                        className={`text-[10px] sm:text-xs ${
                          done ? 'font-semibold text-[#141414]' : 'text-[#141414]/45'
                        }`}
                      >
                        {st}
                      </span>
                    </div>
                  );
                })}
              </div>

              {order.trackingNumber && (
                <p className="text-xs text-[#141414]/75 bg-[#FAF8F5] border border-[#141414]/10 px-3.5 py-2.5 flex items-center gap-2">
                  <Truck className="w-4 h-4 text-[#B8925A] shrink-0" />
                  <span>
                    Shipped via <strong>{order.courierPartner || 'Zavio Express'}</strong> ·
                    Tracking ID: <strong className="font-mono">{order.trackingNumber}</strong>
                  </span>
                </p>
              )}
            </div>
          )}

          <div className="space-y-3">
            {order.items.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between gap-3 text-sm">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={resolveMediaUrl(item.image)}
                    alt={item.name}
                    className="w-12 h-16 object-cover bg-[#EDE8E0] shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="font-medium truncate">{item.name}</p>
                    <p className="text-xs text-[#141414]/60">
                      Size {item.size} · {item.color} · Qty {item.qty}
                    </p>
                  </div>
                </div>
                <span className="font-medium shrink-0">{formatPrice(item.price * item.qty)}</span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#141414]/10">
            <Link
              to="/shop"
              className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.16em] font-semibold hover:text-[#B8925A]"
            >
              <span>Continue Shopping</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>

            {canCancel && (
              <button
                onClick={handleCancelOrder}
                disabled={cancelling}
                className="inline-flex items-center gap-1.5 px-4 py-2 border border-red-600/60 text-red-700 hover:bg-red-600 hover:text-white text-xs uppercase tracking-wider font-semibold transition-colors disabled:opacity-50"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>{cancelling ? 'Cancelling...' : 'Cancel Order'}</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
