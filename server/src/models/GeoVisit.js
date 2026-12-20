import mongoose from 'mongoose';

const geoVisitSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    visitorEmail: { type: String, default: '' },
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    accuracyMeters: { type: Number, default: null },
    city: { type: String, default: 'Unknown City' },
    state: { type: String, default: '' },
    country: { type: String, default: '' },
    formattedAddress: { type: String, default: '' },
    nearestHub: { type: String, default: '' },
    distanceKm: { type: Number, default: null },
    insideGeofence: { type: Boolean, default: false },
    geofenceRadiusKm: { type: Number, default: 50 },
    deviceType: { type: String, default: 'Mobile' },
    userAgent: { type: String, default: '' },
    pagePath: { type: String, default: '/' },
  },
  { timestamps: true }
);

const GeoVisit = mongoose.model('GeoVisit', geoVisitSchema);
export default GeoVisit;
