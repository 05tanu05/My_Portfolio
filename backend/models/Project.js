import mongoose from 'mongoose';

const projectSchema = new mongoose.Schema({
  title:       { type: String, required: true, trim: true, maxlength: 100 },
  description: { type: String, required: true, trim: true, maxlength: 600 },
  tags:        [{ type: String, trim: true }],
  githubUrl:   { type: String, trim: true, default: '' },
  liveUrl:     { type: String, trim: true, default: '' },
  imageUrl:    { type: String, trim: true, default: '' },
  category: {
    type: String,
    enum: ['web', 'backend', 'fullstack', 'mobile', 'other'],
    default: 'other'
  },
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model('Project', projectSchema);
