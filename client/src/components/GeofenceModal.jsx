import { MapPin, Navigation, RefreshCw, ShieldCheck, X, Smartphone, ExternalLink } from 'lucide-react';
import { useGeofence } from '../context/GeofenceContext';

export default function GeofenceModal() {
  const { locationData, hubs, geoStatus, detectLocation, modalOpen, setModalOpen } = useGeofence();

  if (!modalOpen) return null;

  const lat = locationData?.latitude;
  const lng = locationData?.longitude;
  const hasCoords = typeof lat === 'number' && typeof lng === 'number';

  const osmEmbedUrl = hasCoords
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${lng - 0.03}%2C${lat - 0.02}%2C${lng + 0.03}%2C${lat + 0.02}&layer=mapnik&marker=${lat}%2C${lng}`
    : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs">
      <div className="bg-[#FAF8F5] max-w-xl w-full p-6 sm:p-8 shadow-2xl relative max-h-[90vh] overflow-y-auto border border-[#141414]/15">
        <button
          onClick={() => setModalOpen(false)}
          className="absolute top-4 right-4 p-1.5 text-[#141414]/60 hover:text-[#141414]"
          aria-label="Close location tracker"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 text-xs uppercase tracking-[0.22em] text-[#B8925A] font-semibold">
          <Navigation className="w-4 h-4" />
          <span>Live Geofencing &amp; Location Tracker</span>
        </div>
        <h2 className="font-editorial text-3xl text-[#141414] mt-1">
          Where Zavio Fashion Was Opened
        </h2>

        {hasCoords ? (
          <div className="mt-5 space-y-5">
            <div className="bg-white border border-[#141414]/10 p-4 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-5 h-5 text-[#B8925A] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-sm text-[#141414]">
                      {locationData.city}
                      {locationData.state ? `, ${locationData.state}` : ''}
                      {locationData.country ? `, ${locationData.country}` : ''}
                    </p>
                    <p className="text-xs text-[#141414]/65 mt-0.5 leading-relaxed">
                      {locationData.formattedAddress}
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#EDE8E0] text-[11px] uppercase tracking-wider font-medium shrink-0">
                  <Smartphone className="w-3 h-3" />
                  {locationData.deviceType || 'Web'}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-3 border-t border-[#141414]/10 text-xs">
                <div>
                  <p className="text-[#141414]/50 uppercase tracking-wider text-[10px]">Coordinates</p>
                  <p className="font-mono font-medium mt-0.5">
                    {lat.toFixed(4)}, {lng.toFixed(4)}
                  </p>
                </div>
                <div>
                  <p className="text-[#141414]/50 uppercase tracking-wider text-[10px]">Nearest Hub</p>
                  <p className="font-medium mt-0.5">{locationData.distanceKm ?? '—'} km away</p>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <p className="text-[#141414]/50 uppercase tracking-wider text-[10px]">Geofence Status</p>
                  <p
                    className={`font-semibold mt-0.5 ${
                      locationData.insideGeofence ? 'text-emerald-700' : 'text-[#8F6C38]'
                    }`}
                  >
                    {locationData.insideGeofence ? 'Inside Express Zone' : 'Pan-India / Global'}
                  </p>
                </div>
              </div>
            </div>

            {osmEmbedUrl && (
              <div className="border border-[#141414]/15 overflow-hidden bg-[#EDE8E0]">
                <iframe
                  title="Live Opened Location Map"
                  src={osmEmbedUrl}
                  className="w-full h-56 border-0"
                  loading="lazy"
                />
                <div className="px-3 py-2 bg-white flex items-center justify-between text-xs border-t border-[#141414]/10">
                  <span className="text-[#141414]/70">
                    Nearest Hub: <strong>{locationData.nearestHub || 'Zavio Flagship'}</strong>
                  </span>
                  <a
                    href={`https://www.google.com/maps?q=${lat},${lng}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[#8F6C38] hover:underline font-medium"
                  >
                    <span>Open in Maps</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            )}

            {hubs.length > 0 && (
              <div className="space-y-2">
                <p className="text-[11px] uppercase tracking-[0.18em] text-[#141414]/60 font-semibold">
                  Zavio Express Geofence Hubs (50 km radius)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {hubs.map((h) => (
                    <div
                      key={h.name}
                      className="bg-white border border-[#141414]/10 px-3 py-2 flex items-center gap-2"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-[#B8925A] shrink-0" />
                      <span className="truncate">{h.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="mt-5 bg-white border border-[#141414]/10 p-6 text-center space-y-3">
            <MapPin className="w-8 h-8 mx-auto text-[#B8925A]" />
            <p className="text-sm text-[#141414]/80">
              {geoStatus === 'detecting'
                ? 'Detecting live GPS coordinates on this device...'
                : 'Location permission was blocked or unavailable. Tap below to enable live GPS geofencing.'}
            </p>
          </div>
        )}

        <div className="mt-5 flex justify-end gap-3">
          <button
            type="button"
            onClick={detectLocation}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#141414] hover:bg-[#B8925A] text-[#FAF8F5] hover:text-[#141414] text-xs uppercase tracking-[0.16em] font-semibold transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh Live Location</span>
          </button>
        </div>
      </div>
    </div>
  );
}
