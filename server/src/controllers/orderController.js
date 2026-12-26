import Order from '../models/Order.js';
import Product from '../models/Product.js';
import Coupon from '../models/Coupon.js';
import { dispatchOrderNotification } from '../services/notificationService.js';
import { evaluateGeofence } from './geoController.js';

const FALLBACK_PROMO_CODES = {
  ZAVIO10: 10,
  WELCOME15: 15,
};

const generateOrderNumber = () => {
  const random = Math.floor(100000 + Math.random() * 900000);
  return `ZAV-${random}`;
};

const generateTrackingNumber = () => {
  const random = Math.floor(10000000 + Math.random() * 90000000);
  return `ZAVTRK${random}`;
};

const restoreOrderStock = async (items) => {
  for (const item of items) {
    const product = await Product.findById(item.product);
    if (!product) continue;
    product.stock += item.qty;
    if (Array.isArray(product.sizeInventory) && product.sizeInventory.length > 0) {
      const entry = product.sizeInventory.find((s) => s.size === item.size);
      if (entry) entry.stock += item.qty;
    }
    await product.save();
  }
};

export const createOrder = async (req, res, next) => {
  try {
    const { items, shippingAddress, paymentMethod, customerEmail, promoCode, clientLocation } =
      req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Your shopping bag is empty.' });
    }

    const email = (customerEmail || req.user?.email || '').trim().toLowerCase();
    if (!email) {
      return res.status(400).json({ message: 'Customer email is required.' });
    }

    const verifiedItems = [];
    let itemsPrice = 0;

    for (const item of items) {
      const product = await Product.findById(item.productId || item.product);
      if (!product) {
        return res
          .status(404)
          .json({ message: `Garment no longer available: ${item.name || 'Item'}` });
      }
      const qty = Math.max(1, Number(item.qty) || 1);
      const chosenSize = item.size || product.sizes?.[0] || 'M';

      if (Array.isArray(product.sizes) && product.sizes.length > 0) {
        if (!product.sizes.includes(chosenSize)) {
          return res.status(400).json({
            message: `Size "${chosenSize}" is not available for ${product.name}. Available sizes: ${product.sizes.join(', ')}.`,
          });
        }
      }

      if (Array.isArray(product.sizeInventory) && product.sizeInventory.length > 0) {
        const sizeEntry = product.sizeInventory.find((s) => s.size === chosenSize);
        if (!sizeEntry || sizeEntry.stock < qty) {
          return res.status(400).json({
            message: `Insufficient stock for ${product.name} in size ${chosenSize}. Only ${sizeEntry?.stock || 0} left.`,
          });
        }
      } else if (product.stock < qty) {
        return res.status(400).json({
          message: `Insufficient stock for ${product.name}. Only ${product.stock} left.`,
        });
      }

      verifiedItems.push({
        product: product._id,
        name: product.name,
        slug: product.slug,
        image: product.images?.[0]?.url || '/images/prod-ivory-dress.jpg',
        price: product.price,
        size: chosenSize,
        color: item.color || product.colors?.[0]?.name || 'Signature',
        qty,
      });

      itemsPrice += product.price * qty;
    }

    // Check MongoDB Coupon directly (respect Admin pause/delete)
    const normalizedPromo = (promoCode || '').trim().toUpperCase();
    let discountPercent = 0;
    let appliedCode = '';
    if (normalizedPromo) {
      const dbCoupon = await Coupon.findOne({ code: normalizedPromo });
      if (dbCoupon) {
        if (dbCoupon.isActive && itemsPrice >= dbCoupon.minOrderAmount) {
          discountPercent = dbCoupon.discountPercent;
          appliedCode = dbCoupon.code;
          await Coupon.findByIdAndUpdate(dbCoupon._id, { $inc: { usageCount: 1 } });
        }
      } else if (FALLBACK_PROMO_CODES[normalizedPromo]) {
        discountPercent = FALLBACK_PROMO_CODES[normalizedPromo];
        appliedCode = normalizedPromo;
      }
    }

    const discountAmount = Math.round((itemsPrice * discountPercent) / 100);
    const discountedSubtotal = Math.max(0, itemsPrice - discountAmount);
    const shippingPrice = discountedSubtotal >= 2999 ? 0 : 199;
    const taxPrice = Math.round(discountedSubtotal * 0.05);
    const totalPrice = discountedSubtotal + shippingPrice + taxPrice;

    // Decrement total and per-size product stock
    for (const vItem of verifiedItems) {
      const prod = await Product.findById(vItem.product);
      if (!prod) continue;
      prod.stock = Math.max(0, prod.stock - vItem.qty);
      if (Array.isArray(prod.sizeInventory) && prod.sizeInventory.length > 0) {
        const entry = prod.sizeInventory.find((s) => s.size === vItem.size);
        if (entry) {
          entry.stock = Math.max(0, entry.stock - vItem.qty);
        }
      }
      await prod.save();
    }

    let normalizedLocation = null;
    if (
      clientLocation &&
      typeof clientLocation.latitude === 'number' &&
      typeof clientLocation.longitude === 'number'
    ) {
      const fence = evaluateGeofence(clientLocation.latitude, clientLocation.longitude);
      normalizedLocation = {
        latitude: clientLocation.latitude,
        longitude: clientLocation.longitude,
        accuracyMeters: clientLocation.accuracyMeters ?? null,
        city: clientLocation.city || '',
        state: clientLocation.state || '',
        country: clientLocation.country || '',
        formattedAddress: clientLocation.formattedAddress || '',
        deviceType: clientLocation.deviceType || 'Web',
        ...fence,
      };
    }

    const etaDate = new Date();
    etaDate.setDate(etaDate.getDate() + (normalizedLocation?.insideGeofence ? 2 : 5));
    const estimatedDelivery = etaDate.toLocaleDateString('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });

    const order = await Order.create({
      orderNumber: generateOrderNumber(),
      user: req.user ? req.user._id : null,
      customerEmail: email,
      items: verifiedItems,
      shippingAddress,
      paymentMethod: paymentMethod || 'Card / UPI',
      paymentStatus: paymentMethod === 'Cash on Delivery' ? 'Pending' : 'Paid',
      promoCode: appliedCode,
      discountAmount,
      itemsPrice,
      shippingPrice,
      taxPrice,
      totalPrice,
      estimatedDelivery,
      orderStatus: 'Placed',
      clientLocation: normalizedLocation,
    });

    res.status(201).json({ order });
  } catch (err) {
    next(err);
  }
};

