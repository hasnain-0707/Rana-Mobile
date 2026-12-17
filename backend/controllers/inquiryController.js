import Inquiry from '../models/Inquiry.js';

export async function createInquiry(req, res) {
  const { name, phone, product, message } = req.body || {};
  if (!name || !String(name).trim()) {
    return res.status(400).json({ message: 'Name is required' });
  }
  const inquiry = await Inquiry.create({
    name: String(name).trim(),
    phone: String(phone || '').trim(),
    product: String(product || '').trim(),
    message: String(message || '').trim(),
  });
  res.status(201).json({ message: 'Inquiry received', id: inquiry._id });
}

export async function listInquiries(req, res) {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  const inquiries = await Inquiry.find(filter).sort({ createdAt: -1 }).limit(200);
  res.json(inquiries);
}

export async function updateInquiryStatus(req, res) {
  const { status } = req.body || {};
  if (!['new', 'contacted', 'done'].includes(status)) {
    return res.status(400).json({ message: 'Invalid status' });
  }
  const inquiry = await Inquiry.findByIdAndUpdate(req.params.id, { status }, { new: true });
  if (!inquiry) return res.status(404).json({ message: 'Inquiry not found' });
  res.json(inquiry);
}

export async function deleteInquiry(req, res) {
  const inquiry = await Inquiry.findByIdAndDelete(req.params.id);
  if (!inquiry) return res.status(404).json({ message: 'Inquiry not found' });
  res.json({ message: 'Inquiry deleted' });
}
