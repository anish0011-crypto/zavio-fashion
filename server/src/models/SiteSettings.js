import mongoose from 'mongoose';

const categoryCardSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    subtitle: { type: String, default: '' },
    image: { type: String, required: true },
    to: { type: String, default: '/shop' },
  },
  { _id: false }
);

const siteSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'default',
      unique: true,
    },
    brandName: { type: String, default: 'ZAVIO' },
    brandSubName: { type: String, default: 'Fashion' },
    tagline: { type: String, default: 'Contemporary Apparel & Lifestyle' },
    announcementText: {
      type: String,
      default: 'Complimentary Express Shipping Above ₹2,999',
    },
    announcementCode: { type: String, default: 'Code: ZAVIO10' },
    heroImage: { type: String, default: '/images/lookbook-silk.jpg' },
    heroTitleLine1: { type: String, default: 'Quiet Luxury,' },
    heroTitleHighlight: { type: String, default: 'Everyday Elegance.' },
    heroDescription: {
      type: String,
      default:
        'Zavio Fashion crafts contemporary apparel and curated collections designed for comfort, quality, and effortless modern expression.',
    },
    lookbookImage: { type: String, default: '/images/prod-ivory-dress.jpg' },
    lookbookEyebrow: { type: String, default: 'Zavio Fashion Atelier' },
    lookbookTitle1: { type: String, default: 'Curated Comfort,' },
    lookbookTitleHighlight: { type: String, default: 'Timeless Sophistication.' },
    lookbookDescription: {
      type: String,
      default:
        'From everyday casual essentials and tailored workwear to festive heritage silhouettes and evening dresses, every Zavio garment blends modern style with enduring quality.',
    },
    categories: {
      type: [categoryCardSchema],
      default: [
        {
          name: 'Women',
          subtitle: 'Silk Drapes & Co-ords',
          image: '/images/cat-women.jpg',
          to: '/shop?category=Women',
        },
        {
          name: 'Men',
          subtitle: 'Belgian Linen & Tailoring',
          image: '/images/cat-men.jpg',
          to: '/shop?category=Men',
        },
        {
          name: 'Ethnic & Festive',
          subtitle: 'Handwoven Heritage',
          image: '/images/cat-ethnic.jpg',
          to: '/shop?category=Ethnic+%26+Festive',
        },
        {
          name: 'Outerwear',
          subtitle: 'Wool & Cashmere Coats',
          image: '/images/cat-outerwear.jpg',
          to: '/shop?category=Outerwear',
        },
      ],
    },
    contact: {
      phone: { type: String, default: '+91 95588 47667' },
      email: { type: String, default: 'Sales@zaviofashion.com' },
      address: {
        type: String,
        default:
          'Gala No 14, Parshawnath Complex, Demni Road, Dadra, Dadra and Nagar Haveli and Daman and Diu, India',
      },
      hours: { type: String, default: 'Monday – Sunday: 8:00 AM – 7:00 PM' },
      instagram: { type: String, default: '' },
      whatsapp: { type: String, default: '+91 95588 47667' },
      mapsUrl: { type: String, default: 'https://share.google/wRNax18MJysUghXyw' },
    },
    footerAbout: {
      type: String,
      default:
        'Zavio Fashion is a contemporary apparel and lifestyle destination crafted for modern wardrobes — blending curated elegance, everyday comfort, and lasting quality.',
    },
  },
  { timestamps: true }
);

const SiteSettings = mongoose.model('SiteSettings', siteSettingsSchema);
export default SiteSettings;
