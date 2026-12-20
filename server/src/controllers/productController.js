import mongoose from 'mongoose';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Product from '../models/Product.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOADS_DIR = path.resolve(__dirname, '../../uploads');

const MIME_TO_EXT = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

const slugify = (text) =>
  text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');

export const getProducts = async (req, res, next) => {
  try {
    const {
      search,
      category,
      size,
      color,
      minPrice,
      maxPrice,
      inStock,
      featured,
      newArrival,
      sort = 'newest',
      page = 1,
      limit = 24,
    } = req.query;

    const filter = {};

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [
        { name: regex },
        { description: regex },
        { subCategory: regex },
        { category: regex },
        { fabricDetails: regex },
      ];
    }

    if (category && category !== 'All') {
      filter.category = category;
    }

    if (size) {
      const sizesArr = size.split(',').map((s) => s.trim()).filter(Boolean);
      if (sizesArr.length) filter.sizes = { $in: sizesArr };
    }

    if (color) {
      filter['colors.name'] = new RegExp(color.trim(), 'i');
    }

    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }

    if (inStock === 'true') {
      filter.stock = { $gt: 0 };
    }

    if (featured === 'true') filter.isFeatured = true;
    if (newArrival === 'true') filter.isNewArrival = true;

    const sortMap = {
      newest: { createdAt: -1 },
      'price-asc': { price: 1 },
      'price-desc': { price: -1 },
      rating: { rating: -1, numReviews: -1 },
    };

    const pageNum = Math.max(1, Number(page) || 1);
    const pageSize = Math.min(60, Math.max(1, Number(limit) || 24));
    const skip = (pageNum - 1) * pageSize;

    const [products, total] = await Promise.all([
      Product.find(filter)
        .sort(sortMap[sort] || sortMap.newest)
        .skip(skip)
        .limit(pageSize),
      Product.countDocuments(filter),
    ]);

    res.set('Cache-Control', 'no-store');
    res.json({
      products,
      pagination: {
        total,
        page: pageNum,
        pages: Math.ceil(total / pageSize),
        limit: pageSize,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const getProductByIdOrSlug = async (req, res, next) => {
  try {
    const { idOrSlug } = req.params;
    const query = mongoose.Types.ObjectId.isValid(idOrSlug)
      ? { _id: idOrSlug }
      : { slug: idOrSlug.toLowerCase() };

    const product = await Product.findOne(query);
    if (!product) {
      return res.status(404).json({ message: 'Garment not found.' });
    }

    const related = await Product.find({
      _id: { $ne: product._id },
      category: product.category,
    })
      .limit(4)
      .sort({ isFeatured: -1, createdAt: -1 });

    res.set('Cache-Control', 'no-store');
    res.json({ product, related });
  } catch (err) {
    next(err);
  }
};

const normalizeSizesPayload = (data) => {
  const normalized = { ...data };

  if (Array.isArray(normalized.sizeInventory) && normalized.sizeInventory.length > 0) {
    const cleaned = normalized.sizeInventory
      .filter((entry) => entry && entry.size && String(entry.size).trim())
      .map((entry) => ({
        size: String(entry.size).trim(),
        stock: Math.max(0, Number(entry.stock) || 0),
      }));

    if (cleaned.length > 0) {
      normalized.sizeInventory = cleaned;
      normalized.sizes = cleaned.map((c) => c.size);
      normalized.stock = cleaned.reduce((sum, c) => sum + c.stock, 0);
      return normalized;
    }
  }

  if (Array.isArray(normalized.sizes) && normalized.sizes.length > 0) {
    const cleanedSizes = normalized.sizes.map((s) => String(s).trim()).filter(Boolean);
    normalized.sizes = cleanedSizes;
    const total = Math.max(0, Number(normalized.stock) || 0);
    const perSize = cleanedSizes.length ? Math.floor(total / cleanedSizes.length) : 0;
    const remainder = cleanedSizes.length ? total % cleanedSizes.length : 0;
    normalized.sizeInventory = cleanedSizes.map((s, idx) => ({
      size: s,
      stock: perSize + (idx < remainder ? 1 : 0),
    }));
  }

  return normalized;
};

export const uploadProductImage = async (req, res, next) => {
  try {
    const { dataUrl, fileName } = req.body;
    if (!dataUrl || typeof dataUrl !== 'string') {
      return res.status(400).json({ message: 'Please select an image file to upload.' });
    }

    const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (!match) {
      return res.status(400).json({ message: 'Invalid image format. Upload JPG, PNG, or WebP.' });
    }

    const mime = match[1].toLowerCase();
    const ext = MIME_TO_EXT[mime];
    if (!ext) {
      return res.status(400).json({ message: 'Unsupported image type. Use JPG, PNG, WebP, or GIF.' });
    }

    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length > 10 * 1024 * 1024) {
      return res.status(400).json({ message: 'Image must be smaller than 10MB.' });
    }

    await fs.mkdir(UPLOADS_DIR, { recursive: true });
    const baseName = (fileName || 'garment')
      .replace(/\.[^.]+$/, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .slice(0, 32);
    const finalName = `${baseName || 'garment'}-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 6)}.${ext}`;

    await fs.writeFile(path.join(UPLOADS_DIR, finalName), buffer);
    res.status(201).json({ url: `/uploads/${finalName}` });
  } catch (err) {
    next(err);
  }
};

export const createProduct = async (req, res, next) => {
  try {
    const data = normalizeSizesPayload(req.body);
    if (!data.slug && data.name) {
      data.slug = `${slugify(data.name)}-${Date.now().toString(36).slice(-4)}`;
    }
    const product = await Product.create(data);
    res.status(201).json({ product });
  } catch (err) {
    next(err);
  }
};

export const updateProduct = async (req, res, next) => {
  try {
    const payload = normalizeSizesPayload(req.body);
    const product = await Product.findByIdAndUpdate(req.params.id, payload, {
      new: true,
      runValidators: true,
    });
    if (!product) return res.status(404).json({ message: 'Garment not found.' });
    res.json({ product });
  } catch (err) {
    next(err);
  }
};

export const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ message: 'Garment not found.' });
    res.json({ message: 'Garment removed from catalog.' });
  } catch (err) {
    next(err);
  }
};

export const addProductReview = async (req, res, next) => {
  try {
    const { rating, comment } = req.body;
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Garment not found.' });

    const alreadyReviewed = product.reviews.some(
      (r) => r.user.toString() === req.user._id.toString()
    );
    if (alreadyReviewed) {
      return res.status(400).json({ message: 'You have already reviewed this garment.' });
    }

    product.reviews.unshift({
      user: req.user._id,
      name: req.user.name,
      rating: Number(rating),
      comment,
    });

    product.numReviews = product.reviews.length;
    product.rating = Number(
      (
        product.reviews.reduce((sum, item) => sum + item.rating, 0) /
        product.reviews.length
      ).toFixed(1)
    );

    await product.save();
    res.status(201).json({ product });
  } catch (err) {
    next(err);
  }
};
