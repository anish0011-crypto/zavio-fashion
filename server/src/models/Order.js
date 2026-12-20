import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    name: { type: String, required: true },
    slug: { type: String },
    image: { type: String, required: true },
    price: { type: Number, required: true },
    size: { type: String, required: true },
    color: { type: String, required: true },
    qty: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const orderNotificationLogSchema = new mongoose.Schema(
  {
    channel: { type: String, enum: ['Email', 'Phone SMS'], required: true },
    recipient: { type: String, required: true },
    message: { type: String, required: true },
    deliveryMode: { type: String, default: 'Live In-App + Gateway' },
    sentAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const clientLocationSchema = new mongoose.Schema(
  {
    latitude: { type: Number, default: null },
    longitude: { type: Number, default: null },
    accuracyMeters: { type: Number, default: null },
    city: { type: String, default: '' },
    state: { type: String, default: '' },
    country: { type: String, default: '' },
    formattedAddress: { type: String, default: '' },
    nearestHub: { type: String, default: '' },
    distanceKm: { type: Number, default: null },
    insideGeofence: { type: Boolean, default: false },
    deviceType: { type: String, default: 'Web' },
  },
  { _id: false }
);

const returnRequestSchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ['None', 'Requested', 'Approved', 'Declined'],
      default: 'None',
    },
    reason: { type: String, default: '' },
    requestedAt: { type: Date, default: null },
    resolvedAt: { type: Date, default: null },
    adminNote: { type: String, default: '' },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    customerEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    items: [orderItemSchema],
    shippingAddress: {
      fullName: { type: String, required: true },
      phone: { type: String, required: true },
      street: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
      postalCode: { type: String, required: true },
      country: { type: String, default: 'India' },
    },
    paymentMethod: {
      type: String,
      enum: ['Card / UPI', 'Cash on Delivery'],
      default: 'Card / UPI',
    },
    paymentStatus: {
      type: String,
      enum: ['Pending', 'Paid', 'Refunded'],
      default: 'Pending',
    },
    promoCode: { type: String, default: '' },
    discountAmount: { type: Number, default: 0 },
    itemsPrice: { type: Number, required: true },
    shippingPrice: { type: Number, required: true, default: 0 },
    taxPrice: { type: Number, required: true, default: 0 },
    totalPrice: { type: Number, required: true },
    orderStatus: {
      type: String,
      enum: [
        'Placed',
        'Accepted',
        'Processing',
        'Shipped',
        'Delivered',
        'Rejected',
        'Cancelled',
        'Returned',
      ],
      default: 'Placed',
    },
    courierPartner: { type: String, default: '' },
    trackingNumber: { type: String, default: '' },
    estimatedDelivery: { type: String, default: '' },
    decisionNote: { type: String, default: '' },
    acceptedAt: { type: Date, default: null },
    shippedAt: { type: Date, default: null },
    deliveredAt: { type: Date, default: null },
    rejectedAt: { type: Date, default: null },
    cancelledAt: { type: Date, default: null },
    returnRequest: { type: returnRequestSchema, default: () => ({ status: 'None' }) },
    clientLocation: { type: clientLocationSchema, default: null },
    notifications: [orderNotificationLogSchema],
  },
  { timestamps: true }
);

const Order = mongoose.model('Order', orderSchema);
export default Order;
