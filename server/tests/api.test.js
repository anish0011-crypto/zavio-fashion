import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import { ensureSeeded } from '../src/data/seed.js';

let mongod;
let server;
let baseUrl;

test.before(async () => {
  process.env.NODE_ENV = 'test';
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri('zavio_test'));
  await ensureSeeded({ force: true });

  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

test('GET /api/health returns ok status for Zavio Fashion', async () => {
  const res = await fetch(`${baseUrl}/api/health`);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.status, 'ok');
  assert.equal(data.brand, 'Zavio Fashion');
});

test('GET /api/products returns seeded luxury garments and supports category filtering', async () => {
  const res = await fetch(`${baseUrl}/api/products`);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.ok(data.products.length >= 12);

  const womenRes = await fetch(`${baseUrl}/api/products?category=Women`);
  const womenData = await womenRes.json();
  assert.ok(womenData.products.length > 0);
  assert.ok(womenData.products.every((p) => p.category === 'Women'));
});

test('Geofencing tracks device open location and evaluates express zone', async () => {
  const geoRes = await fetch(`${baseUrl}/api/geo/track`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      latitude: 18.97,
      longitude: 72.81,
      city: 'Mumbai',
      state: 'Maharashtra',
      country: 'India',
      formattedAddress: 'Kemps Corner, Mumbai, Maharashtra, India',
      deviceType: 'Mobile',
    }),
  });
  assert.equal(geoRes.status, 201);
  const geoData = await geoRes.json();
  assert.equal(geoData.visit.city, 'Mumbai');
  assert.equal(geoData.visit.insideGeofence, true);
  assert.equal(geoData.visit.deviceType, 'Mobile');
});

