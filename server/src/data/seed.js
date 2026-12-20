import dotenv from 'dotenv';
import User from '../models/User.js';
import Product from '../models/Product.js';
import Coupon from '../models/Coupon.js';
import { sampleProducts } from './seedData.js';

dotenv.config();

/**
 * Ensures initial catalog products and demo accounts exist if the database is empty.
 */
export const ensureSeeded = async ({ force = false } = {}) => {
  const productCount = await Product.countDocuments();
  if (productCount === 0 || force) {
    if (force) {
      await Product.deleteMany({});
    }
    await Product.insertMany(sampleProducts);
    console.log(`Seeded ${sampleProducts.length} Zavio Fashion garments.`);
  }

  const adminEmail = 'admin@zaviofashion.com';
  const customerEmail = 'arya@zaviofashion.com';

  const existingAdmin = await User.findOne({ email: adminEmail });
  if (!existingAdmin) {
    await User.create({
      name: 'Zavio Atelier Admin',
      email: adminEmail,
      password: 'Admin@123',
      role: 'admin',
      phone: '+91 98200 11223',
    });
  }

  const existingCustomer = await User.findOne({ email: customerEmail });
  if (!existingCustomer) {
    await User.create({
      name: 'Arya Kapoor',
      email: customerEmail,
      password: 'Customer@123',
      role: 'customer',
      phone: '+91 98111 44556',
      addresses: [
        {
          label: 'Home',
          fullName: 'Arya Kapoor',
          phone: '+91 98111 44556',
          street: '42B Altamount Road, Kemps Corner',
          city: 'Mumbai',
          state: 'Maharashtra',
          postalCode: '400026',
          country: 'India',
          isDefault: true,
        },
      ],
    });
  }

  const defaultCoupons = [
    {
      code: 'ZAVIO10',
      discountPercent: 10,
      minOrderAmount: 0,
      isActive: true,
      description: 'Welcome 10% Atelier Privilege',
    },
    {
      code: 'WELCOME15',
      discountPercent: 15,
      minOrderAmount: 5000,
      isActive: true,
      description: '15% Off on orders above ₹5,000',
    },
  ];
  for (const c of defaultCoupons) {
    await Coupon.updateOne({ code: c.code }, { $setOnInsert: c }, { upsert: true });
  }
};

// Allow standalone execution via `npm run seed`
if (process.argv[1] && process.argv[1].endsWith('seed.js')) {
  import('../config/db.js').then(async ({ connectDB, disconnectDB }) => {
    try {
      await connectDB();
      await ensureSeeded({ force: true });
      console.log('Database seeded successfully.');
      await disconnectDB();
      process.exit(0);
    } catch (err) {
      console.error('Seed failed:', err);
      process.exit(1);
    }
  });
}
