import express from 'express';
import { protect, adminOnly } from '../middleware/auth.js';
import { getSiteSettings, updateSiteSettings } from '../controllers/siteSettingsController.js';

const router = express.Router();

router.get('/', getSiteSettings);
router.put('/', protect, adminOnly, updateSiteSettings);

export default router;