test('Order lifecycle: user order, admin accept with phone/email notification, user cancel, and admin reject', async () => {
  // Login as customer and admin
  const custLogin = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'arya@zaviofashion.com', password: 'Customer@123' }),
  });
  const { token: custToken } = await custLogin.json();

  const adminLogin = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@zaviofashion.com', password: 'Admin@123' }),
  });
  const { token: adminToken } = await adminLogin.json();

  const prodRes = await fetch(`${baseUrl}/api/products?limit=1`);
  const { products } = await prodRes.json();
  const item = products[0];
  const initialStock = item.stock;

  // 1. Place Order #1 with clientLocation
  const order1Res = await fetch(`${baseUrl}/api/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${custToken}` },
    body: JSON.stringify({
      customerEmail: 'arya@zaviofashion.com',
      items: [{ productId: item._id, size: item.sizes[0], color: item.colors[0].name, qty: 1 }],
      shippingAddress: {
        fullName: 'Arya Kapoor',
        phone: '+91 98111 44556',
        street: '42B Altamount Road',
        city: 'Mumbai',
        state: 'Maharashtra',
        postalCode: '400026',
        country: 'India',
      },
      paymentMethod: 'Card / UPI',
      promoCode: 'ZAVIO10',
      clientLocation: {
        latitude: 18.965,
        longitude: 72.805,
        city: 'Mumbai',
        state: 'Maharashtra',
        country: 'India',
        deviceType: 'Mobile',
      },
    }),
  });
  assert.equal(order1Res.status, 201);
  const { order: order1 } = await order1Res.json();
  assert.equal(order1.clientLocation.insideGeofence, true);

  // 2. Admin accepts Order #1 -> triggers Email + Phone SMS + Notification record
  const acceptRes = await fetch(`${baseUrl}/api/orders/${order1._id}/accept`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({}),
  });
  assert.equal(acceptRes.status, 200);
  const { order: acceptedOrder, notification } = await acceptRes.json();
  assert.equal(acceptedOrder.orderStatus, 'Accepted');
  assert.equal(acceptedOrder.notifications.length, 2); // Email + Phone SMS
  assert.equal(notification.type, 'ORDER_ACCEPTED');

  // Verify user sees the notification
  const notifRes = await fetch(`${baseUrl}/api/notifications`, {
    headers: { Authorization: `Bearer ${custToken}` },
  });
  const notifData = await notifRes.json();
  assert.ok(notifData.notifications.some((n) => n.orderNumber === order1.orderNumber));

  // 3. User cancels Order #1 -> stock restored
  const cancelRes = await fetch(`${baseUrl}/api/orders/${order1._id}/cancel`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${custToken}` },
    body: JSON.stringify({ reason: 'Changed size' }),
  });
  assert.equal(cancelRes.status, 200);
  const { order: cancelledOrder } = await cancelRes.json();
  assert.equal(cancelledOrder.orderStatus, 'Cancelled');

  // 4. Place Order #2 and Admin rejects it -> stock restored
  const order2Res = await fetch(`${baseUrl}/api/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${custToken}` },
    body: JSON.stringify({
      customerEmail: 'arya@zaviofashion.com',
      items: [{ productId: item._id, size: item.sizes[0], color: item.colors[0].name, qty: 2 }],
      shippingAddress: {
        fullName: 'Arya Kapoor',
        phone: '+91 98111 44556',
        street: '42B Altamount Road',
        city: 'Mumbai',
        state: 'Maharashtra',
        postalCode: '400026',
        country: 'India',
      },
      paymentMethod: 'Cash on Delivery',
    }),
  });
  assert.equal(order2Res.status, 201);
  const { order: order2 } = await order2Res.json();

  const rejectRes = await fetch(`${baseUrl}/api/orders/${order2._id}/reject`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({ reason: 'Damaged batch' }),
  });
  assert.equal(rejectRes.status, 200);
  const { order: rejectedOrder } = await rejectRes.json();
  assert.equal(rejectedOrder.orderStatus, 'Rejected');

  // Verify stock matches initialStock after cancel + reject
  const prodAfter = await fetch(`${baseUrl}/api/products/${item._id}`);
  const { product: updatedProd } = await prodAfter.json();
  assert.equal(updatedProd.stock, initialStock);

  // 5. Admin inspects geo visits, analytics, customers, and coupons
  const visitsRes = await fetch(`${baseUrl}/api/geo/visits`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(visitsRes.status, 200);
  const visitsData = await visitsRes.json();
  assert.ok(visitsData.visits.length >= 1);

  const anaRes = await fetch(`${baseUrl}/api/admin/analytics`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(anaRes.status, 200);
  const anaData = await anaRes.json();
  assert.equal(anaData.dailySeries.length, 7);

  const coupRes = await fetch(`${baseUrl}/api/admin/coupons`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({ code: 'FESTIVE20', discountPercent: 20, minOrderAmount: 1000 }),
  });
  assert.equal(coupRes.status, 201);

  const valRes = await fetch(`${baseUrl}/api/admin/coupons/validate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code: 'FESTIVE20', subtotal: 5000 }),
  });
  assert.equal(valRes.status, 200);
  const valData = await valRes.json();
  assert.equal(valData.coupon.discountPercent, 20);

  // 6. Admin uploads a garment photo via file upload endpoint (no URL needed)
  const samplePngBase64 =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
  const uploadRes = await fetch(`${baseUrl}/api/products/upload-image`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({ fileName: 'bespoke-bandhgala.png', dataUrl: samplePngBase64 }),
  });
  assert.equal(uploadRes.status, 201);
  const { url: uploadedUrl } = await uploadRes.json();
  assert.ok(uploadedUrl.startsWith('/api/media/'));

  const staticImgRes = await fetch(`${baseUrl}${uploadedUrl}`);
  assert.equal(staticImgRes.status, 200);
  assert.equal(staticImgRes.headers.get('content-type'), 'image/png');

  // Admin creates garment with custom sizeInventory & uploaded photo; user orders & cancels exact size
  const createProdRes = await fetch(`${baseUrl}/api/products`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      name: 'Bespoke Tailored Bandhgala',
      category: 'Men',
      subCategory: 'Bandhgalas',
      price: 7500,
      description: 'Custom sized garment',
      images: [{ url: uploadedUrl, alt: 'Bespoke Tailored Bandhgala' }],
      sizeInventory: [
        { size: '38', stock: 3 },
        { size: '40', stock: 2 },
      ],
    }),
  });
  assert.equal(createProdRes.status, 201);
  const { product: customProd } = await createProdRes.json();
  assert.deepEqual(customProd.sizes, ['38', '40']);
  assert.equal(customProd.stock, 5);

  // Invalid size should be rejected
  const badSizeOrderRes = await fetch(`${baseUrl}/api/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${custToken}` },
    body: JSON.stringify({
      customerEmail: 'arya@zaviofashion.com',
      items: [{ productId: customProd._id, size: 'M', color: 'Signature', qty: 1 }],
      shippingAddress: {
        fullName: 'Arya Kapoor',
        phone: '+91 98111 44556',
        street: '42B Altamount Road',
        city: 'Mumbai',
        state: 'Maharashtra',
        postalCode: '400026',
        country: 'India',
      },
    }),
  });
  assert.equal(badSizeOrderRes.status, 400);

  // Valid size 38 order succeeds and decrements size 38 stock from 3 -> 1
  const sizeOrderRes = await fetch(`${baseUrl}/api/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${custToken}` },
    body: JSON.stringify({
      customerEmail: 'arya@zaviofashion.com',
      items: [{ productId: customProd._id, size: '38', color: 'Signature', qty: 2 }],
      shippingAddress: {
        fullName: 'Arya Kapoor',
        phone: '+91 98111 44556',
        street: '42B Altamount Road',
        city: 'Mumbai',
        state: 'Maharashtra',
        postalCode: '400026',
        country: 'India',
      },
    }),
  });
  assert.equal(sizeOrderRes.status, 201);
  const { order: sizeOrder } = await sizeOrderRes.json();

  const prodMidRes = await fetch(`${baseUrl}/api/products/${customProd._id}`);
  const { product: prodMid } = await prodMidRes.json();
  assert.equal(prodMid.stock, 3);
  assert.equal(prodMid.sizeInventory.find((s) => s.size === '38').stock, 1);

  // Cancelling restores size 38 stock back to 3
  await fetch(`${baseUrl}/api/orders/${sizeOrder._id}/cancel`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${custToken}` },
    body: JSON.stringify({ reason: 'Size check' }),
  });
  const prodRestoredRes = await fetch(`${baseUrl}/api/products/${customProd._id}`);
  const { product: prodRestored } = await prodRestoredRes.json();
  assert.equal(prodRestored.sizeInventory.find((s) => s.size === '38').stock, 3);

  // 7. SiteSettings exposes Zavio Fashion store details and allows Admin to update website images
  const siteGetRes = await fetch(`${baseUrl}/api/site-settings`);
  assert.equal(siteGetRes.status, 200);
  const { settings } = await siteGetRes.json();
  assert.equal(settings.contact.phone, '+91 95588 47667');
  assert.equal(settings.contact.email, 'Sales@zaviofashion.com');

  const sitePutRes = await fetch(`${baseUrl}/api/site-settings`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({ heroImage: uploadedUrl }),
  });
  assert.equal(sitePutRes.status, 200);
  const { settings: updatedSettings } = await sitePutRes.json();
  assert.equal(updatedSettings.heroImage, uploadedUrl);

  // 8. Public order tracking, regex-safe search, and wishlist ID validation
  const trackRes = await fetch(
    `${baseUrl}/api/orders/track?orderNumber=${encodeURIComponent(
      sizeOrder.orderNumber
    )}&email=arya@zaviofashion.com`
  );
  assert.equal(trackRes.status, 200);
  const trackData = await trackRes.json();
  assert.equal(trackData.order.orderNumber, sizeOrder.orderNumber);

  const regexSearchRes = await fetch(`${baseUrl}/api/products?search=${encodeURIComponent('[silk(')}`);
  assert.equal(regexSearchRes.status, 200);

  const badWishlistRes = await fetch(`${baseUrl}/api/auth/wishlist/not-a-valid-id`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${custToken}` },
  });
  assert.equal(badWishlistRes.status, 400);
});
