import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles, MapPin, Phone, Mail, Clock, ExternalLink } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { useSiteSettings } from '../context/SiteSettingsContext';

export default function Footer() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { showToast } = useToast();
  const { settings } = useSiteSettings();

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      const { data } = await api.post('/newsletter/subscribe', { email });
      showToast(data.message);
      setEmail('');
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not subscribe right now', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const contact = settings.contact || {};

  return (
    <footer className="bg-[#141414] text-[#FAF8F5] pt-16 pb-10 border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-14 border-b border-white/10">
          {/* Brand & Boutique Contact Column */}
          <div className="lg:col-span-4 space-y-4">
            <div>
              <p className="font-editorial text-3xl tracking-[0.22em] font-semibold">
                {settings.brandName}
              </p>
              <p className="text-[10px] tracking-[0.38em] uppercase text-[#B8925A]">
                {settings.tagline}
              </p>
            </div>
            <p className="text-sm text-[#FAF8F5]/70 leading-relaxed max-w-sm">
              {settings.footerAbout}
            </p>

            <div className="space-y-2 pt-1 text-xs text-[#FAF8F5]/75">
              {contact.address && (
                <p className="flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-[#B8925A] shrink-0 mt-0.5" />
                  <span>{contact.address}</span>
                </p>
              )}
              {contact.phone && (
                <p className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-[#B8925A] shrink-0" />
                  <span>{contact.phone}</span>
                </p>
              )}
              {contact.email && (
                <p className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-[#B8925A] shrink-0" />
                  <span>{contact.email}</span>
                </p>
              )}
              {contact.hours && (
                <p className="flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-[#B8925A] shrink-0" />
                  <span>{contact.hours}</span>
                </p>
              )}
              {contact.mapsUrl && (
                <a
                  href={contact.mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-[#E5C999] hover:underline pt-1"
                >
                  <span>Locate Store on Google Maps</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>

          {/* Collections */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-xs uppercase tracking-[0.2em] text-[#B8925A] font-semibold">
              Collections
            </h4>
            <ul className="space-y-2.5 text-sm text-[#FAF8F5]/75">
              <li>
                <Link to="/shop?newArrival=true" className="hover:text-white transition-colors">
                  New Season
                </Link>
              </li>
              <li>
                <Link to="/shop?category=Women" className="hover:text-white transition-colors">
                  Women&apos;s Atelier
                </Link>
              </li>
              <li>
                <Link to="/shop?category=Men" className="hover:text-white transition-colors">
                  Men&apos;s Tailoring
                </Link>
              </li>
              <li>
                <Link
                  to="/shop?category=Ethnic+%26+Festive"
                  className="hover:text-white transition-colors"
                >
                  Ethnic &amp; Festive
                </Link>
              </li>
              <li>
                <Link to="/shop?category=Outerwear" className="hover:text-white transition-colors">
                  Luxury Outerwear
                </Link>
              </li>
            </ul>
          </div>

          {/* Client Care */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-xs uppercase tracking-[0.2em] text-[#B8925A] font-semibold">
              Client Care
            </h4>
            <ul className="space-y-2.5 text-sm text-[#FAF8F5]/75">
              <li>
                <Link to="/track-order" className="hover:text-white transition-colors">
                  Order Tracking
                </Link>
              </li>
              <li>
                <Link to="/shop" className="hover:text-white transition-colors">
                  Fabric &amp; Garment Care
                </Link>
              </li>
              <li>
                <Link to="/checkout" className="hover:text-white transition-colors">
                  Shipping &amp; Returns
                </Link>
              </li>
              <li>
                <Link to="/auth" className="hover:text-white transition-colors">
                  Zavio Privé Account
                </Link>
              </li>
            </ul>
          </div>

          {/* Newsletter */}
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[#B8925A] font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Join Zavio Privé</span>
            </div>
            <p className="text-sm text-[#FAF8F5]/70">
              Receive private access to capsule drops, atelier previews, and 10% off your first
              ensemble with <span className="text-white font-medium">ZAVIO10</span>.
            </p>
            <form onSubmit={handleSubscribe} className="flex gap-2 w-full min-w-0">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                className="flex-1 min-w-0 w-full bg-white/5 border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-[#B8925A]"
              />
              <button
                type="submit"
                disabled={submitting}
                className="bg-[#B8925A] hover:bg-[#a6804b] text-[#141414] px-4 py-2.5 text-xs uppercase tracking-[0.16em] font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-60 shrink-0"
              >
                <span>Join</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#FAF8F5]/50">
          <p>
            © {new Date().getFullYear()} {settings.brandName} {settings.brandSubName}. All rights
            reserved.
          </p>
          <p className="tracking-wider uppercase text-[11px]">Developed by AnchaTech</p>
        </div>
      </div>
    </footer>
  );
}
