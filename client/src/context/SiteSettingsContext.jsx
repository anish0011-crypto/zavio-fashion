import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const DEFAULT_SETTINGS = {
  brandName: 'ZAVIO',
  brandSubName: 'Fashion',
  tagline: 'Contemporary Apparel & Lifestyle',
  announcementText: 'Complimentary Express Shipping Above ₹2,999',
  announcementCode: 'Code: ZAVIO10',
  heroImage: '/images/lookbook-silk.jpg',
  heroTitleLine1: 'Quiet Luxury,',
  heroTitleHighlight: 'Everyday Elegance.',
  heroDescription:
    'Zavio Fashion crafts contemporary apparel and curated collections designed for comfort, quality, and effortless modern expression.',
  lookbookImage: '/images/prod-ivory-dress.jpg',
  lookbookEyebrow: 'Zavio Fashion Atelier',
  lookbookTitle1: 'Curated Comfort,',
  lookbookTitleHighlight: 'Timeless Sophistication.',
  lookbookDescription:
    'From everyday casual essentials and tailored workwear to festive heritage silhouettes and evening dresses, every Zavio garment blends modern style with enduring quality.',
  categories: [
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
  contact: {
    phone: '+91 95588 47667',
    email: 'Sales@zaviofashion.com',
    address:
      'Gala No 14, Parshawnath Complex, Demni Road, Dadra, Dadra and Nagar Haveli and Daman and Diu, India',
    hours: 'Monday – Sunday: 8:00 AM – 7:00 PM',
    instagram: '',
    whatsapp: '+91 95588 47667',
    mapsUrl: 'https://share.google/wRNax18MJysUghXyw',
  },
  footerAbout:
    'Zavio Fashion is a contemporary apparel and lifestyle destination crafted for modern wardrobes — blending curated elegance, everyday comfort, and lasting quality.',
};

const SiteSettingsContext = createContext(null);

export const SiteSettingsProvider = ({ children }) => {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);

  const loadSettings = useCallback(async () => {
    try {
      const { data } = await api.get('/site-settings');
      if (data?.settings) {
        setSettings((prev) => ({
          ...prev,
          ...data.settings,
          contact: { ...prev.contact, ...(data.settings.contact || {}) },
          categories:
            Array.isArray(data.settings.categories) && data.settings.categories.length > 0
              ? data.settings.categories
              : prev.categories,
        }));
      }
    } catch {
      // Keep default settings if offline
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  useEffect(() => {
    const onSync = () => loadSettings();
    window.addEventListener('zavio-settings-updated', onSync);
    window.addEventListener('storage', onSync);
    let bc;
    if (typeof BroadcastChannel !== 'undefined') {
      bc = new BroadcastChannel('zavio_catalog_channel');
      bc.onmessage = (e) => {
        if (e.data?.type === 'SETTINGS_UPDATED') loadSettings();
      };
    }
    return () => {
      window.removeEventListener('zavio-settings-updated', onSync);
      window.removeEventListener('storage', onSync);
      bc?.close();
    };
  }, [loadSettings]);

  const broadcastSettingsUpdate = (nextSettings) => {
    if (nextSettings) setSettings(nextSettings);
    window.dispatchEvent(new Event('zavio-settings-updated'));
    try {
      localStorage.setItem('zavio_settings_sync', String(Date.now()));
      if (typeof BroadcastChannel !== 'undefined') {
        const bc = new BroadcastChannel('zavio_catalog_channel');
        bc.postMessage({ type: 'SETTINGS_UPDATED', at: Date.now() });
        bc.close();
      }
    } catch {
      // Ignore
    }
  };

  return (
    <SiteSettingsContext.Provider
      value={{
        settings,
        setSettings,
        reloadSettings: loadSettings,
        broadcastSettingsUpdate,
      }}
    >
      {children}
    </SiteSettingsContext.Provider>
  );
};

export const useSiteSettings = () => useContext(SiteSettingsContext);