export const trackPublicOrder = async (req, res, next) => {
  try {
    const orderNumber = (req.query.orderNumber || '').trim().toUpperCase();
    const email = (req.query.email || '').trim().toLowerCase();

    if (!orderNumber || !email) {
      return res
        .status(400)
        .json({ message: 'Please provide both Order Number and Email Address.' });
    }

    const order = await Order.findOne({ orderNumber, customerEmail: email });
    if (!order) {
      return res.status(404).json({
        message: 'No matching order found. Please check your Order Number and Email.',
      });
    }

    res.json({ order });
  } catch (err) {
    next(err);
  }
};

export const getMyOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({
      $or: [{ user: req.user._id }, { customerEmail: req.user.email }],
    }).sort({ createdAt: -1 });
    res.json({ orders });
  } catch (err) {
    next(err);
  }
};

export const getAllOrders = async (_req, res, next) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 }).populate('user', 'name email phone');
    res.json({ orders });
  } catch (err) {
    next(err);
  }
};

export const acceptOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found.' });

    if (order.orderStatus === 'Cancelled') {
      return res.status(400).json({ message: 'Cannot accept an order already cancelled by user.' });
    }
    if (order.orderStatus === 'Rejected') {
      return res.status(400).json({ message: 'Order was already rejected.' });
    }

    order.orderStatus = 'Accepted';
    order.acceptedAt = new Date();
    order.decisionNote = req.body.note || 'Accepted by Zavio Atelier';

    const { notification } = await dispatchOrderNotification({
      order,
      type: 'ORDER_ACCEPTED',
      title: `Order ${order.orderNumber} Accepted — Zavio Fashion`,
      message: `Your Zavio Fashion order ${order.orderNumber} has been accepted and is being prepared at our atelier!`,
    });

    await order.save();
    res.json({ order, notification });
  } catch (err) {
    next(err);
  }
};

export const rejectOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found.' });

    if (order.orderStatus === 'Cancelled' || order.orderStatus === 'Rejected') {
      return res.status(400).json({ message: `Order is already ${order.orderStatus}.` });
    }

    await restoreOrderStock(order.items);

    order.orderStatus = 'Rejected';
    order.rejectedAt = new Date();
    order.decisionNote = req.body.reason || 'Unable to fulfill at this moment.';
    if (order.paymentStatus === 'Paid') {
      order.paymentStatus = 'Refunded';
    }

    const { notification } = await dispatchOrderNotification({
      order,
      type: 'ORDER_REJECTED',
      title: `Order ${order.orderNumber} Update — Zavio Fashion`,
      message: `Your Zavio Fashion order ${order.orderNumber} was declined (${order.decisionNote}). Any prepaid amount has been refunded.`,
    });

    await order.save();
    res.json({ order, notification });
  } catch (err) {
    next(err);
  }
};

