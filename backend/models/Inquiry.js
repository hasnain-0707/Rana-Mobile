import mongoose from 'mongoose';

/* Customer inquiry / order request sent from the website contact form */
const inquirySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  phone: { type: String, trim: true, maxlength: 30, default: '' },
  product: { type: String, trim: true, maxlength: 160, default: '' },
  message: { type: String, trim: true, maxlength: 1000, default: '' },
  status: { type: String, enum: ['new', 'contacted', 'done'], default: 'new', index: true },
}, { timestamps: true });

export default mongoose.model('Inquiry', inquirySchema);
