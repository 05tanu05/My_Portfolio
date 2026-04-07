import mongoose from 'mongoose';

// Simple key-value store for site settings (e.g. CV URL)
const settingsSchema = new mongoose.Schema({
  key:   { type: String, required: true, unique: true },
  value: { type: String, default: '' }
});

export default mongoose.model('Settings', settingsSchema);
