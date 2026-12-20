import Subscriber from '../models/Subscriber.js';

export const subscribeNewsletter = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ message: 'Please enter your email address.' });
    }

    const existing = await Subscriber.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.json({ message: 'You are already part of the Zavio Privé circle.' });
    }

    await Subscriber.create({ email });
    res.status(201).json({
      message: 'Welcome to Zavio Privé! Use code ZAVIO10 for 10% off your first order.',
    });
  } catch (err) {
    next(err);
  }
};
