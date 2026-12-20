import GeoVisit from '../models/GeoVisit.js';

export const ZAVIO_GEOFENCE_HUBS = [
  { name: 'Zavio Fashion HQ (Demni Road, Dadra)', lat: 20.3125, lng: 72.9715, radiusKm: 50 },
  { name: 'Mumbai Flagship Atelier (Kemps Corner)', lat: 18.965, lng: 72.805, radiusKm: 50 },
  { name: 'Delhi NCR Boutique (Mehrauli)', lat: 28.5245, lng: 77.1855, radiusKm: 50 },
  { name: 'Bengaluru Studio (Indiranagar)', lat: 12.9784, lng: 77.6408, radiusKm: 50 },
  { name: 'Jaipur Heritage Loom House', lat: 26.9124, lng: 75.7873, radiusKm: 50 },
];

const toRad = (deg) => (deg * Math.PI) / 180;

export const haversineKm = (lat1, lon1, lat2, lon2) => {
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

export const evaluateGeofence = (latitude, longitude) => {
  let nearestHub = ZAVIO_GEOFENCE_HUBS[0];
  let minDistance = Infinity;

  for (const hub of ZAVIO_GEOFENCE_HUBS) {
    const dist = haversineKm(latitude, longitude, hub.lat, hub.lng);
    if (dist < minDistance) {
      minDistance = dist;
      nearestHub = hub;
    }
  }

  const distanceKm = Number(minDistance.toFixed(1));
  const insideGeofence = distanceKm <= nearestHub.radiusKm;

  return {
    nearestHub: nearestHub.name,
    distanceKm,
    insideGeofence,
    geofenceRadiusKm: nearestHub.radiusKm,
  };
};

export const trackGeoVisit = async (req, res, next) => {
  try {
    const {
      latitude,
      longitude,
      accuracyMeters,
      city,
      state,
      country,
      formattedAddress,
      deviceType,
      pagePath,
    } = req.body;

    if (typeof latitude !== 'number' || typeof longitude !== 'number') {
      return res.status(400).json({ message: 'Valid latitude and longitude are required.' });
    }

    const fence = evaluateGeofence(latitude, longitude);

    const visit = await GeoVisit.create({
      user: req.user ? req.user._id : null,
      visitorEmail: req.user?.email || '',
      latitude,
      longitude,
      accuracyMeters: accuracyMeters ?? null,
      city: city || 'Detected Location',
      state: state || '',
      country: country || '',
      formattedAddress: formattedAddress || `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`,
      ...fence,
      deviceType: deviceType || 'Web',
      userAgent: req.headers['user-agent'] || '',
      pagePath: pagePath || '/',
    });

    res.status(201).json({ visit, hubs: ZAVIO_GEOFENCE_HUBS });
  } catch (err) {
    next(err);
  }
};

export const getGeoVisits = async (_req, res, next) => {
  try {
    const visits = await GeoVisit.find()
      .sort({ createdAt: -1 })
      .limit(100)
      .populate('user', 'name email');

    res.json({ visits, hubs: ZAVIO_GEOFENCE_HUBS });
  } catch (err) {
    next(err);
  }
};
