import mongoose from 'mongoose';

const contactSchema = new mongoose.Schema({
  name:      { type: String, required: true, trim: true, maxlength: 100 },
  email:     { type: String, required: true, trim: true },
  subject:   { type: String, trim: true, default: 'Portfolio Inquiry' },
  message:   { type: String, required: true, trim: true, maxlength: 2000 },
  read:      { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

export default mongoose.model('Contact', contactSchema);