export const cancelOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found.' });

    const reqEmail = (req.body.customerEmail || req.user?.email || '').trim().toLowerCase();
    const isOwner =
      (req.user && order.user && order.user.toString() === req.user._id.toString()) ||
      (reqEmail && order.customerEmail === reqEmail) ||
      req.user?.role === 'admin';

    if (!isOwner) {
      return res.status(403).json({ message: 'Not authorized to cancel this order.' });
    }

    if (['Shipped', 'Delivered', 'Cancelled', 'Rejected', 'Returned'].includes(order.orderStatus)) {
      return res.status(400).json({
        message: `Order cannot be cancelled once status is ${order.orderStatus}.`,
      });
    }

    await restoreOrderStock(order.items);

    order.orderStatus = 'Cancelled';
    order.cancelledAt = new Date();
    order.decisionNote = req.body.reason || 'Cancelled by customer';
    if (order.paymentStatus === 'Paid') {
      order.paymentStatus = 'Refunded';
    }

    await dispatchOrderNotification({
      order,
      type: 'ORDER_CANCELLED',
      title: `Order ${order.orderNumber} Cancelled`,
      message: `Your Zavio Fashion order ${order.orderNumber} has been cancelled as requested.`,
    });

    await order.save();
    res.json({ order });
  } catch (err) {
    next(err);
  }
};

export const updateOrderStatus = async (req, res, next) => {
  try {
    const { orderStatus, paymentStatus, courierPartner, trackingNumber, estimatedDelivery } =
      req.body;
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found.' });

    if (courierPartner !== undefined) order.courierPartner = courierPartner;
    if (trackingNumber !== undefined) order.trackingNumber = trackingNumber;
    if (estimatedDelivery !== undefined) order.estimatedDelivery = estimatedDelivery;
    if (paymentStatus) order.paymentStatus = paymentStatus;

    if (orderStatus) {
      order.orderStatus = orderStatus;
      if (orderStatus === 'Accepted' && !order.acceptedAt) order.acceptedAt = new Date();
      if (orderStatus === 'Shipped') {
        order.shippedAt = new Date();
        if (!order.courierPartner) order.courierPartner = 'Zavio Express / BlueDart';
        if (!order.trackingNumber) order.trackingNumber = generateTrackingNumber();
      }
      if (orderStatus === 'Delivered') {
        order.deliveredAt = new Date();
        if (order.paymentStatus === 'Pending') order.paymentStatus = 'Paid';
      }

      const trackingNote =
        orderStatus === 'Shipped' && order.trackingNumber
          ? ` via ${order.courierPartner} (Tracking: ${order.trackingNumber})`
          : '';

      await dispatchOrderNotification({
        order,
        type: 'ORDER_STATUS',
        title: `Order ${order.orderNumber} — ${orderStatus}`,
        message: `Update: Your Zavio Fashion order ${order.orderNumber} is now ${orderStatus}${trackingNote}.`,
      });
    }

    await order.save();
    res.json({ order });
  } catch (err) {
    next(err);
  }
};

export const requestOrderReturn = async (req, res, next) => {
  try {
    const { reason } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found.' });

    const isOwner =
      (req.user && order.user && order.user.toString() === req.user._id.toString()) ||
      (req.user && order.customerEmail === req.user.email) ||
      req.user?.role === 'admin';

    if (!isOwner) {
      return res.status(403).json({ message: 'Not authorized to request return for this order.' });
    }
    if (order.orderStatus !== 'Delivered') {
      return res.status(400).json({ message: 'Returns can only be requested for delivered orders.' });
    }

    order.returnRequest = {
      status: 'Requested',
      reason: reason || 'Size / Fit Exchange',
      requestedAt: new Date(),
      resolvedAt: null,
      adminNote: '',
    };

    await dispatchOrderNotification({
      order,
      type: 'ORDER_STATUS',
      title: `Return Requested — ${order.orderNumber}`,
      message: `We received your return request for order ${order.orderNumber} (${order.returnRequest.reason}). Our Atelier team will review shortly.`,
    });

    await order.save();
    res.json({ order });
  } catch (err) {
    next(err);
  }
};

export const resolveOrderReturn = async (req, res, next) => {
  try {
    const { decision, adminNote } = req.body; // 'Approved' | 'Declined'
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found.' });

    if (!['Approved', 'Declined'].includes(decision)) {
      return res.status(400).json({ message: 'Decision must be Approved or Declined.' });
    }

    order.returnRequest.status = decision;
    order.returnRequest.resolvedAt = new Date();
    order.returnRequest.adminNote = adminNote || '';

    if (decision === 'Approved') {
      await restoreOrderStock(order.items);
      order.orderStatus = 'Returned';
      order.paymentStatus = 'Refunded';
    }

    await dispatchOrderNotification({
      order,
      type: 'ORDER_STATUS',
      title: `Return ${decision} — ${order.orderNumber}`,
      message:
        decision === 'Approved'
          ? `Your return for order ${order.orderNumber} has been approved and refund initiated.`
          : `Your return request for order ${order.orderNumber} was declined (${adminNote || 'Policy check'}).`,
    });

    await order.save();
    res.json({ order });
  } catch (err) {
    next(err);
  }
};
