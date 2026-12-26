import express from 'express';
import mongoose from 'mongoose';
import MediaAsset from '../models/MediaAsset.js';

const router = express.Router();

router.get('/:id', async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Media not found.' });
    }
    const asset = await MediaAsset.findById(req.params.id);
    if (!asset) {
      return res.status(404).json({ message: 'Media not found.' });
    }
    res.set('Content-Type', asset.mimeType);
    res.set('Cache-Control', 'public, max-age=31536000, immutable');
    res.send(asset.data);
  } catch (err) {
    next(err);
  }
});

export default router;
