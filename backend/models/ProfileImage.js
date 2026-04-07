import mongoose from 'mongoose';

const profileImageSchema = new mongoose.Schema({
  data:        { type: Buffer, required: true },
  contentType: { type: String, required: true },
  uploadedAt:  { type: Date, default: Date.now }
});

export default mongoose.model('ProfileImage', profileImageSchema);
