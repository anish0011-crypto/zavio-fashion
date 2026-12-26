import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Trash2,
  PackageCheck,
  Shirt,
  IndianRupee,
  X,
  Check,
  XCircle,
  MapPin,
  Smartphone,
  Mail,
  ExternalLink,
  RefreshCw,
  TrendingUp,
  AlertTriangle,
  Users,
  Tag,
  Download,
  Truck,
  RotateCcw,
  Search,
  Upload,
} from 'lucide-react';
import api, { formatPrice, notifyCatalogUpdated, resolveMediaUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useSiteSettings } from '../context/SiteSettingsContext';

const ORDER_STATUSES = [
  'Placed',
  'Accepted',
  'Processing',
  'Shipped',
  'Delivered',
  'Rejected',
  'Cancelled',
  'Returned',
];

export default function AdminPage() {
  const { user, loading } = useAuth();
  const { showToast } = useToast();
  const { settings, broadcastSettingsUpdate } = useSiteSettings();
  const navigate = useNavigate();

  const [siteForm, setSiteForm] = useState(settings);
  const [savingSite, setSavingSite] = useState(false);

  useEffect(() => {
    setSiteForm(settings);
  }, [settings]);

  const [tab, setTab] = useState('overview');
  const [analytics, setAnalytics] = useState(null);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [geoVisits, setGeoVisits] = useState([]);

  const [orderFilter, setOrderFilter] = useState('All');
  const [orderSearch, setOrderSearch] = useState('');
  const [inventoryView, setInventoryView] = useState('cards'); // 'cards' | 'table'
  const [busyOrderId, setBusyOrderId] = useState('');

  // Add / Edit Garment Modal
  const PRESET_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', 'Free Size', 'One Size', '28', '30', '32', '34', '36'];
  const DEFAULT_SIZE_INVENTORY = [
    { size: 'S', stock: 8 },
    { size: 'M', stock: 10 },
    { size: 'L', stock: 8 },
    { size: 'XL', stock: 6 },
  ];

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState(null);
  const [customSizeInput, setCustomSizeInput] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [newProd, setNewProd] = useState({
    name: '',
    category: 'Women',
    subCategory: 'Dresses',
    price: '',
    compareAtPrice: '',
    stock: '32',
    fabricDetails: '100% Natural Organic Silk',
    description: '',
    images: [],
    badge: 'New Season',
    sizeInventory: DEFAULT_SIZE_INVENTORY,
  });

  // Inline inventory edit state
  const [stockEdits, setStockEdits] = useState({});

  // Tracking & Shipment Modal
  const [shipModalOrder, setShipModalOrder] = useState(null);
  const [shipForm, setShipForm] = useState({
    courierPartner: 'BlueDart Express',
    trackingNumber: '',
    estimatedDelivery: '',
  });

  // New Coupon state
  const [couponForm, setCouponForm] = useState({
    code: '',
    discountPercent: '15',
    minOrderAmount: '2000',
    description: '',
  });

  useEffect(() => {
    if (!loading && (!user || user.role !== 'admin')) {
      navigate('/auth');
      return;
    }
    if (user?.role === 'admin') {
      fetchData();
    }
  }, [user, loading, navigate]);

  const fetchData = async () => {
    try {
      const [anaRes, prodRes, ordRes, custRes, coupRes, geoRes] = await Promise.all([
        api.get('/admin/analytics'),
        api.get('/products', { params: { limit: 60 } }),
        api.get('/orders'),
        api.get('/admin/customers'),
        api.get('/admin/coupons'),
        api.get('/geo/visits'),
      ]);
      setAnalytics(anaRes.data);
      setProducts(prodRes.data.products || []);
      setOrders(ordRes.data.orders || []);
      setCustomers(custRes.data.customers || []);
      setCoupons(coupRes.data.coupons || []);
      setGeoVisits(geoRes.data.visits || []);
    } catch {
      showToast('Failed to load Seller Central data', 'error');
    }
  };

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const statusOk =
        orderFilter === 'All'
          ? true
          : orderFilter === 'Returns'
          ? o.returnRequest?.status === 'Requested'
          : o.orderStatus === orderFilter;
      const q = orderSearch.trim().toLowerCase();
      const queryOk =
        !q ||
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerEmail.toLowerCase().includes(q) ||
        o.shippingAddress?.fullName?.toLowerCase().includes(q) ||
        o.shippingAddress?.phone?.toLowerCase().includes(q);
      return statusOk && queryOk;
    });
  }, [orders, orderFilter, orderSearch]);

  const handleAcceptOrder = async (order) => {
    setBusyOrderId(order._id);
    try {
      const { data } = await api.put(`/orders/${order._id}/accept`, {});
      setOrders((prev) => prev.map((o) => (o._id === order._id ? data.order : o)));
      showToast(
        `Order ${order.orderNumber} accepted! Phone & Email alerts sent to ${order.shippingAddress?.phone}`
      );
      fetchData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to accept order', 'error');
    } finally {
      setBusyOrderId('');
    }
  };

  const handleRejectOrder = async (order) => {
    const reason = window.prompt(
      `Enter rejection reason for ${order.orderNumber} (optional):`,
      'Item unavailable / out of stock'
    );
    if (reason === null) return;

    setBusyOrderId(order._id);
    try {
      const { data } = await api.put(`/orders/${order._id}/reject`, { reason });
      setOrders((prev) => prev.map((o) => (o._id === order._id ? data.order : o)));
      showToast(`Order ${order.orderNumber} rejected & customer notified`);
      fetchData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to reject order', 'error');
    } finally {
      setBusyOrderId('');
    }
  };

  const handleStatusChange = async (orderId, orderStatus) => {
    try {
      const { data } = await api.put(`/orders/${orderId}/status`, { orderStatus });
      setOrders((prev) => prev.map((o) => (o._id === orderId ? data.order : o)));
      showToast(`Order updated to ${orderStatus}`);
      fetchData();
    } catch {
      showToast('Failed to update status', 'error');
    }
  };

  const handleShipSubmit = async (e) => {
    e.preventDefault();
    if (!shipModalOrder) return;
    try {
      const { data } = await api.put(`/orders/${shipModalOrder._id}/status`, {
        orderStatus: 'Shipped',
        courierPartner: shipForm.courierPartner,
        trackingNumber: shipForm.trackingNumber,
        estimatedDelivery: shipForm.estimatedDelivery,
      });
      setOrders((prev) => prev.map((o) => (o._id === shipModalOrder._id ? data.order : o)));
      setShipModalOrder(null);
      showToast(`Shipment dispatched (${data.order.trackingNumber}) & customer notified`);
      fetchData();
    } catch {
      showToast('Failed to dispatch shipment', 'error');
    }
  };

  const handleResolveReturn = async (order, decision) => {
    const adminNote = window.prompt(`Add note for ${decision} return:`, '') || '';
    try {
      const { data } = await api.put(`/orders/${order._id}/return/resolve`, {
        decision,
        adminNote,
      });
      setOrders((prev) => prev.map((o) => (o._id === order._id ? data.order : o)));
      showToast(`Return ${decision} for ${order.orderNumber}`);
      fetchData();
    } catch {
      showToast('Failed to resolve return', 'error');
    }
  };

  const handleQuickStockSave = async (prod) => {
    const nextStock = Number(stockEdits[prod._id]?.stock ?? prod.stock);
    const nextPrice = Number(stockEdits[prod._id]?.price ?? prod.price);
    try {
      const { data } = await api.put(`/products/${prod._id}`, {
        stock: nextStock,
        price: nextPrice,
      });
      setProducts((prev) => prev.map((p) => (p._id === prod._id ? data.product : p)));
      setStockEdits((prev) => {
        const next = { ...prev };
        delete next[prod._id];
        return next;
      });
      notifyCatalogUpdated();
      showToast(`Updated inventory for ${prod.name}`);
      fetchData();
    } catch {
      showToast('Failed to update inventory', 'error');
    }
  };

  const resetProductForm = () => {
    setEditingProductId(null);
    setCustomSizeInput('');
    setNewProd({
      name: '',
      category: 'Women',
      subCategory: 'Dresses',
      price: '',
      compareAtPrice: '',
      stock: '32',
      fabricDetails: '100% Natural Organic Silk',
      description: '',
      images: [],
      badge: 'New Season',
      sizeInventory: DEFAULT_SIZE_INVENTORY,
    });
  };

  const openEditProductModal = (prod) => {
    const existingSizeInv =
      Array.isArray(prod.sizeInventory) && prod.sizeInventory.length > 0
        ? prod.sizeInventory.map((s) => ({ size: s.size, stock: s.stock }))
        : (prod.sizes || ['M']).map((s) => ({
            size: s,
            stock: Math.max(1, Math.floor((prod.stock || 10) / (prod.sizes?.length || 1))),
          }));

    setEditingProductId(prod._id);
    setCustomSizeInput('');
    setNewProd({
      name: prod.name,
      category: prod.category,
      subCategory: prod.subCategory,
      price: String(prod.price),
      compareAtPrice: prod.compareAtPrice ? String(prod.compareAtPrice) : '',
      stock: String(prod.stock),
      fabricDetails: prod.fabricDetails || '',
      description: prod.description || '',
      images: prod.images?.length ? prod.images : [],
      badge: prod.badge || '',
      sizeInventory: existingSizeInv,
    });
    setModalOpen(true);
  };

  const readFileAsDataUrl = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

  const handleModalPhotoUpload = async (fileList) => {
    const files = Array.from(fileList || []).filter((f) => f.type.startsWith('image/'));
    if (files.length === 0) {
      showToast('Please select a valid image file (JPG, PNG, WebP)', 'error');
      return;
    }

    setUploadingPhoto(true);
    try {
      const uploaded = [];
      for (const file of files) {
        const dataUrl = await readFileAsDataUrl(file);
        const { data } = await api.post('/products/upload-image', {
          dataUrl,
          fileName: file.name,
        });
        uploaded.push({ url: data.url, alt: newProd.name || file.name });
      }
      setNewProd((prev) => ({ ...prev, images: [...prev.images, ...uploaded] }));
      showToast(`${uploaded.length} photo(s) uploaded`);
    } catch (err) {
      showToast(err.response?.data?.message || 'Photo upload failed', 'error');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleQuickRowPhotoChange = async (prod, file) => {
    if (!file || !file.type.startsWith('image/')) {
      showToast('Please select a valid image file', 'error');
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const { data: up } = await api.post('/products/upload-image', {
        dataUrl,
        fileName: file.name,
      });
      const updatedImages = [{ url: up.url, alt: prod.name }];
      const { data } = await api.put(`/products/${prod._id}`, { images: updatedImages });
      setProducts((prev) => prev.map((p) => (p._id === prod._id ? data.product : p)));
      notifyCatalogUpdated();
      showToast(`Photo updated for ${prod.name}`);
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not change photo', 'error');
    }
  };

  const toggleSizeOption = (sz) => {
    setNewProd((prev) => {
      const exists = prev.sizeInventory.some((item) => item.size === sz);
      const next = exists
        ? prev.sizeInventory.filter((item) => item.size !== sz)
        : [...prev.sizeInventory, { size: sz, stock: 8 }];
      return { ...prev, sizeInventory: next };
    });
  };

  const updateSizeStockQty = (sz, qty) => {
    setNewProd((prev) => ({
      ...prev,
      sizeInventory: prev.sizeInventory.map((item) =>
        item.size === sz ? { ...item, stock: Math.max(0, Number(qty) || 0) } : item
      ),
    }));
  };

  const addCustomSize = () => {
    const clean = customSizeInput.trim();
    if (!clean) return;
    if (newProd.sizeInventory.some((item) => item.size.toLowerCase() === clean.toLowerCase())) {
      showToast(`Size ${clean} is already added`, 'error');
      return;
    }
    setNewProd((prev) => ({
      ...prev,
      sizeInventory: [...prev.sizeInventory, { size: clean, stock: 8 }],
    }));
    setCustomSizeInput('');
  };

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    if (newProd.sizeInventory.length === 0) {
      showToast('Please select or add at least one garment size', 'error');
      return;
    }
    if (!newProd.images || newProd.images.length === 0) {
      showToast('Please upload at least one garment photo', 'error');
      return;
    }
    try {
      const totalStock = newProd.sizeInventory.reduce((sum, s) => sum + (Number(s.stock) || 0), 0);
      const payload = {
        name: newProd.name,
        category: newProd.category,
        subCategory: newProd.subCategory,
        price: Number(newProd.price),
        compareAtPrice: newProd.compareAtPrice ? Number(newProd.compareAtPrice) : null,
        stock: totalStock,
        fabricDetails: newProd.fabricDetails,
        description: newProd.description,
        badge: newProd.badge,
        sizes: newProd.sizeInventory.map((s) => s.size),
        sizeInventory: newProd.sizeInventory,
        images: newProd.images.map((img) => ({
          url: img.url,
          alt: img.alt || newProd.name,
        })),
        ...(editingProductId
          ? {}
          : { colors: [{ name: 'Signature', hex: '#EDE8E0' }], isNewArrival: true }),
      };

      if (editingProductId) {
        const { data } = await api.put(`/products/${editingProductId}`, payload);
        setProducts((prev) => prev.map((p) => (p._id === editingProductId ? data.product : p)));
        notifyCatalogUpdated();
        showToast('Garment changes saved and published');
      } else {
        const { data } = await api.post('/products', payload);
        setProducts((prev) => [data.product, ...prev]);
        notifyCatalogUpdated();
        showToast('New garment published with selected sizes');
      }
      setModalOpen(false);
      resetProductForm();
      fetchData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not save garment', 'error');
    }
  };

  const handleDeleteProduct = async (id) => {
    try {
      await api.delete(`/products/${id}`);
      setProducts((prev) => prev.filter((p) => p._id !== id));
      notifyCatalogUpdated();
      showToast('Garment removed from catalog');
      fetchData();
    } catch {
      showToast('Failed to delete garment', 'error');
    }
  };

  const handleCreateCoupon = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/admin/coupons', couponForm);
      setCoupons((prev) => [data.coupon, ...prev]);
      setCouponForm({ code: '', discountPercent: '15', minOrderAmount: '2000', description: '' });
      showToast(`Promo code ${data.coupon.code} created`);
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not create coupon', 'error');
    }
  };

  const handleToggleCoupon = async (id) => {
    try {
      const { data } = await api.put(`/admin/coupons/${id}/toggle`);
      setCoupons((prev) => prev.map((c) => (c._id === id ? data.coupon : c)));
    } catch {
      showToast('Failed to toggle coupon', 'error');
    }
  };

  const handleDeleteCoupon = async (id) => {
    try {
      await api.delete(`/admin/coupons/${id}`);
      setCoupons((prev) => prev.filter((c) => c._id !== id));
      showToast('Coupon deleted');
    } catch {
      showToast('Failed to delete coupon', 'error');
    }
  };

  const handleExportOrdersCsv = () => {
    const header = ['OrderNumber', 'Customer', 'Email', 'Phone', 'City', 'Total', 'Status', 'Date'];
    const rows = orders.map((o) => [
      o.orderNumber,
      `"${o.shippingAddress?.fullName || ''}"`,
      o.customerEmail,
      o.shippingAddress?.phone || '',
      `"${o.shippingAddress?.city || ''}"`,
      o.totalPrice,
      o.orderStatus,
      new Date(o.createdAt).toISOString(),
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `zavio-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading || user?.role !== 'admin') return null;

  const kpis = analytics?.kpis || {
    totalRevenue: 0,
    totalOrders: orders.length,
    averageOrderValue: 0,
    pendingApprovals: 0,
    returnRequestsCount: 0,
    lowStockCount: 0,
    totalProducts: products.length,
    customerCount: customers.length,
    geoVisitCount: geoVisits.length,
  };
  const maxDailyRev = Math.max(1, ...(analytics?.dailySeries || []).map((d) => d.revenue));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#141414]/10 pb-6">
        <div>
          <p className="text-xs uppercase tracking-[0.24em] text-[#B8925A] font-semibold">
            Zavio Seller Central · Admin Suite
          </p>
          <h1 className="font-editorial text-4xl mt-1">Store, Orders &amp; Analytics</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleExportOrdersCsv}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-[#141414]/20 hover:border-[#141414] text-xs uppercase tracking-[0.14em] font-semibold transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Orders CSV</span>
          </button>
          <button
            onClick={fetchData}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-[#141414]/20 hover:border-[#141414] text-xs uppercase tracking-[0.14em] font-semibold transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
          <button
            onClick={() => {
              resetProductForm();
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#141414] hover:bg-[#B8925A] text-white hover:text-[#141414] text-xs uppercase tracking-[0.16em] font-semibold transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Garment</span>
          </button>
        </div>
      </div>

      {/* Amazon Seller Central KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <div className="bg-white border border-[#141414]/10 p-4 space-y-1">
          <p className="text-[11px] uppercase tracking-wider text-[#141414]/60 flex items-center gap-1">
            <IndianRupee className="w-3.5 h-3.5 text-[#B8925A]" /> Gross Sales
          </p>
          <p className="font-editorial text-2xl sm:text-3xl font-semibold">
            {formatPrice(kpis.totalRevenue)}
          </p>
        </div>
        <div className="bg-white border border-[#141414]/10 p-4 space-y-1">
          <p className="text-[11px] uppercase tracking-wider text-[#141414]/60 flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5 text-[#B8925A]" /> Avg Order
          </p>
          <p className="font-editorial text-2xl sm:text-3xl font-semibold">
            {formatPrice(kpis.averageOrderValue)}
          </p>
        </div>
        <div className="bg-white border border-[#141414]/10 p-4 space-y-1">
          <p className="text-[11px] uppercase tracking-wider text-[#141414]/60 flex items-center gap-1">
            <PackageCheck className="w-3.5 h-3.5 text-[#B8925A]" /> Pending Accept
          </p>
          <p className="font-editorial text-2xl sm:text-3xl font-semibold text-amber-700">
            {kpis.pendingApprovals}
          </p>
        </div>
        <div className="bg-white border border-[#141414]/10 p-4 space-y-1">
          <p className="text-[11px] uppercase tracking-wider text-[#141414]/60 flex items-center gap-1">
            <RotateCcw className="w-3.5 h-3.5 text-[#B8925A]" /> Return Req
          </p>
          <p className="font-editorial text-2xl sm:text-3xl font-semibold">
            {kpis.returnRequestsCount}
          </p>
        </div>
        <div className="bg-white border border-[#141414]/10 p-4 space-y-1">
          <p className="text-[11px] uppercase tracking-wider text-[#141414]/60 flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" /> Low Stock
          </p>
          <p className="font-editorial text-2xl sm:text-3xl font-semibold">
            {kpis.lowStockCount}
          </p>
        </div>
        <div className="bg-white border border-[#141414]/10 p-4 space-y-1">
          <p className="text-[11px] uppercase tracking-wider text-[#141414]/60 flex items-center gap-1">
            <Users className="w-3.5 h-3.5 text-[#B8925A]" /> Customers
          </p>
          <p className="font-editorial text-2xl sm:text-3xl font-semibold">
            {kpis.customerCount}
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex gap-5 border-b border-[#141414]/10 overflow-x-auto no-scrollbar">
        {[
          { id: 'overview', label: 'Analytics Overview' },
          { id: 'orders', label: `Orders (${orders.length})` },
          { id: 'inventory', label: `Inventory (${products.length})` },
          { id: 'siteMedia', label: 'Website Images & Brand' },
          { id: 'coupons', label: `Coupons (${coupons.length})` },
          { id: 'customers', label: `Customers (${customers.length})` },
          { id: 'geofence', label: `Live Geofence (${geoVisits.length})` },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`pb-3 text-xs uppercase tracking-[0.18em] font-semibold border-b-2 whitespace-nowrap transition-colors ${
              tab === t.id
                ? 'border-[#141414] text-[#141414]'
                : 'border-transparent text-[#141414]/50 hover:text-[#141414]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* 1. ANALYTICS OVERVIEW TAB */}
      {tab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* 7-Day Revenue Bar Chart */}
          <div className="lg:col-span-7 bg-white border border-[#141414]/10 p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-[#B8925A] font-semibold">
                  7-Day Performance
                </p>
                <h2 className="font-editorial text-2xl mt-0.5">Daily Sales &amp; Orders</h2>
              </div>
              <span className="text-xs text-[#141414]/60">Last 7 Days</span>
            </div>

            <div className="grid grid-cols-7 gap-2 sm:gap-4 items-end h-52 pt-6 border-b border-[#141414]/10 pb-2">
              {(analytics?.dailySeries || []).map((day) => {
                const heightPct = Math.max(8, Math.round((day.revenue / maxDailyRev) * 100));
                return (
                  <div key={day.date} className="flex flex-col items-center gap-2 h-full justify-end">
                    <span className="text-[10px] font-semibold text-[#141414]/75">
                      {day.revenue > 0 ? `₹${Math.round(day.revenue / 1000)}k` : '₹0'}
                    </span>
                    <div
                      className="w-full max-w-[36px] bg-[#141414] hover:bg-[#B8925A] transition-colors"
                      style={{ height: `${heightPct}%` }}
                      title={`${day.label}: ${formatPrice(day.revenue)} (${day.orders} orders)`}
                    />
                    <span className="text-[10px] text-[#141414]/60 text-center">{day.label}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Top Selling Products + Low Stock Alerts */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white border border-[#141414]/10 p-6 space-y-4">
              <h2 className="font-editorial text-2xl">Top Selling Garments</h2>
              {analytics?.topProducts?.length > 0 ? (
                <div className="space-y-3">
                  {analytics.topProducts.map((tp, idx) => (
                    <div key={idx} className="flex items-center justify-between gap-3 text-sm">
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={resolveMediaUrl(tp.image)}
                          alt={tp.name}
                          className="w-10 h-12 object-cover"
                        />
                        <div className="min-w-0">
                          <p className="font-medium truncate">{tp.name}</p>
                          <p className="text-xs text-[#141414]/60">{tp.unitsSold} units sold</p>
                        </div>
                      </div>
                      <span className="font-semibold shrink-0">{formatPrice(tp.revenue)}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#141414]/60">
                  Sales ranking will populate as customer orders are placed.
                </p>
              )}
            </div>

            <div className="bg-white border border-[#141414]/10 p-6 space-y-3">
              <h2 className="font-editorial text-2xl flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-600" />
                <span>Low Stock Alerts (≤ 12)</span>
              </h2>
              {analytics?.lowStockProducts?.length > 0 ? (
                <div className="space-y-2">
                  {analytics.lowStockProducts.map((lp) => (
                    <div
                      key={lp._id}
                      className="flex items-center justify-between text-xs bg-amber-50 border border-amber-200 px-3 py-2"
                    >
                      <span className="font-medium truncate pr-2">{lp.name}</span>
                      <span className="font-bold text-amber-800 shrink-0">{lp.stock} left</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-emerald-700">All garments are well stocked.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 2. ORDERS & APPROVALS + TRACKING + RETURNS TAB */}
      {tab === 'orders' && (
        <div className="space-y-5">
          {/* Amazon-style Status Filter & Search */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white border border-[#141414]/10 p-4">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              {['All', 'Placed', 'Accepted', 'Shipped', 'Delivered', 'Returns', 'Cancelled'].map(
                (st) => (
                  <button
                    key={st}
                    onClick={() => setOrderFilter(st)}
                    className={`px-3 py-1.5 text-xs uppercase tracking-wider whitespace-nowrap border transition-colors ${
                      orderFilter === st
                        ? 'bg-[#141414] text-white border-[#141414]'
                        : 'border-[#141414]/20 text-[#141414]/75'
                    }`}
                  >
                    {st}
                  </button>
                )
              )}
            </div>

            <div className="relative md:w-72">
              <Search className="w-4 h-4 text-[#141414]/45 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder="Search order #, name, phone..."
                className="w-full border border-[#141414]/20 pl-9 pr-3 py-1.5 text-xs focus:outline-none focus:border-[#141414]"
              />
            </div>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="bg-white border border-[#141414]/10 p-10 text-center text-sm text-[#141414]/60">
              No orders match this filter.
            </div>
          ) : (
            filteredOrders.map((order) => {
              const canDecide = order.orderStatus === 'Placed';
              const hasReturnReq = order.returnRequest?.status === 'Requested';

              return (
                <div
                  key={order._id}
                  className="bg-white border border-[#141414]/15 p-5 sm:p-6 space-y-5 shadow-2xs"
                >
                  {/* Top Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#141414]/10">
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-editorial text-2xl font-semibold">
                          {order.orderNumber}
                        </span>
                        <span
                          className={`px-3 py-1 text-xs uppercase tracking-wider font-semibold ${
                            order.orderStatus === 'Accepted' || order.orderStatus === 'Delivered'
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
                        {hasReturnReq && (
                          <span className="px-2.5 py-1 bg-amber-100 text-amber-800 text-xs font-semibold uppercase tracking-wider">
                            Return Requested
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#141414]/55 mt-0.5">
                        Placed on{' '}
                        {new Date(order.createdAt).toLocaleString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>

                    {/* Accept / Reject / Ship / Return Controls */}
                    <div className="flex flex-wrap items-center gap-2">
                      {canDecide && (
                        <>
                          <button
                            onClick={() => handleAcceptOrder(order)}
                            disabled={busyOrderId === order._id}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs uppercase tracking-wider font-semibold disabled:opacity-50"
                          >
                            <Check className="w-4 h-4" />
                            <span>Accept Order</span>
                          </button>
                          <button
                            onClick={() => handleRejectOrder(order)}
                            disabled={busyOrderId === order._id}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-red-600 hover:bg-red-700 text-white text-xs uppercase tracking-wider font-semibold disabled:opacity-50"
                          >
                            <XCircle className="w-4 h-4" />
                            <span>Reject Order</span>
                          </button>
                        </>
                      )}

                      {['Accepted', 'Processing'].includes(order.orderStatus) && (
                        <>
                          {order.orderStatus === 'Accepted' && (
                            <button
                              onClick={() => handleStatusChange(order._id, 'Processing')}
                              className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#141414] text-[#141414] hover:bg-[#141414] hover:text-white text-xs uppercase tracking-wider font-semibold transition-colors"
                            >
                              <span>Start Processing</span>
                            </button>
                          )}
                          <button
                            onClick={() => {
                              setShipModalOrder(order);
                              setShipForm({
                                courierPartner: order.courierPartner || 'BlueDart Express',
                                trackingNumber:
                                  order.trackingNumber ||
                                  `ZAVTRK${Math.floor(10000000 + Math.random() * 89999999)}`,
                                estimatedDelivery: order.estimatedDelivery || '',
                              });
                            }}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#141414] hover:bg-[#B8925A] text-white hover:text-[#141414] text-xs uppercase tracking-wider font-semibold transition-colors"
                          >
                            <Truck className="w-3.5 h-3.5" />
                            <span>Dispatch &amp; Tracking</span>
                          </button>
                        </>
                      )}

                      {order.orderStatus === 'Shipped' && (
                        <button
                          onClick={() => handleStatusChange(order._id, 'Delivered')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs uppercase tracking-wider font-semibold transition-colors"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Mark Delivered</span>
                        </button>
                      )}

                      {hasReturnReq && (
                        <>
                          <button
                            onClick={() => handleResolveReturn(order, 'Approved')}
                            className="px-3 py-2 bg-emerald-700 text-white text-xs uppercase tracking-wider font-semibold"
                          >
                            Approve Return
                          </button>
                          <button
                            onClick={() => handleResolveReturn(order, 'Declined')}
                            className="px-3 py-2 bg-red-600 text-white text-xs uppercase tracking-wider font-semibold"
                          >
                            Decline Return
                          </button>
                        </>
                      )}

                      <select
                        value={order.orderStatus}
                        onChange={(e) => handleStatusChange(order._id, e.target.value)}
                        className="border border-[#141414]/20 px-2.5 py-2 text-xs bg-[#FAF8F5]"
                      >
                        {ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Customer, Shipping & Geofence Telemetry */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs sm:text-sm">
                    <div className="space-y-1.5 bg-[#FAF8F5] p-4 border border-[#141414]/10">
                      <p className="text-[11px] uppercase tracking-[0.18em] text-[#B8925A] font-semibold">
                        Customer Contact
                      </p>
                      <p className="font-semibold text-[#141414]">
                        {order.shippingAddress?.fullName}
                      </p>
                      <p className="flex items-center gap-1.5 text-[#141414]/80">
                        <Smartphone className="w-3.5 h-3.5 text-[#B8925A]" />
                        <span>{order.shippingAddress?.phone}</span>
                      </p>
                      <p className="flex items-center gap-1.5 text-[#141414]/80 break-all">
                        <Mail className="w-3.5 h-3.5 text-[#B8925A]" />
                        <span>{order.customerEmail}</span>
                      </p>
                    </div>

                    <div className="space-y-1.5 bg-[#FAF8F5] p-4 border border-[#141414]/10">
                      <p className="text-[11px] uppercase tracking-[0.18em] text-[#B8925A] font-semibold">
                        Shipping &amp; Tracking
                      </p>
                      <p className="text-[#141414]/85 leading-relaxed">
                        {order.shippingAddress?.street}, {order.shippingAddress?.city},{' '}
                        {order.shippingAddress?.state} - {order.shippingAddress?.postalCode}
                      </p>
                      <p className="text-xs text-[#141414]/65">
                        {order.paymentMethod} · <strong>{order.paymentStatus}</strong>
                      </p>
                      {order.trackingNumber && (
                        <p className="text-xs text-emerald-700 font-medium">
                          {order.courierPartner}: {order.trackingNumber}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5 bg-[#FAF8F5] p-4 border border-[#141414]/10">
                      <p className="text-[11px] uppercase tracking-[0.18em] text-[#B8925A] font-semibold">
                        Geofence Location at Order
                      </p>
                      {order.clientLocation?.latitude ? (
                        <>
                          <p className="font-medium text-[#141414]">
                            {order.clientLocation.city || 'Detected'} ({order.clientLocation.deviceType})
                          </p>
                          <p className="text-xs text-[#141414]/65">
                            {order.clientLocation.distanceKm ?? '—'} km from{' '}
                            {order.clientLocation.nearestHub}
                          </p>
                          <a
                            href={`https://www.google.com/maps?q=${order.clientLocation.latitude},${order.clientLocation.longitude}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs text-[#8F6C38] hover:underline"
                          >
                            <span>
                              Map ({order.clientLocation.latitude.toFixed(4)},{' '}
                              {order.clientLocation.longitude.toFixed(4)})
                            </span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </>
                      ) : (
                        <p className="text-xs text-[#141414]/55">GPS not shared at checkout.</p>
                      )}
                    </div>
                  </div>

                  {/* Items & Totals */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                    <div className="lg:col-span-8 divide-y divide-[#141414]/10 border border-[#141414]/10">
                      {order.items.map((item, idx) => (
                        <div key={idx} className="p-3 flex items-center justify-between gap-3 text-sm">
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={resolveMediaUrl(item.image)}
                              alt={item.name}
                              className="w-11 h-14 object-cover bg-[#EDE8E0]"
                            />
                            <div className="min-w-0">
                              <p className="font-medium truncate">{item.name}</p>
                              <p className="text-xs text-[#141414]/60">
                                {item.size} · {item.color} · Qty {item.qty}
                              </p>
                            </div>
                          </div>
                          <span className="font-semibold shrink-0">
                            {formatPrice(item.price * item.qty)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="lg:col-span-4 bg-[#EDE8E0]/45 p-4 border border-[#141414]/10 space-y-1 text-xs sm:text-sm">
                      <div className="flex justify-between">
                        <span>Subtotal</span>
                        <span>{formatPrice(order.itemsPrice)}</span>
                      </div>
                      {order.discountAmount > 0 && (
                        <div className="flex justify-between text-emerald-700">
                          <span>Promo ({order.promoCode})</span>
                          <span>-{formatPrice(order.discountAmount)}</span>
                        </div>
                      )}
                      <div className="flex justify-between">
                        <span>Shipping + GST</span>
                        <span>{formatPrice(order.shippingPrice + order.taxPrice)}</span>
                      </div>
                      <div className="flex justify-between font-semibold text-base pt-2 border-t border-[#141414]/15">
                        <span>Total</span>
                        <span>{formatPrice(order.totalPrice)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* 3. INVENTORY & CATALOG INLINE MANAGEMENT TAB */}
      {tab === 'inventory' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs uppercase tracking-[0.18em] text-[#141414]/65 font-semibold">
              All Catalog Garments ({products.length})
            </p>
            <div className="inline-flex border border-[#141414]/20 bg-white">
              <button
                type="button"
                onClick={() => setInventoryView('cards')}
                className={`px-3 py-1.5 text-xs uppercase tracking-wider font-semibold ${
                  inventoryView === 'cards' ? 'bg-[#141414] text-white' : 'text-[#141414]/70'
                }`}
              >
                Cards
              </button>
              <button
                type="button"
                onClick={() => setInventoryView('table')}
                className={`px-3 py-1.5 text-xs uppercase tracking-wider font-semibold ${
                  inventoryView === 'table' ? 'bg-[#141414] text-white' : 'text-[#141414]/70'
                }`}
              >
                Table
              </button>
            </div>
          </div>

          {inventoryView === 'cards' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {products.map((prod) => {
                const edit = stockEdits[prod._id] || {};
                const dirty = edit.price !== undefined || edit.stock !== undefined;
                return (
                  <div
                    key={prod._id}
                    className="bg-white border border-[#141414]/12 shadow-2xs flex flex-col overflow-hidden"
                  >
                    <div className="relative aspect-[5/4] sm:aspect-[4/5] bg-[#EDE8E0] overflow-hidden">
                      <img
                        src={resolveMediaUrl(prod.images?.[0]?.url)}
                        alt={prod.name}
                        className="w-full h-full object-cover object-top"
                      />
                      <span className="absolute top-2.5 left-2.5 bg-[#141414]/85 text-white text-[10px] uppercase tracking-wider px-2 py-0.5">
                        {prod.category}
                      </span>
                      <label className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#FAF8F5]/95 hover:bg-[#B8925A] text-[#141414] text-[10px] uppercase tracking-wider font-semibold cursor-pointer shadow-sm transition-colors">
                        <Upload className="w-3 h-3" />
                        <span>Change Photo</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            if (e.target.files?.[0]) {
                              handleQuickRowPhotoChange(prod, e.target.files[0]);
                              e.target.value = '';
                            }
                          }}
                        />
                      </label>
                    </div>

                    <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                      <div>
                        <p className="font-editorial text-lg leading-snug">
                          {prod.name}
                        </p>
                        <p className="text-[11px] text-[#141414]/55">{prod.subCategory}</p>
                        <div className="flex flex-wrap gap-1 mt-2">
                          {(prod.sizeInventory?.length > 0
                            ? prod.sizeInventory
                            : (prod.sizes || []).map((s) => ({ size: s, stock: null }))
                          ).map((sz) => (
                            <span
                              key={sz.size}
                              className="px-1.5 py-0.5 bg-[#EDE8E0] text-[10px] font-medium"
                            >
                              {sz.size}
                              {sz.stock !== null ? `:${sz.stock}` : ''}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-[#141414]/10">
                        <div>
                          <label className="text-[10px] uppercase text-[#141414]/55 block mb-0.5">
                            Price (₹)
                          </label>
                          <input
                            type="number"
                            value={edit.price ?? prod.price}
                            onChange={(e) =>
                              setStockEdits((prev) => ({
                                ...prev,
                                [prod._id]: { ...prev[prod._id], price: e.target.value },
                              }))
                            }
                            className="w-full border border-[#141414]/20 px-2 py-1 text-xs bg-[#FAF8F5]"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] uppercase text-[#141414]/55 block mb-0.5">
                            Stock
                          </label>
                          <input
                            type="number"
                            value={edit.stock ?? prod.stock}
                            onChange={(e) =>
                              setStockEdits((prev) => ({
                                ...prev,
                                [prod._id]: { ...prev[prod._id], stock: e.target.value },
                              }))
                            }
                            className="w-full border border-[#141414]/20 px-2 py-1 text-xs bg-[#FAF8F5]"
                          />
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        {dirty && (
                          <button
                            onClick={() => handleQuickStockSave(prod)}
                            className="flex-1 py-1.5 bg-emerald-700 text-white text-[11px] uppercase tracking-wider font-semibold"
                          >
                            Save
                          </button>
                        )}
                        <button
                          onClick={() => openEditProductModal(prod)}
                          className="flex-1 py-1.5 border border-[#141414]/25 hover:border-[#141414] text-[11px] uppercase tracking-wider font-medium"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDeleteProduct(prod._id)}
                          className="p-1.5 border border-[#141414]/15 text-[#141414]/55 hover:text-red-600"
                          aria-label="Delete garment"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="bg-white border border-[#141414]/10 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#141414]/10 bg-[#EDE8E0]/40 text-xs uppercase tracking-wider">
                  <tr>
                    <th className="py-3.5 px-4">Garment</th>
                    <th className="py-3.5 px-4">Category</th>
                    <th className="py-3.5 px-4">Available Sizes</th>
                    <th className="py-3.5 px-4">Price (₹)</th>
                    <th className="py-3.5 px-4">Stock Qty</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#141414]/10">
                  {products.map((prod) => {
                    const edit = stockEdits[prod._id] || {};
                    const dirty = edit.price !== undefined || edit.stock !== undefined;
                    return (
                      <tr key={prod._id} className="hover:bg-[#FAF8F5]">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={resolveMediaUrl(prod.images?.[0]?.url)}
                              alt={prod.name}
                              className="w-10 h-12 object-cover bg-[#EDE8E0] shrink-0"
                            />
                            <div>
                              <p className="font-medium line-clamp-1">{prod.name}</p>
                              <p className="text-[11px] text-[#141414]/55">{prod.subCategory}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-xs uppercase tracking-wider text-[#141414]/70">
                          {prod.category}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex flex-wrap gap-1 max-w-[200px]">
                            {(prod.sizeInventory?.length > 0
                              ? prod.sizeInventory
                              : (prod.sizes || []).map((s) => ({ size: s, stock: null }))
                            ).map((sz) => (
                              <span
                                key={sz.size}
                                className="px-1.5 py-0.5 bg-[#EDE8E0] text-[10px] font-medium"
                              >
                                {sz.size}
                                {sz.stock !== null ? `:${sz.stock}` : ''}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <input
                            type="number"
                            value={edit.price ?? prod.price}
                            onChange={(e) =>
                              setStockEdits((prev) => ({
                                ...prev,
                                [prod._id]: { ...prev[prod._id], price: e.target.value },
                              }))
                            }
                            className="w-24 border border-[#141414]/20 px-2 py-1 text-xs bg-white"
                          />
                        </td>
                        <td className="py-3 px-4">
                          <input
                            type="number"
                            value={edit.stock ?? prod.stock}
                            onChange={(e) =>
                              setStockEdits((prev) => ({
                                ...prev,
                                [prod._id]: { ...prev[prod._id], stock: e.target.value },
                              }))
                            }
                            className={`w-20 border px-2 py-1 text-xs bg-white ${
                              prod.stock <= 12
                                ? 'border-amber-500 text-amber-800 font-semibold'
                                : 'border-[#141414]/20'
                            }`}
                          />
                        </td>
                        <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                          {dirty && (
                            <button
                              onClick={() => handleQuickStockSave(prod)}
                              className="px-3 py-1 bg-emerald-700 text-white text-xs uppercase tracking-wider font-semibold"
                            >
                              Save
                            </button>
                          )}
                          <label className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#B8925A] text-[#8F6C38] hover:bg-[#B8925A] hover:text-[#141414] text-[11px] uppercase tracking-wider font-medium cursor-pointer transition-colors">
                            <Upload className="w-3 h-3" />
                            <span>Photo</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                if (e.target.files?.[0]) {
                                  handleQuickRowPhotoChange(prod, e.target.files[0]);
                                  e.target.value = '';
                                }
                              }}
                            />
                          </label>
                          <button
                            onClick={() => openEditProductModal(prod)}
                            className="px-2.5 py-1 border border-[#141414]/25 hover:border-[#141414] text-[11px] uppercase tracking-wider font-medium"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDeleteProduct(prod._id)}
                            className="p-1.5 text-[#141414]/50 hover:text-red-600 transition-colors"
                            aria-label="Delete garment"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* 4. COUPONS & PROMOTIONS TAB */}
      {tab === 'coupons' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleCreateCoupon}
            className="lg:col-span-4 bg-white border border-[#141414]/10 p-6 space-y-4 h-fit"
          >
            <h2 className="font-editorial text-2xl flex items-center gap-2">
              <Tag className="w-5 h-5 text-[#B8925A]" />
              <span>Create Promo Code</span>
            </h2>
            <input
              type="text"
              required
              placeholder="Code (e.g. FESTIVE20)"
              value={couponForm.code}
              onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })}
              className="w-full border border-[#141414]/20 px-3 py-2 text-sm uppercase"
            />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] uppercase tracking-wider mb-1">Discount %</label>
                <input
                  type="number"
                  required
                  min={1}
                  max={80}
                  value={couponForm.discountPercent}
                  onChange={(e) => setCouponForm({ ...couponForm, discountPercent: e.target.value })}
                  className="w-full border border-[#141414]/20 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-wider mb-1">Min Order ₹</label>
                <input
                  type="number"
                  value={couponForm.minOrderAmount}
                  onChange={(e) => setCouponForm({ ...couponForm, minOrderAmount: e.target.value })}
                  className="w-full border border-[#141414]/20 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <input
              type="text"
              placeholder="Description"
              value={couponForm.description}
              onChange={(e) => setCouponForm({ ...couponForm, description: e.target.value })}
              className="w-full border border-[#141414]/20 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="w-full py-3 bg-[#141414] text-white text-xs uppercase tracking-[0.18em] font-semibold"
            >
              Launch Coupon
            </button>
          </form>

          <div className="lg:col-span-8 bg-white border border-[#141414]/10 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#141414]/10 bg-[#EDE8E0]/40 text-xs uppercase tracking-wider">
                <tr>
                  <th className="py-3.5 px-4">Code</th>
                  <th className="py-3.5 px-4">Discount</th>
                  <th className="py-3.5 px-4">Min Spend</th>
                  <th className="py-3.5 px-4">Used</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#141414]/10">
                {coupons.map((c) => (
                  <tr key={c._id}>
                    <td className="py-3 px-4 font-mono font-semibold">{c.code}</td>
                    <td className="py-3 px-4">{c.discountPercent}% OFF</td>
                    <td className="py-3 px-4">{formatPrice(c.minOrderAmount)}</td>
                    <td className="py-3 px-4">{c.usageCount}x</td>
                    <td className="py-3 px-4">
                      <button
                        onClick={() => handleToggleCoupon(c._id)}
                        className={`px-2.5 py-1 text-xs font-semibold ${
                          c.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-200 text-gray-600'
                        }`}
                      >
                        {c.isActive ? 'Active' : 'Paused'}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => handleDeleteCoupon(c._id)}
                        className="p-1.5 text-[#141414]/50 hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. CUSTOMERS CRM TAB */}
      {tab === 'customers' && (
        <div className="bg-white border border-[#141414]/10 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#141414]/10 bg-[#EDE8E0]/40 text-xs uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-4">Customer</th>
                <th className="py-3.5 px-4">Contact</th>
                <th className="py-3.5 px-4">Orders</th>
                <th className="py-3.5 px-4">Lifetime Spend</th>
                <th className="py-3.5 px-4">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#141414]/10">
              {customers.map((cust) => (
                <tr key={cust._id} className="hover:bg-[#FAF8F5]">
                  <td className="py-3.5 px-4 font-semibold">{cust.name}</td>
                  <td className="py-3.5 px-4 text-xs">
                    <p>{cust.email}</p>
                    <p className="text-[#141414]/60">{cust.phone || '—'}</p>
                  </td>
                  <td className="py-3.5 px-4">{cust.orderCount}</td>
                  <td className="py-3.5 px-4 font-semibold">{formatPrice(cust.totalSpent)}</td>
                  <td className="py-3.5 px-4 text-xs text-[#141414]/60">
                    {new Date(cust.createdAt).toLocaleDateString('en-IN')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 6. LIVE GEOFENCE OPENS TAB */}
      {tab === 'geofence' && (
        <div className="bg-white border border-[#141414]/10 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#141414]/10 bg-[#EDE8E0]/40 text-xs uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-4">Device &amp; Time</th>
                <th className="py-3.5 px-4">Opened Location</th>
                <th className="py-3.5 px-4">Coordinates</th>
                <th className="py-3.5 px-4">Geofence Hub</th>
                <th className="py-3.5 px-4 text-right">Map</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#141414]/10">
              {geoVisits.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-[#141414]/60">
                    No live location visits logged yet.
                  </td>
                </tr>
              ) : (
                geoVisits.map((v) => (
                  <tr key={v._id} className="hover:bg-[#FAF8F5]">
                    <td className="py-3.5 px-4">
                      <span className="inline-block px-2 py-0.5 bg-[#EDE8E0] text-xs font-semibold">
                        {v.deviceType}
                      </span>
                      <p className="text-xs text-[#141414]/60 mt-1">
                        {new Date(v.createdAt).toLocaleString('en-IN')}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium">
                        {v.city}
                        {v.state ? `, ${v.state}` : ''}
                      </p>
                      <p className="text-xs text-[#141414]/60 max-w-xs line-clamp-2">
                        {v.formattedAddress}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs">
                      {v.latitude.toFixed(4)}, {v.longitude.toFixed(4)}
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      <p className="font-medium">{v.nearestHub}</p>
                      <p
                        className={
                          v.insideGeofence ? 'text-emerald-700 font-semibold' : 'text-[#8F6C38]'
                        }
                      >
                        {v.distanceKm} km · {v.insideGeofence ? 'Inside Geofence' : 'Outside Zone'}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <a
                        href={`https://www.google.com/maps?q=${v.latitude},${v.longitude}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-[#8F6C38] hover:underline font-medium"
                      >
                        <span>View</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* 7. WEBSITE IMAGES & BRAND SETTINGS TAB (Control ALL images across website) */}
      {tab === 'siteMedia' && siteForm && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setSavingSite(true);
            try {
              const { data } = await api.put('/site-settings', siteForm);
              broadcastSettingsUpdate(data.settings);
              showToast('Website images & brand details updated live!');
            } catch {
              showToast('Failed to update website settings', 'error');
            } finally {
              setSavingSite(false);
            }
          }}
          className="space-y-8"
        >
          {/* Hero & Lookbook Images */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Hero Banner */}
            <div className="bg-white border border-[#141414]/15 p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-[#141414]/10 pb-3">
                <h2 className="font-editorial text-2xl">Hero Banner Image &amp; Copy</h2>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#141414] hover:bg-[#B8925A] text-white hover:text-[#141414] text-xs uppercase tracking-wider font-semibold cursor-pointer transition-colors">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Hero Photo</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      try {
                        const dataUrl = await readFileAsDataUrl(file);
                        const { data } = await api.post('/products/upload-image', {
                          dataUrl,
                          fileName: `hero-${file.name}`,
                        });
                        setSiteForm((prev) => ({ ...prev, heroImage: data.url }));
                        showToast('Hero banner photo uploaded — click Save All Changes');
                      } catch {
                        showToast('Failed to upload hero photo', 'error');
                      }
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>

              <div className="aspect-[16/9] bg-[#EDE8E0] overflow-hidden border border-[#141414]/10">
                <img
                  src={resolveMediaUrl(siteForm.heroImage, '/images/lookbook-silk.jpg')}
                  alt="Hero Preview"
                  className="w-full h-full object-cover object-top"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="uppercase tracking-wider text-[#141414]/65 block mb-1">
                    Hero Title Line 1
                  </label>
                  <input
                    type="text"
                    value={siteForm.heroTitleLine1 || ''}
                    onChange={(e) => setSiteForm({ ...siteForm, heroTitleLine1: e.target.value })}
                    className="w-full border border-[#141414]/20 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="uppercase tracking-wider text-[#141414]/65 block mb-1">
                    Highlight Text
                  </label>
                  <input
                    type="text"
                    value={siteForm.heroTitleHighlight || ''}
                    onChange={(e) =>
                      setSiteForm({ ...siteForm, heroTitleHighlight: e.target.value })
                    }
                    className="w-full border border-[#141414]/20 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs uppercase tracking-wider text-[#141414]/65 block mb-1">
                  Hero Description
                </label>
                <textarea
                  rows={2}
                  value={siteForm.heroDescription || ''}
                  onChange={(e) => setSiteForm({ ...siteForm, heroDescription: e.target.value })}
                  className="w-full border border-[#141414]/20 px-3 py-2 text-sm"
                />
              </div>
            </div>

            {/* Lookbook Image */}
            <div className="bg-white border border-[#141414]/15 p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-[#141414]/10 pb-3">
                <h2 className="font-editorial text-2xl">Atelier Lookbook Image &amp; Copy</h2>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#141414] hover:bg-[#B8925A] text-white hover:text-[#141414] text-xs uppercase tracking-wider font-semibold cursor-pointer transition-colors">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Lookbook Photo</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      try {
                        const dataUrl = await readFileAsDataUrl(file);
                        const { data } = await api.post('/products/upload-image', {
                          dataUrl,
                          fileName: `lookbook-${file.name}`,
                        });
                        setSiteForm((prev) => ({ ...prev, lookbookImage: data.url }));
                        showToast('Lookbook photo uploaded — click Save All Changes');
                      } catch {
                        showToast('Failed to upload lookbook photo', 'error');
                      }
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>

              <div className="aspect-[16/9] bg-[#EDE8E0] overflow-hidden border border-[#141414]/10">
                <img
                  src={resolveMediaUrl(siteForm.lookbookImage)}
                  alt="Lookbook Preview"
                  className="w-full h-full object-cover object-top"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="uppercase tracking-wider text-[#141414]/65 block mb-1">
                    Lookbook Title 1
                  </label>
                  <input
                    type="text"
                    value={siteForm.lookbookTitle1 || ''}
                    onChange={(e) => setSiteForm({ ...siteForm, lookbookTitle1: e.target.value })}
                    className="w-full border border-[#141414]/20 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="uppercase tracking-wider text-[#141414]/65 block mb-1">
                    Highlight Title
                  </label>
                  <input
                    type="text"
                    value={siteForm.lookbookTitleHighlight || ''}
                    onChange={(e) =>
                      setSiteForm({ ...siteForm, lookbookTitleHighlight: e.target.value })
                    }
                    className="w-full border border-[#141414]/20 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs uppercase tracking-wider text-[#141414]/65 block mb-1">
                  Lookbook Description
                </label>
                <textarea
                  rows={2}
                  value={siteForm.lookbookDescription || ''}
                  onChange={(e) =>
                    setSiteForm({ ...siteForm, lookbookDescription: e.target.value })
                  }
                  className="w-full border border-[#141414]/20 px-3 py-2 text-sm"
                />
              </div>
            </div>
          </div>

          {/* All Category Card Images */}
          <div className="bg-white border border-[#141414]/15 p-6 space-y-5">
            <div className="border-b border-[#141414]/10 pb-3">
              <h2 className="font-editorial text-2xl">Department / Category Card Images</h2>
              <p className="text-xs text-[#141414]/60 mt-0.5">
                Upload new photos or edit titles for Women, Men, Ethnic &amp; Festive, and Outerwear
                cards on the Home Page.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {(siteForm.categories || []).map((cat, idx) => (
                <div
                  key={idx}
                  className="border border-[#141414]/15 bg-[#FAF8F5] flex flex-col overflow-hidden"
                >
                  <div className="relative aspect-[5/4] bg-[#EDE8E0]">
                    <img
                      src={resolveMediaUrl(cat.image)}
                      alt={cat.name}
                      className="w-full h-full object-cover object-top"
                    />
                    <label className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#141414] hover:bg-[#B8925A] text-white hover:text-[#141414] text-[10px] uppercase tracking-wider font-semibold cursor-pointer transition-colors">
                      <Upload className="w-3 h-3" />
                      <span>Upload Photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          try {
                            const dataUrl = await readFileAsDataUrl(file);
                            const { data } = await api.post('/products/upload-image', {
                              dataUrl,
                              fileName: `cat-${cat.name}-${file.name}`,
                            });
                            setSiteForm((prev) => ({
                              ...prev,
                              categories: prev.categories.map((c, i) =>
                                i === idx ? { ...c, image: data.url } : c
                              ),
                            }));
                            showToast(`${cat.name} photo uploaded — click Save All Changes`);
                          } catch {
                            showToast('Failed to upload category photo', 'error');
                          }
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>

                  <div className="p-3.5 space-y-2.5">
                    <div>
                      <label className="text-[10px] uppercase tracking-wider text-[#141414]/55 block mb-0.5">
                        Category Name
                      </label>
                      <input
                        type="text"
                        value={cat.name}
                        onChange={(e) =>
                          setSiteForm((prev) => ({
                            ...prev,
                            categories: prev.categories.map((c, i) =>
                              i === idx ? { ...c, name: e.target.value } : c
                            ),
                          }))
                        }
                        className="w-full border border-[#141414]/20 px-2.5 py-1.5 text-xs bg-white font-semibold"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] uppercase tracking-wider text-[#141414]/55 block mb-0.5">
                        Subtitle
                      </label>
                      <input
                        type="text"
                        value={cat.subtitle}
                        onChange={(e) =>
                          setSiteForm((prev) => ({
                            ...prev,
                            categories: prev.categories.map((c, i) =>
                              i === idx ? { ...c, subtitle: e.target.value } : c
                            ),
                          }))
                        }
                        className="w-full border border-[#141414]/20 px-2.5 py-1.5 text-xs bg-white"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Store Contact, Address & Announcement Bar */}
          <div className="bg-white border border-[#141414]/15 p-6 space-y-4">
            <h2 className="font-editorial text-2xl border-b border-[#141414]/10 pb-3">
              Store Details, Address &amp; Announcement Bar
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="uppercase tracking-wider text-[#141414]/65 block mb-1">
                  Brand Name
                </label>
                <input
                  type="text"
                  value={siteForm.brandName || ''}
                  onChange={(e) => setSiteForm({ ...siteForm, brandName: e.target.value })}
                  className="w-full border border-[#141414]/20 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="uppercase tracking-wider text-[#141414]/65 block mb-1">
                  Phone Number
                </label>
                <input
                  type="text"
                  value={siteForm.contact?.phone || ''}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      contact: { ...siteForm.contact, phone: e.target.value },
                    })
                  }
                  className="w-full border border-[#141414]/20 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="uppercase tracking-wider text-[#141414]/65 block mb-1">
                  Store Email
                </label>
                <input
                  type="email"
                  value={siteForm.contact?.email || ''}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      contact: { ...siteForm.contact, email: e.target.value },
                    })
                  }
                  className="w-full border border-[#141414]/20 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="uppercase tracking-wider text-[#141414]/65 block mb-1">
                  Store Address
                </label>
                <input
                  type="text"
                  value={siteForm.contact?.address || ''}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      contact: { ...siteForm.contact, address: e.target.value },
                    })
                  }
                  className="w-full border border-[#141414]/20 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="uppercase tracking-wider text-[#141414]/65 block mb-1">
                  Opening Hours
                </label>
                <input
                  type="text"
                  value={siteForm.contact?.hours || ''}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      contact: { ...siteForm.contact, hours: e.target.value },
                    })
                  }
                  className="w-full border border-[#141414]/20 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="uppercase tracking-wider text-[#141414]/65 block mb-1">
                  Top Announcement Text
                </label>
                <input
                  type="text"
                  value={siteForm.announcementText || ''}
                  onChange={(e) => setSiteForm({ ...siteForm, announcementText: e.target.value })}
                  className="w-full border border-[#141414]/20 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="uppercase tracking-wider text-[#141414]/65 block mb-1">
                  Announcement Promo Text
                </label>
                <input
                  type="text"
                  value={siteForm.announcementCode || ''}
                  onChange={(e) => setSiteForm({ ...siteForm, announcementCode: e.target.value })}
                  className="w-full border border-[#141414]/20 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="uppercase tracking-wider text-[#141414]/65 block mb-1">
                  Google Maps Link
                </label>
                <input
                  type="text"
                  value={siteForm.contact?.mapsUrl || ''}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      contact: { ...siteForm.contact, mapsUrl: e.target.value },
                    })
                  }
                  className="w-full border border-[#141414]/20 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="uppercase tracking-wider text-[#141414]/65 block mb-1">
                  Footer About Text
                </label>
                <textarea
                  rows={2}
                  value={siteForm.footerAbout || ''}
                  onChange={(e) => setSiteForm({ ...siteForm, footerAbout: e.target.value })}
                  className="w-full border border-[#141414]/20 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={savingSite}
                className="px-7 py-3.5 bg-[#141414] hover:bg-[#B8925A] text-white hover:text-[#141414] text-xs uppercase tracking-[0.2em] font-semibold transition-colors disabled:opacity-60"
              >
                {savingSite ? 'Publishing...' : 'Save & Publish Website Changes'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Dispatch & Tracking Modal */}
      {shipModalOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-[#FAF8F5] max-w-md w-full p-6 shadow-2xl relative">
            <button
              onClick={() => setShipModalOrder(null)}
              className="absolute top-4 right-4 p-1 text-[#141414]/60 hover:text-[#141414]"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="font-editorial text-3xl mb-1">Dispatch Shipment</h2>
            <p className="text-xs text-[#141414]/60 mb-5">
              Order {shipModalOrder.orderNumber} · {shipModalOrder.shippingAddress?.fullName}
            </p>
            <form onSubmit={handleShipSubmit} className="space-y-4">
              <div>
                <label className="block text-xs uppercase tracking-wider mb-1">Courier Partner</label>
                <input
                  type="text"
                  required
                  value={shipForm.courierPartner}
                  onChange={(e) => setShipForm({ ...shipForm, courierPartner: e.target.value })}
                  className="w-full border border-[#141414]/20 px-3 py-2 text-sm bg-white"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider mb-1">Tracking Number</label>
                <input
                  type="text"
                  required
                  value={shipForm.trackingNumber}
                  onChange={(e) => setShipForm({ ...shipForm, trackingNumber: e.target.value })}
                  className="w-full border border-[#141414]/20 px-3 py-2 text-sm bg-white font-mono"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider mb-1">
                  Estimated Delivery
                </label>
                <input
                  type="text"
                  value={shipForm.estimatedDelivery}
                  onChange={(e) => setShipForm({ ...shipForm, estimatedDelivery: e.target.value })}
                  placeholder="e.g. Tue, 24 Dec"
                  className="w-full border border-[#141414]/20 px-3 py-2 text-sm bg-white"
                />
              </div>
              <button
                type="submit"
                className="w-full py-3 bg-[#141414] text-white text-xs uppercase tracking-[0.2em] font-semibold"
              >
                Mark Shipped &amp; Notify Customer
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Garment Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-[#FAF8F5] max-w-xl w-full p-6 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto relative">
            <button
              onClick={() => {
                setModalOpen(false);
                resetProductForm();
              }}
              className="absolute top-4 right-4 p-1 text-[#141414]/60 hover:text-[#141414]"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="font-editorial text-3xl mb-5">
              {editingProductId ? 'Edit Garment & Sizes' : 'Publish New Garment'}
            </h2>
            <form onSubmit={handleCreateProduct} className="space-y-4">
              <div>
                <label className="block text-xs uppercase tracking-wider mb-1">Garment Name *</label>
                <input
                  type="text"
                  required
                  value={newProd.name}
                  onChange={(e) => setNewProd({ ...newProd, name: e.target.value })}
                  className="w-full border border-[#141414]/20 px-3 py-2 text-sm bg-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs uppercase tracking-wider mb-1">Category *</label>
                  <select
                    value={newProd.category}
                    onChange={(e) => setNewProd({ ...newProd, category: e.target.value })}
                    className="w-full border border-[#141414]/20 px-3 py-2 text-sm bg-white"
                  >
                    {['Women', 'Men', 'Ethnic & Festive', 'Outerwear', 'Accessories'].map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider mb-1">Sub-Category *</label>
                  <input
                    type="text"
                    required
                    value={newProd.subCategory}
                    onChange={(e) => setNewProd({ ...newProd, subCategory: e.target.value })}
                    className="w-full border border-[#141414]/20 px-3 py-2 text-sm bg-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs uppercase tracking-wider mb-1">Price (₹) *</label>
                  <input
                    type="number"
                    required
                    value={newProd.price}
                    onChange={(e) => setNewProd({ ...newProd, price: e.target.value })}
                    className="w-full border border-[#141414]/20 px-3 py-2 text-sm bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider mb-1">Compare ₹</label>
                  <input
                    type="number"
                    value={newProd.compareAtPrice}
                    onChange={(e) => setNewProd({ ...newProd, compareAtPrice: e.target.value })}
                    className="w-full border border-[#141414]/20 px-3 py-2 text-sm bg-white"
                  />
                </div>
              </div>

              {/* Garment Sizes & Per-Size Stock Selector */}
              <div className="bg-white border border-[#141414]/15 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs uppercase tracking-wider font-semibold">
                    Select Sizes &amp; Stock *
                  </label>
                  <span className="text-xs text-[#141414]/60">
                    Total Stock:{' '}
                    <strong>
                      {newProd.sizeInventory.reduce((sum, s) => sum + (Number(s.stock) || 0), 0)}
                    </strong>
                  </span>
                </div>

                {/* Preset Size Chips */}
                <div className="flex flex-wrap gap-1.5">
                  {PRESET_SIZES.map((sz) => {
                    const active = newProd.sizeInventory.some((item) => item.size === sz);
                    return (
                      <button
                        type="button"
                        key={sz}
                        onClick={() => toggleSizeOption(sz)}
                        className={`px-2.5 py-1 text-xs border transition-colors ${
                          active
                            ? 'bg-[#141414] text-white border-[#141414]'
                            : 'bg-[#FAF8F5] text-[#141414] border-[#141414]/20 hover:border-[#141414]'
                        }`}
                      >
                        {sz}
                      </button>
                    );
                  })}
                </div>

                {/* Custom Size Input */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customSizeInput}
                    onChange={(e) => setCustomSizeInput(e.target.value)}
                    placeholder="Add custom size (e.g. 38, 40, Petite)"
                    className="flex-1 border border-[#141414]/20 px-3 py-1.5 text-xs bg-[#FAF8F5]"
                  />
                  <button
                    type="button"
                    onClick={addCustomSize}
                    className="px-3 py-1.5 border border-[#141414] text-xs uppercase tracking-wider font-semibold hover:bg-[#141414] hover:text-white transition-colors"
                  >
                    + Add Size
                  </button>
                </div>

                {/* Per-Size Stock Inputs */}
                {newProd.sizeInventory.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 border-t border-[#141414]/10">
                    {newProd.sizeInventory.map((entry) => (
                      <div
                        key={entry.size}
                        className="flex items-center justify-between gap-2 bg-[#FAF8F5] border border-[#141414]/15 px-2.5 py-1.5"
                      >
                        <span className="text-xs font-semibold">{entry.size}</span>
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min={0}
                            value={entry.stock}
                            onChange={(e) => updateSizeStockQty(entry.size, e.target.value)}
                            className="w-14 border border-[#141414]/20 px-1.5 py-0.5 text-xs bg-white text-center"
                            aria-label={`Stock for size ${entry.size}`}
                          />
                          <button
                            type="button"
                            onClick={() => toggleSizeOption(entry.size)}
                            className="text-[#141414]/45 hover:text-red-600"
                            aria-label={`Remove size ${entry.size}`}
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Garment Photo Upload (No URL input) */}
              <div className="bg-white border border-[#141414]/15 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs uppercase tracking-wider font-semibold">
                    Upload Garment Photo(s) *
                  </label>
                  <span className="text-[11px] text-[#141414]/55">JPG, PNG, WebP (Max 10MB)</span>
                </div>

                <label className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-[#141414]/25 hover:border-[#B8925A] bg-[#FAF8F5] py-5 px-4 cursor-pointer transition-colors text-center">
                  <Upload className="w-6 h-6 text-[#B8925A]" />
                  <span className="text-xs font-medium text-[#141414]">
                    {uploadingPhoto
                      ? 'Uploading photo...'
                      : 'Click to upload garment photo from your device'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    disabled={uploadingPhoto}
                    onChange={(e) => {
                      if (e.target.files?.length) {
                        handleModalPhotoUpload(e.target.files);
                        e.target.value = '';
                      }
                    }}
                    className="hidden"
                  />
                </label>

                {newProd.images.length > 0 && (
                  <div className="flex flex-wrap gap-3 pt-1">
                    {newProd.images.map((img, idx) => (
                      <div key={idx} className="relative w-20 h-24 border border-[#141414]/15 bg-[#EDE8E0]">
                        <img
                          src={resolveMediaUrl(img.url)}
                          alt={img.alt || 'Garment preview'}
                          className="w-full h-full object-cover"
                        />
                        {idx === 0 && (
                          <span className="absolute bottom-0 inset-x-0 bg-[#141414]/80 text-white text-[9px] text-center py-0.5 uppercase tracking-wider">
                            Primary
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setNewProd((prev) => ({
                              ...prev,
                              images: prev.images.filter((_, i) => i !== idx),
                            }))
                          }
                          className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center shadow-sm"
                          aria-label="Remove photo"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider mb-1">Description *</label>
                <textarea
                  rows={3}
                  required
                  value={newProd.description}
                  onChange={(e) => setNewProd({ ...newProd, description: e.target.value })}
                  className="w-full border border-[#141414]/20 px-3 py-2 text-sm bg-white"
                />
              </div>
              <button
                type="submit"
                className="w-full py-3 bg-[#141414] text-white text-xs uppercase tracking-[0.2em] font-semibold"
              >
                {editingProductId ? 'Save Garment Changes' : 'Publish Garment'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
