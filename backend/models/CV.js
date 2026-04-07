import mongoose from 'mongoose';

const cvSchema = new mongoose.Schema({
  data:        { type: Buffer, required: true },
  contentType: { type: String, default: 'application/pdf' },
  filename:    { type: String, default: 'Tanisha_Chordia_CV.pdf' },
  uploadedAt:  { type: Date, default: Date.now }
});

export default mongoose.model('CV', cvSchema);
