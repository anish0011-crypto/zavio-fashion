import express from 'express';
import { protect, adminOnly } from '../middleware/auth.js';
import {
  getDashboardAnalytics,
  getCustomers,
  getCoupons,
  createCoupon,
  toggleCoupon,
  deleteCoupon,
  validateCoupon,
} from '../controllers/adminController.js';

const router = express.Router();

router.post('/coupons/validate', validateCoupon);

router.get('/analytics', protect, adminOnly, getDashboardAnalytics);
router.get('/customers', protect, adminOnly, getCustomers);
router.get('/coupons', protect, adminOnly, getCoupons);
router.post('/coupons', protect, adminOnly, createCoupon);
router.put('/coupons/:id/toggle', protect, adminOnly, toggleCoupon);
router.delete('/coupons/:id', protect, adminOnly, deleteCoupon);

export default router;
