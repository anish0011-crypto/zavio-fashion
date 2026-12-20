import express from 'express';
import { optionalAuth } from '../middleware/auth.js';
import {
  getMyNotifications,
  markNotificationsRead,
  streamNotifications,
} from '../controllers/notificationController.js';

const router = express.Router();

router.get('/', optionalAuth, getMyNotifications);
router.put('/read', optionalAuth, markNotificationsRead);
router.get('/stream', streamNotifications);

export default router;
