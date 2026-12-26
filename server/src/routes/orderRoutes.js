import express from 'express';
import {
  createOrder,
  trackPublicOrder,
  getMyOrders,
  getAllOrders,
  acceptOrder,
  rejectOrder,
  cancelOrder,
  updateOrderStatus,
  requestOrderReturn,
  resolveOrderReturn,
} from '../controllers/orderController.js';
import { protect, optionalAuth, adminOnly } from '../middleware/auth.js';

const router = express.Router();

router.post('/', optionalAuth, createOrder);
router.get('/track', trackPublicOrder);
router.get('/my-orders', protect, getMyOrders);
router.get('/', protect, adminOnly, getAllOrders);
router.put('/:id/accept', protect, adminOnly, acceptOrder);
router.put('/:id/reject', protect, adminOnly, rejectOrder);
router.put('/:id/cancel', optionalAuth, cancelOrder);
router.put('/:id/status', protect, adminOnly, updateOrderStatus);
router.put('/:id/return', protect, requestOrderReturn);
router.put('/:id/return/resolve', protect, adminOnly, resolveOrderReturn);

export default router;
