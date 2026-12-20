import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const GeofenceContext = createContext(null);

const detectDeviceType = () => {
  if (typeof navigator === 'undefined') return 'Web';
  const ua = navigator.userAgent || '';
  if (/Mobi|Android|iPhone|iPad|iPod/i.test(ua)) return 'Mobile';
  return 'Desktop';
};

export const GeofenceProvider = ({ children }) => {
  const [locationData, setLocationData] = useState(() => {
    try {
      const saved = sessionStorage.getItem('zavio_geo');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [hubs, setHubs] = useState([]);
  const [geoStatus, setGeoStatus] = useState('detecting'); // detecting | active | denied | error
  const [modalOpen, setModalOpen] = useState(false);

  const reverseGeocode = async (lat, lng) => {
    try {
      const resp = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`,
        { headers: { Accept: 'application/json' } }
      );
      if (!resp.ok) throw new Error('Reverse geocode failed');
      const data = await resp.json();
      const addr = data.address || {};
      const city =
        addr.city || addr.town || addr.village || addr.suburb || addr.county || 'Detected Area';
      const state = addr.state || '';
      const country = addr.country || '';
      return {
        city,
        state,
        country,
        formattedAddress: data.display_name || `${city}, ${state}, ${country}`,
      };
    } catch {
      return {
        city: 'Live GPS Coordinates',
        state: '',
        country: '',
        formattedAddress: `${lat.toFixed(4)}° N, ${lng.toFixed(4)}° E`,
      };
    }
  };

  const recordLocationToServer = useCallback(async (coordsPayload) => {
    try {
      const { data } = await api.post('/geo/track', {
        ...coordsPayload,
        deviceType: detectDeviceType(),
        pagePath: window.location.pathname,
      });
      const merged = {
        ...coordsPayload,
        nearestHub: data.visit.nearestHub,
        distanceKm: data.visit.distanceKm,
        insideGeofence: data.visit.insideGeofence,
        geofenceRadiusKm: data.visit.geofenceRadiusKm,
        deviceType: data.visit.deviceType,
        trackedAt: data.visit.createdAt,
      };
      setLocationData(merged);
      setHubs(data.hubs || []);
      sessionStorage.setItem('zavio_geo', JSON.stringify(merged));
      setGeoStatus('active');
    } catch {
      setLocationData(coordsPayload);
      setGeoStatus('active');
    }
  }, []);

  const fallbackIpLocation = useCallback(async () => {
    try {
      const resp = await fetch('https://ipapi.co/json/');
      if (!resp.ok) throw new Error('IP lookup failed');
      const ip = await resp.json();
      if (typeof ip.latitude === 'number' && typeof ip.longitude === 'number') {
        await recordLocationToServer({
          latitude: ip.latitude,
          longitude: ip.longitude,
          accuracyMeters: 5000,
          city: ip.city || 'Detected City',
          state: ip.region || '',
          country: ip.country_name || '',
          formattedAddress: `${ip.city || ''}, ${ip.region || ''}, ${ip.country_name || ''} (IP Approx.)`,
        });
        return true;
      }
    } catch {
      // Ignore IP fallback error
    }
    return false;
  }, [recordLocationToServer]);

  const detectLocation = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoStatus('denied');
      fallbackIpLocation();
      return;
    }

    setGeoStatus('detecting');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude, accuracy } = pos.coords;
        const place = await reverseGeocode(latitude, longitude);
        await recordLocationToServer({
          latitude,
          longitude,
          accuracyMeters: Math.round(accuracy || 0),
          ...place,
        });
      },
      async () => {
        setGeoStatus('denied');
        await fallbackIpLocation();
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }, [fallbackIpLocation, recordLocationToServer]);

  useEffect(() => {
    detectLocation();
  }, [detectLocation]);

  return (
    <GeofenceContext.Provider
      value={{
        locationData,
        hubs,
        geoStatus,
        detectLocation,
        modalOpen,
        setModalOpen,
      }}
    >
      {children}
    </GeofenceContext.Provider>
  );
};

export const useGeofence = () => useContext(GeofenceContext);
