import { Router } from 'express';
import Testimonial from '../models/Testimonial.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = Router();

/* GET /api/testimonials — public */
router.get('/', async (req, res) => {
  try {
    const testimonials = await Testimonial.find().sort({ createdAt: -1 });
    res.json({ success: true, testimonials });
  } catch {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* POST /api/testimonials — admin only */
router.post('/', requireAuth, requireAdmin, async (req, res) => {
  const { name, role, message, photoUrl } = req.body;
  if (!name || !message)
    return res.status(400).json({ success: false, message: 'Name and message are required.' });
  try {
    const testimonial = await Testimonial.create({ name, role, message, photoUrl });
    res.status(201).json({ success: true, testimonial });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to save testimonial.' });
  }
});

/* PUT /api/testimonials/:id — admin only */
router.put('/:id', requireAuth, requireAdmin, async (req, res) => {
  const { name, role, message, photoUrl } = req.body;
  if (!name || !message)
    return res.status(400).json({ success: false, message: 'Name and message are required.' });
  try {
    const testimonial = await Testimonial.findByIdAndUpdate(
      req.params.id,
      { name, role, message, photoUrl },
      { new: true }
    );
    if (!testimonial) return res.status(404).json({ success: false, message: 'Testimonial not found.' });
    res.json({ success: true, testimonial });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to update testimonial.' });
  }
});

/* DELETE /api/testimonials/:id — admin only */
router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const deleted = await Testimonial.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ success: false, message: 'Testimonial not found.' });
    res.json({ success: true, message: 'Testimonial deleted.' });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to delete testimonial.' });
  }
});

export default router;
