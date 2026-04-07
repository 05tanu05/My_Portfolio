import mongoose from 'mongoose';

const workExperienceSchema = new mongoose.Schema({
  role:        { type: String, required: true, trim: true },
  company:     { type: String, required: true, trim: true },
  type:        { type: String, trim: true, default: '' },   // Full-time, Internship, etc.
  location:    { type: String, trim: true, default: '' },
  startDate:   { type: String, trim: true, default: '' },
  endDate:     { type: String, trim: true, default: '' },   // empty = Present
  description: { type: String, trim: true, default: '' },
  logoUrl:     { type: String, trim: true, default: '' },
  createdAt:   { type: Date, default: Date.now }
});

export default mongoose.model('WorkExperience', workExperienceSchema);
