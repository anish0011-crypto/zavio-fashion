import jwt from 'jsonwebtoken';
import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { registerSseClient } from '../services/notificationService.js';

export const getMyNotifications = async (req, res, next) => {
  try {
    const emailParam = (req.query.email || '').trim().toLowerCase();
    const filter = req.user
      ? { $or: [{ user: req.user._id }, { recipientEmail: req.user.email }] }
      : emailParam
      ? { recipientEmail: emailParam }
      : null;

    if (!filter) {
      return res.json({ notifications: [], unreadCount: 0 });
    }

    const notifications = await Notification.find(filter).sort({ createdAt: -1 }).limit(30);
    const unreadCount = notifications.filter((n) => !n.isRead).length;
    res.json({ notifications, unreadCount });
  } catch (err) {
    next(err);
  }
};

export const markNotificationsRead = async (req, res, next) => {
  try {
    const emailParam = (req.body.email || '').trim().toLowerCase();
    const filter = req.user
      ? { $or: [{ user: req.user._id }, { recipientEmail: req.user.email }] }
      : emailParam
      ? { recipientEmail: emailParam }
      : null;

    if (filter) {
      await Notification.updateMany(filter, { $set: { isRead: true } });
    }
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};

export const streamNotifications = async (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  let userId = '';
  let email = (req.query.email || '').trim().toLowerCase();

  const token = req.query.token;
  if (token) {
    try {
      const secret = process.env.JWT_SECRET || 'zavio_fashion_dev_secret_2026';
      const decoded = jwt.verify(token, secret);
      const user = await User.findById(decoded.id).select('_id email');
      if (user) {
        userId = user._id.toString();
        email = user.email;
      }
    } catch {
      // Ignore invalid token for SSE guest fallback
    }
  }

  const cleanup = registerSseClient(res, { userId, email });
  res.write(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);

  const keepAlive = setInterval(() => {
    res.write(': keep-alive\n\n');
  }, 25000);

  req.on('close', () => {
    clearInterval(keepAlive);
    cleanup();
  });
};
