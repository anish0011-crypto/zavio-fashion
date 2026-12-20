import Order from '../models/Order.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
import Coupon from '../models/Coupon.js';
import GeoVisit from '../models/GeoVisit.js';

export const getDashboardAnalytics = async (_req, res, next) => {
  try {
    const [orders, products, customerCount, geoVisitCount] = await Promise.all([
      Order.find().sort({ createdAt: -1 }),
      Product.find(),
      User.countDocuments({ role: 'customer' }),
      GeoVisit.countDocuments(),
    ]);

    const activeOrders = orders.filter(
      (o) => !['Cancelled', 'Rejected', 'Returned'].includes(o.orderStatus)
    );
    const totalRevenue = activeOrders.reduce((sum, o) => sum + o.totalPrice, 0);
    const averageOrderValue = activeOrders.length
      ? Math.round(totalRevenue / activeOrders.length)
      : 0;
    const pendingApprovals = orders.filter((o) => o.orderStatus === 'Placed').length;
    const returnRequestsCount = orders.filter(
      (o) => o.returnRequest?.status === 'Requested'
    ).length;

    const lowStockProducts = products.filter((p) => p.stock <= 12);

    // 7-day daily revenue & orders chart series
    const dailyMap = new Map();
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' });
      dailyMap.set(key, { date: key, label, revenue: 0, orders: 0 });
    }

    for (const o of activeOrders) {
      const key = new Date(o.createdAt).toISOString().slice(0, 10);
      if (dailyMap.has(key)) {
        const entry = dailyMap.get(key);
        entry.revenue += o.totalPrice;
        entry.orders += 1;
      }
    }

    // Top selling products + category breakdown
    const productStats = new Map();
    const productCatMap = new Map(products.map((p) => [p._id.toString(), p.category]));
    const categoryRevenue = {};

    for (const o of activeOrders) {
      for (const item of o.items) {
        const pid = item.product?.toString() || item.name;
        const curr = productStats.get(pid) || {
          name: item.name,
          image: item.image,
          unitsSold: 0,
          revenue: 0,
        };
        curr.unitsSold += item.qty;
        curr.revenue += item.price * item.qty;
        productStats.set(pid, curr);

        const cat = productCatMap.get(pid) || 'Garments';
        categoryRevenue[cat] = (categoryRevenue[cat] || 0) + item.price * item.qty;
      }
    }

    const topProducts = Array.from(productStats.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    res.json({
      kpis: {
        totalRevenue,
        totalOrders: orders.length,
        activeOrdersCount: activeOrders.length,
        averageOrderValue,
        pendingApprovals,
        returnRequestsCount,
        lowStockCount: lowStockProducts.length,
        totalProducts: products.length,
        customerCount,
        geoVisitCount,
      },
      dailySeries: Array.from(dailyMap.values()),
      topProducts,
      categoryRevenue,
      lowStockProducts,
    });
  } catch (err) {
    next(err);
  }
};

export const getCustomers = async (_req, res, next) => {
  try {
    const [users, orders] = await Promise.all([
      User.find({ role: 'customer' }).select('-password').sort({ createdAt: -1 }),
      Order.find().select('user customerEmail totalPrice orderStatus createdAt'),
    ]);

    const customers = users.map((u) => {
      const userOrders = orders.filter(
        (o) =>
          (o.user && o.user.toString() === u._id.toString()) || o.customerEmail === u.email
      );
      const validOrders = userOrders.filter(
        (o) => !['Cancelled', 'Rejected', 'Returned'].includes(o.orderStatus)
      );
      const totalSpent = validOrders.reduce((sum, o) => sum + o.totalPrice, 0);

      return {
        _id: u._id,
        name: u.name,
        email: u.email,
        phone: u.phone,
        addresses: u.addresses || [],
        wishlistCount: u.wishlist?.length || 0,
        orderCount: userOrders.length,
        totalSpent,
        createdAt: u.createdAt,
      };
    });

    res.json({ customers });
  } catch (err) {
    next(err);
  }
};

export const getCoupons = async (_req, res, next) => {
  try {
    const coupons = await Coupon.find().sort({ createdAt: -1 });
    res.json({ coupons });
  } catch (err) {
    next(err);
  }
};

export const createCoupon = async (req, res, next) => {
  try {
    const { code, discountPercent, minOrderAmount, description } = req.body;
    if (!code || !discountPercent) {
      return res.status(400).json({ message: 'Coupon code and discount percent are required.' });
    }
    const coupon = await Coupon.create({
      code: code.trim().toUpperCase(),
      discountPercent: Number(discountPercent),
      minOrderAmount: Number(minOrderAmount) || 0,
      description: description || '',
      isActive: true,
    });
    res.status(201).json({ coupon });
  } catch (err) {
    next(err);
  }
};

export const toggleCoupon = async (req, res, next) => {
  try {
    const coupon = await Coupon.findById(req.params.id);
    if (!coupon) return res.status(404).json({ message: 'Coupon not found.' });
    coupon.isActive = !coupon.isActive;
    await coupon.save();
    res.json({ coupon });
  } catch (err) {
    next(err);
  }
};

export const deleteCoupon = async (req, res, next) => {
  try {
    const coupon = await Coupon.findByIdAndDelete(req.params.id);
    if (!coupon) return res.status(404).json({ message: 'Coupon not found.' });
    res.json({ message: 'Coupon deleted.' });
  } catch (err) {
    next(err);
  }
};

export const validateCoupon = async (req, res, next) => {
  try {
    const { code, subtotal = 0 } = req.body;
    const clean = (code || '').trim().toUpperCase();
    const coupon = await Coupon.findOne({ code: clean, isActive: true });

    if (!coupon) {
      return res.status(404).json({ message: 'Invalid or expired promo code.' });
    }
    if (Number(subtotal) < coupon.minOrderAmount) {
      return res.status(400).json({
        message: `Code ${coupon.code} requires minimum order of ₹${coupon.minOrderAmount.toLocaleString('en-IN')}.`,
      });
    }

    res.json({
      coupon: {
        code: coupon.code,
        discountPercent: coupon.discountPercent,
        minOrderAmount: coupon.minOrderAmount,
      },
    });
  } catch (err) {
    next(err);
  }
};
