import express from 'express';
import { optionalAuth, protect, adminOnly } from '../middleware/auth.js';
import { trackGeoVisit, getGeoVisits } from '../controllers/geoController.js';

const router = express.Router();

router.post('/track', optionalAuth, trackGeoVisit);
router.get('/visits', protect, adminOnly, getGeoVisits);

export default router;
