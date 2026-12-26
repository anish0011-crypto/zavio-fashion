import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  LogOut,
  Package,
  Heart,
  ShieldCheck,
  XCircle,
  MapPin,
  Plus,
  Trash2,
  Printer,
  RotateCcw,
  RefreshCw,
  Check,
  Truck,
} from 'lucide-react';
import api, { formatPrice, resolveMediaUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { useNotifications } from '../context/NotificationContext';
import ProductCard from '../components/ProductCard';

const TRACKING_STEPS = ['Placed', 'Accepted', 'Processing', 'Shipped', 'Delivered'];

export default function AccountPage() {
  const { user, setUser, loading, logout } = useAuth();
  const { addToCart } = useCart();
  const { showToast } = useToast();
  const { notifications } = useNotifications();
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [cancellingId, setCancellingId] = useState('');
  const [returningId, setReturningId] = useState('');
  const [activeTab, setActiveTab] = useState('orders');

  // Saved Delivery Address Form (Amazon-style Address Book)
  const [addrFormOpen, setAddrFormOpen] = useState(false);
  const [addrForm, setAddrForm] = useState({
    label: 'Home',
    fullName: '',
    phone: '',
    street: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
  });
  const [savingAddr, setSavingAddr] = useState(false);

  const navigate = useNavigate();

  const fetchOrders = useCallback(() => {
    if (!user) return;
    api
      .get('/orders/my-orders')
      .then((res) => setOrders(res.data.orders || []))
      .catch(() => setOrders([]))
      .finally(() => setLoadingOrders(false));
  }, [user]);

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth');
      return;
    }
    if (user) {
      fetchOrders();
    }
  }, [user, loading, navigate, fetchOrders]);

  useEffect(() => {
    if (user && notifications.length > 0) {
      fetchOrders();
    }
  }, [notifications.length, user, fetchOrders]);

  const handleCancelOrder = async (order) => {
    if (!window.confirm(`Are you sure you want to cancel order ${order.orderNumber}?`)) return;
    setCancellingId(order._id);
    try {
      const { data } = await api.put(`/orders/${order._id}/cancel`, {
        reason: 'Cancelled by customer from account orders',
      });
      setOrders((prev) => prev.map((o) => (o._id === order._id ? data.order : o)));
      showToast(`Order ${order.orderNumber} has been cancelled`);
    } catch (err) {
      showToast(err.response?.data?.message || 'Unable to cancel order', 'error');
    } finally {
      setCancellingId('');
    }
  };

  const handleRequestReturn = async (order) => {
    const reason = window.prompt('Reason for return / exchange:', 'Size / Fit Exchange');
    if (!reason) return;
    setReturningId(order._id);
    try {
      const { data } = await api.put(`/orders/${order._id}/return`, { reason });
      setOrders((prev) => prev.map((o) => (o._id === order._id ? data.order : o)));
      showToast(`Return request submitted for ${order.orderNumber}`);
    } catch (err) {
      showToast(err.response?.data?.message || 'Unable to request return', 'error');
    } finally {
      setReturningId('');
    }
  };

  const handleBuyAgain = (order) => {
    for (const item of order.items) {
      addToCart(
        {
          _id: item.product,
          name: item.name,
          slug: item.slug,
          price: item.price,
          images: [{ url: item.image }],
          sizes: [item.size],
          colors: [{ name: item.color }],
          stock: 10,
        },
        { size: item.size, color: item.color, qty: item.qty, openDrawer: true }
      );
    }
  };

  const handlePrintInvoice = (order) => {
    const win = window.open('', '_blank', 'width=760,height=900');
    if (!win) return;
    const rows = order.items
      .map(
        (i) =>
          `<tr>
            <td style="padding:8px;border-bottom:1px solid #ddd">${i.name} (${i.size}, ${i.color})</td>
            <td style="padding:8px;border-bottom:1px solid #ddd;text-align:center">${i.qty}</td>
            <td style="padding:8px;border-bottom:1px solid #ddd;text-align:right">₹${(
              i.price * i.qty
            ).toLocaleString('en-IN')}</td>
          </tr>`
      )
      .join('');

    win.document.write(`
      <html><head><title>Invoice ${order.orderNumber} — Zavio Fashion</title></head>
      <body style="font-family:Arial,sans-serif;padding:32px;color:#141414;">
        <h1 style="letter-spacing:4px;margin-bottom:4px;">ZAVIO FASHION</h1>
        <p style="color:#666;margin-top:0;">Tax Invoice / Order Receipt</p>
        <hr/>
        <p><strong>Order #:</strong> ${order.orderNumber} &nbsp;|&nbsp; <strong>Date:</strong> ${new Date(
          order.createdAt
        ).toLocaleDateString('en-IN')}</p>
        <p><strong>Billed To:</strong> ${order.shippingAddress?.fullName}, ${
      order.shippingAddress?.street
    }, ${order.shippingAddress?.city}, ${order.shippingAddress?.state} - ${
      order.shippingAddress?.postalCode
    } (${order.shippingAddress?.phone})</p>
        <table style="width:100%;border-collapse:collapse;margin-top:16px;">
          <thead>
            <tr style="background:#f5f2ed;text-align:left;">
              <th style="padding:8px;">Garment</th>
              <th style="padding:8px;text-align:center;">Qty</th>
              <th style="padding:8px;text-align:right;">Amount</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
        <div style="margin-top:20px;text-align:right;">
          <p>Subtotal: ₹${order.itemsPrice.toLocaleString('en-IN')}</p>
          ${
            order.discountAmount
              ? `<p style="color:green;">Discount (${order.promoCode}): -₹${order.discountAmount.toLocaleString(
                  'en-IN'
                )}</p>`
              : ''
          }
          <p>Shipping: ₹${order.shippingPrice.toLocaleString('en-IN')}</p>
          <p>GST (5%): ₹${order.taxPrice.toLocaleString('en-IN')}</p>
          <h2>Total: ₹${order.totalPrice.toLocaleString('en-IN')}</h2>
        </div>
        <script>window.print();</script>
      </body></html>
    `);
    win.document.close();
  };

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    setSavingAddr(true);
    try {
      const updated = [...(user.addresses || []), addrForm];
      const { data } = await api.put('/auth/profile', { addresses: updated });
      setUser(data.user);
      setAddrFormOpen(false);
      setAddrForm({
        label: 'Home',
        fullName: '',
        phone: '',
        street: '',
        city: '',
        state: '',
        postalCode: '',
        country: 'India',
      });
      showToast('Delivery address saved to your address book');
    } catch {
      showToast('Could not save address', 'error');
    } finally {
      setSavingAddr(false);
    }
  };

  const handleDeleteAddress = async (idx) => {
    try {
      const updated = (user.addresses || []).filter((_, i) => i !== idx);
      const { data } = await api.put('/auth/profile', { addresses: updated });
      setUser(data.user);
      showToast('Address removed');
    } catch {
      showToast('Could not delete address', 'error');
    }
  };

  if (loading || !user) return null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#141414]/10 pb-8">
        <div>
          <p className="text-xs uppercase tracking-[0.24em] text-[#B8925A] font-semibold">
            Zavio Privé Member
          </p>
          <h1 className="font-editorial text-4xl sm:text-5xl mt-1">{user.name}</h1>
          <p className="text-sm text-[#141414]/65 mt-1">{user.email}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {user.role === 'admin' && (
            <Link
              to="/admin"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#B8925A] text-[#141414] text-xs uppercase tracking-[0.18em] font-semibold"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Seller Dashboard</span>
            </Link>
          )}
          <button
            onClick={() => {
              logout();
              navigate('/');
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 border border-[#141414]/25 text-xs uppercase tracking-[0.18em] hover:bg-[#141414] hover:text-white transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Amazon-style Account Tabs */}
      <div className="flex gap-6 border-b border-[#141414]/10 overflow-x-auto no-scrollbar">
        {[
          { id: 'orders', label: `Your Orders (${orders.length})`, icon: Package },
          { id: 'addresses', label: `Your Addresses (${user.addresses?.length || 0})`, icon: MapPin },
          { id: 'wishlist', label: `Wish List (${user.wishlist?.length || 0})`, icon: Heart },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`pb-3 inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] font-semibold border-b-2 whitespace-nowrap transition-colors ${
                activeTab === t.id
                  ? 'border-[#141414] text-[#141414]'
                  : 'border-transparent text-[#141414]/50'
              }`}
            >
              <Icon className="w-4 h-4 text-[#B8925A]" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* YOUR ORDERS TAB */}
      {activeTab === 'orders' && (
        <section className="space-y-5">
          {loadingOrders ? (
            <div className="h-32 bg-[#EDE8E0]/50 animate-pulse" />
          ) : orders.length === 0 ? (
            <div className="bg-white border border-[#141414]/10 p-8 text-center space-y-3">
              <p className="text-sm text-[#141414]/70">You haven’t placed any orders yet.</p>
              <Link
                to="/shop"
                className="inline-block px-6 py-2.5 bg-[#141414] text-white text-xs uppercase tracking-[0.18em]"
              >
                Explore Garments
              </Link>
            </div>
          ) : (
            <div className="space-y-5">
              {orders.map((order) => {
                const canCancel = ['Placed', 'Accepted', 'Processing'].includes(order.orderStatus);
                const canReturn =
                  order.orderStatus === 'Delivered' &&
                  (!order.returnRequest || order.returnRequest.status === 'None');
                const stepIdx = TRACKING_STEPS.indexOf(order.orderStatus);

                return (
                  <div
                    key={order._id}
                    className="bg-white border border-[#141414]/15 p-5 sm:p-6 space-y-5"
                  >
                    {/* Header */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#141414]/10 text-sm">
                      <div>
                        <span className="font-semibold text-base">{order.orderNumber}</span>
                        <span className="text-[#141414]/50 ml-3 text-xs">
                          Ordered{' '}
                          {new Date(order.createdAt).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </span>
                        {order.estimatedDelivery &&
                          !['Cancelled', 'Rejected', 'Delivered', 'Returned'].includes(
                            order.orderStatus
                          ) && (
                            <span className="ml-3 text-xs text-emerald-700 font-medium">
                              Arriving by {order.estimatedDelivery}
                            </span>
                          )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-3 py-1 text-xs uppercase tracking-wider font-semibold ${
                            order.orderStatus === 'Delivered' || order.orderStatus === 'Accepted'
                              ? 'bg-emerald-100 text-emerald-800'
                              : order.orderStatus === 'Rejected' ||
                                order.orderStatus === 'Cancelled' ||
                                order.orderStatus === 'Returned'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-[#EDE8E0] text-[#141414]'
                          }`}
                        >
                          {order.orderStatus}
                        </span>
                        <span className="font-semibold text-base">
                          {formatPrice(order.totalPrice)}
                        </span>
                      </div>
                    </div>

                    {/* Amazon-style Visual Tracking Stepper */}
                    {stepIdx !== -1 && (
                      <div className="py-2">
                        <div className="grid grid-cols-5 gap-1">
                          {TRACKING_STEPS.map((st, idx) => {
                            const done = idx <= stepIdx;
                            return (
                              <div key={st} className="flex flex-col items-center text-center gap-1.5">
                                <div
                                  className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${
                                    done
                                      ? 'bg-emerald-700 text-white'
                                      : 'bg-[#EDE8E0] text-[#141414]/45'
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
                          <p className="text-xs text-[#141414]/70 mt-3 flex items-center gap-1.5 bg-[#FAF8F5] px-3 py-2 border border-[#141414]/10">
                            <Truck className="w-3.5 h-3.5 text-[#B8925A]" />
                            <span>
                              Shipped via <strong>{order.courierPartner || 'Zavio Express'}</strong> ·
                              Tracking ID: <strong className="font-mono">{order.trackingNumber}</strong>
                            </span>
                          </p>
                        )}
                      </div>
                    )}

                    {/* Items */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {order.items.map((item, idx) => (
                        <div key={idx} className="flex items-center gap-3 text-sm">
                          <img
                            src={resolveMediaUrl(item.image)}
                            alt={item.name}
                            className="w-14 h-18 object-cover bg-[#EDE8E0]"
                          />
                          <div className="min-w-0">
                            <Link
                              to={`/product/${item.slug || item.product}`}
                              className="font-medium truncate block hover:text-[#B8925A]"
                            >
                              {item.name}
                            </Link>
                            <p className="text-xs text-[#141414]/60">
                              {item.size} · {item.color} · Qty {item.qty}
                            </p>
                            <p className="text-xs font-semibold mt-0.5">
                              {formatPrice(item.price)}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Return Status Banner */}
                    {order.returnRequest && order.returnRequest.status !== 'None' && (
                      <div className="bg-[#FAF8F5] border border-[#B8925A]/40 px-4 py-2.5 text-xs flex flex-wrap justify-between gap-2">
                        <span>
                          <strong>Return Status:</strong> {order.returnRequest.status} (
                          {order.returnRequest.reason})
                        </span>
                        {order.returnRequest.adminNote && (
                          <span className="text-[#141414]/70">
                            Note: {order.returnRequest.adminNote}
                          </span>
                        )}
                      </div>
                    )}

                    {/* Action Buttons Row (Amazon style) */}
                    <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-[#141414]/10">
                      <button
                        onClick={() => handleBuyAgain(order)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#141414] hover:bg-[#B8925A] text-white hover:text-[#141414] text-xs uppercase tracking-wider font-semibold transition-colors"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Buy It Again</span>
                      </button>

                      <button
                        onClick={() => handlePrintInvoice(order)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#141414]/25 hover:border-[#141414] text-xs uppercase tracking-wider font-medium transition-colors"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Tax Invoice</span>
                      </button>

                      {canCancel && (
                        <button
                          onClick={() => handleCancelOrder(order)}
                          disabled={cancellingId === order._id}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-red-600/50 text-red-700 hover:bg-red-600 hover:text-white text-xs uppercase tracking-wider font-medium transition-colors disabled:opacity-50"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>{cancellingId === order._id ? 'Cancelling...' : 'Cancel Order'}</span>
                        </button>
                      )}

                      {canReturn && (
                        <button
                          onClick={() => handleRequestReturn(order)}
                          disabled={returningId === order._id}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#B8925A] text-[#8F6C38] hover:bg-[#B8925A] hover:text-[#141414] text-xs uppercase tracking-wider font-semibold transition-colors"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Return / Replace</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* YOUR ADDRESSES TAB (Amazon-style Address Book) */}
      {activeTab === 'addresses' && (
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-editorial text-3xl">Saved Delivery Addresses</h2>
            <button
              onClick={() => setAddrFormOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#141414] text-white text-xs uppercase tracking-[0.16em]"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Address</span>
            </button>
          </div>

          {addrFormOpen && (
            <form
              onSubmit={handleSaveAddress}
              className="bg-white border border-[#141414]/15 p-6 grid grid-cols-1 sm:grid-cols-2 gap-4"
            >
              <input
                type="text"
                required
                placeholder="Label (Home / Office)"
                value={addrForm.label}
                onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })}
                className="border border-[#141414]/20 px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                placeholder="Full Name"
                value={addrForm.fullName}
                onChange={(e) => setAddrForm({ ...addrForm, fullName: e.target.value })}
                className="border border-[#141414]/20 px-3 py-2 text-sm"
              />
              <input
                type="tel"
                required
                placeholder="Phone Number"
                value={addrForm.phone}
                onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })}
                className="border border-[#141414]/20 px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                placeholder="Postal Code"
                value={addrForm.postalCode}
                onChange={(e) => setAddrForm({ ...addrForm, postalCode: e.target.value })}
                className="border border-[#141414]/20 px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                placeholder="Street Address & Landmark"
                value={addrForm.street}
                onChange={(e) => setAddrForm({ ...addrForm, street: e.target.value })}
                className="sm:col-span-2 border border-[#141414]/20 px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                placeholder="City"
                value={addrForm.city}
                onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                className="border border-[#141414]/20 px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                placeholder="State"
                value={addrForm.state}
                onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })}
                className="border border-[#141414]/20 px-3 py-2 text-sm"
              />
              <div className="sm:col-span-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAddrFormOpen(false)}
                  className="px-4 py-2 border border-[#141414]/20 text-xs uppercase tracking-wider"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingAddr}
                  className="px-5 py-2 bg-[#141414] text-white text-xs uppercase tracking-wider"
                >
                  {savingAddr ? 'Saving...' : 'Save Address'}
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(user.addresses || []).length === 0 ? (
              <p className="text-sm text-[#141414]/65 col-span-3">
                No saved addresses yet. Add one for faster one-click checkout.
              </p>
            ) : (
              user.addresses.map((addr, idx) => (
                <div
                  key={addr._id || idx}
                  className="bg-white border border-[#141414]/15 p-5 flex flex-col justify-between space-y-3"
                >
                  <div className="space-y-1 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="px-2 py-0.5 bg-[#EDE8E0] text-[10px] uppercase tracking-wider font-semibold">
                        {addr.label || 'Address'}
                      </span>
                      <button
                        onClick={() => handleDeleteAddress(idx)}
                        className="text-[#141414]/45 hover:text-red-600"
                        aria-label="Delete address"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="font-semibold pt-1">{addr.fullName}</p>
                    <p className="text-xs text-[#141414]/75">{addr.street}</p>
                    <p className="text-xs text-[#141414]/75">
                      {addr.city}, {addr.state} - {addr.postalCode}
                    </p>
                    <p className="text-xs text-[#141414]/75">Phone: {addr.phone}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      )}

      {/* WISHLIST TAB */}
      {activeTab === 'wishlist' && (
        <section className="space-y-5">
          {user.wishlist?.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
              {user.wishlist.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          ) : (
            <p className="text-sm text-[#141414]/65">
              Tap the heart icon on any garment to curate your personal wardrobe wishlist.
            </p>
          )}
        </section>
      )}
    </div>
  );
}
