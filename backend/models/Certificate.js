import mongoose from 'mongoose';

const certificateSchema = new mongoose.Schema({
  title:       { type: String, required: true, trim: true },
  issuer:      { type: String, required: true, trim: true },
  issueDate:   { type: String, trim: true, default: '' },
  verifyUrl:   { type: String, trim: true, default: '' },
  imageUrl:    { type: String, trim: true, default: '' },
  createdAt:   { type: Date, default: Date.now }
});

export default mongoose.model('Certificate', certificateSchema);
