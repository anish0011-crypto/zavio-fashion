import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    name: { type: String, required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true, trim: true, maxlength: 800 },
  },
  { timestamps: true }
);

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Garment name is required'],
      trim: true,
      maxlength: [140, 'Name cannot exceed 140 characters'],
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    brand: {
      type: String,
      default: 'Zavio Atelier',
      trim: true,
    },
    category: {
      type: String,
      required: true,
      enum: ['Women', 'Men', 'Ethnic & Festive', 'Outerwear', 'Accessories'],
    },
    subCategory: {
      type: String,
      required: true,
      trim: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    compareAtPrice: {
      type: Number,
      default: null,
    },
    description: {
      type: String,
      required: true,
    },
    fabricDetails: {
      type: String,
      default: '100% Organic Cotton & Natural Fibers',
    },
    fit: {
      type: String,
      default: 'Tailored Contemporary Fit',
    },
    careInstructions: {
      type: String,
      default: 'Dry clean recommended or gentle cold hand wash.',
    },
    sizes: {
      type: [String],
      default: ['XS', 'S', 'M', 'L', 'XL'],
    },
    sizeInventory: [
      {
        size: { type: String, required: true, trim: true },
        stock: { type: Number, required: true, min: 0, default: 10 },
      },
    ],
    colors: [
      {
        name: { type: String, required: true },
        hex: { type: String, required: true },
      },
    ],
    images: [
      {
        url: { type: String, required: true },
        alt: { type: String, default: 'Zavio Fashion Garment' },
      },
    ],
    stock: {
      type: Number,
      required: true,
      min: 0,
      default: 25,
    },
    badge: {
      type: String,
      enum: ['', 'New Season', 'Bestseller', 'Limited Edition', 'Signature'],
      default: '',
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    isNewArrival: {
      type: Boolean,
      default: false,
    },
    reviews: [reviewSchema],
    rating: {
      type: Number,
      default: 4.8,
      min: 0,
      max: 5,
    },
    numReviews: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

productSchema.index({ name: 'text', description: 'text', subCategory: 'text', fabricDetails: 'text' });

const Product = mongoose.model('Product', productSchema);
export default Product;
