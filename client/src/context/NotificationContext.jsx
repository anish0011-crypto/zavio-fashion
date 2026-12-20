import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api, { API_ORIGIN } from '../services/api';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const NotificationContext = createContext(null);

export const NotificationProvider = ({ children }) => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [guestEmail, setGuestEmail] = useState(() => localStorage.getItem('zavio_guest_email') || '');
  const [liveAlert, setLiveAlert] = useState(null);

  const trackGuestEmail = useCallback((email) => {
    if (!email) return;
    const clean = email.trim().toLowerCase();
    localStorage.setItem('zavio_guest_email', clean);
    setGuestEmail(clean);
  }, []);

  const fetchNotifications = useCallback(async () => {
    const email = user?.email || guestEmail;
    if (!user && !email) return;
    try {
      const { data } = await api.get('/notifications', {
        params: !user && email ? { email } : {},
      });
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // Ignore fetch failure
    }
  }, [user, guestEmail]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  // Real-time Server-Sent Events stream for instant Phone/Email dispatch alerts
  useEffect(() => {
    const token = localStorage.getItem('zavio_token');
    const email = user?.email || guestEmail;
    if (!token && !email) return;

    const params = new URLSearchParams();
    if (token) params.set('token', token);
    if (email) params.set('email', email);

    const es = new EventSource(`${API_ORIGIN}/api/notifications/stream?${params.toString()}`);

    es.onmessage = (event) => {
      try {
        const notif = JSON.parse(event.data);
        if (!notif || !notif.title) return;

        setNotifications((prev) => [notif, ...prev]);
        setUnreadCount((c) => c + 1);
        setLiveAlert(notif);

        showToast(`${notif.title}: ${notif.message}`);

        if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
          new Notification(notif.title, { body: notif.message });
        }
      } catch {
        // Ignore heartbeat or malformed event
      }
    };

    return () => es.close();
  }, [user, guestEmail, showToast]);

  const markAllRead = async () => {
    const email = user?.email || guestEmail;
    try {
      await api.put('/notifications/read', !user && email ? { email } : {});
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // Ignore
    }
  };

  const requestPushPermission = () => {
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }
  };

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        liveAlert,
        dismissLiveAlert: () => setLiveAlert(null),
        markAllRead,
        fetchNotifications,
        trackGuestEmail,
        requestPushPermission,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => useContext(NotificationContext);
