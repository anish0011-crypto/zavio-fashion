import mongoose from 'mongoose';

const mediaAssetSchema = new mongoose.Schema(
  {
    fileName: { type: String, default: 'garment.jpg' },
    mimeType: { type: String, required: true },
    sizeBytes: { type: Number, required: true },
    data: { type: Buffer, required: true },
  },
  { timestamps: true }
);

const MediaAsset = mongoose.model('MediaAsset', mediaAssetSchema);
export default MediaAsset;
