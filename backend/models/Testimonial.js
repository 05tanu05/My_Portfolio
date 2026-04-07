import mongoose from 'mongoose';

const testimonialSchema = new mongoose.Schema({
  name:      { type: String, required: true, trim: true },
  role:      { type: String, trim: true, default: '' },
  message:   { type: String, required: true, trim: true },
  photoUrl:  { type: String, trim: true, default: '' },
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model('Testimonial', testimonialSchema);
