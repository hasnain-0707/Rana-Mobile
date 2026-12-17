import { Router } from 'express';
import {
  createInquiry, listInquiries, updateInquiryStatus, deleteInquiry,
} from '../controllers/inquiryController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();
router.post('/', createInquiry); // public — website contact form
router.get('/', protect, listInquiries); // admin only
router.patch('/:id', protect, updateInquiryStatus);
router.delete('/:id', protect, deleteInquiry);
export default router;
