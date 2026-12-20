import Notification from '../models/Notification.js';

// Active SSE subscriber connections keyed by email/userId
const sseClients = new Set();

export const registerSseClient = (res, identity) => {
  const client = { res, email: identity.email?.toLowerCase() || '', userId: identity.userId || '' };
  sseClients.add(client);
  return () => sseClients.delete(client);
};

const pushSseEvent = (notification) => {
  const payload = `data: ${JSON.stringify(notification)}\n\n`;
  for (const client of sseClients) {
    const emailMatch =
      notification.recipientEmail && client.email === notification.recipientEmail.toLowerCase();
    const userMatch =
      notification.user && client.userId && client.userId === notification.user.toString();
    if (emailMatch || userMatch) {
      try {
        client.res.write(payload);
      } catch {
        sseClients.delete(client);
      }
    }
  }
};

/**
 * Dispatches Email (SMTP if configured) + Phone SMS (Twilio if configured) + Instant In-App SSE Notification.
 */
export const dispatchOrderNotification = async ({ order, type, title, message }) => {
  const email = order.customerEmail;
  const phone = order.shippingAddress?.phone || '';

  let emailMode = 'Simulated Gateway (Logged)';
  let smsMode = 'Simulated SMS Gateway (Logged)';

  // Optional real SMTP Email dispatch if configured in environment
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS && email) {
    try {
      const nodemailer = await import('nodemailer');
      const transporter = nodemailer.default.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });
      await transporter.sendMail({
        from: process.env.SMTP_FROM || `"Zavio Fashion" <${process.env.SMTP_USER}>`,
        to: email,
        subject: title,
        text: message,
      });
      emailMode = 'SMTP Dispatched';
    } catch (err) {
      console.warn(`SMTP send skipped (${err.message})`);
    }
  }

  // Optional real Twilio SMS dispatch if configured in environment
  if (
    process.env.TWILIO_ACCOUNT_SID &&
    process.env.TWILIO_AUTH_TOKEN &&
    process.env.TWILIO_PHONE &&
    phone
  ) {
    try {
      const auth = Buffer.from(
        `${process.env.TWILIO_ACCOUNT_SID}:${process.env.TWILIO_AUTH_TOKEN}`
      ).toString('base64');
      const body = new URLSearchParams({
        To: phone,
        From: process.env.TWILIO_PHONE,
        Body: `${title}: ${message}`,
      });
      const resp = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${process.env.TWILIO_ACCOUNT_SID}/Messages.json`,
        {
          method: 'POST',
          headers: {
            Authorization: `Basic ${auth}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body,
        }
      );
      if (resp.ok) smsMode = 'Twilio SMS Dispatched';
    } catch (err) {
      console.warn(`Twilio SMS skipped (${err.message})`);
    }
  }

  // Record channel logs inside the Order document
  const logEntries = [];
  if (email) {
    logEntries.push({
      channel: 'Email',
      recipient: email,
      message,
      deliveryMode: emailMode,
      sentAt: new Date(),
    });
  }
  if (phone) {
    logEntries.push({
      channel: 'Phone SMS',
      recipient: phone,
      message,
      deliveryMode: smsMode,
      sentAt: new Date(),
    });
  }

  if (logEntries.length > 0) {
    order.notifications.push(...logEntries);
  }

  const notification = await Notification.create({
    user: order.user || null,
    order: order._id,
    orderNumber: order.orderNumber,
    recipientEmail: email,
    recipientPhone: phone,
    title,
    message,
    type,
    channelsDispatched: {
      email: Boolean(email),
      sms: Boolean(phone),
      inApp: true,
    },
  });

  console.log(
    `[Zavio Notify] ${type} | Order ${order.orderNumber} -> Email: ${email} (${emailMode}) | Phone: ${phone} (${smsMode})`
  );

  // Real-time push to active client browser/mobile session
  pushSseEvent(notification);

  return { notification, logEntries };
};
