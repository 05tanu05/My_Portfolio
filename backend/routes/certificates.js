import { Router } from 'express';
import Certificate from '../models/Certificate.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = Router();

/* GET /api/certificates — public */
router.get('/', async (req, res) => {
  try {
    const certificates = await Certificate.find().sort({ createdAt: -1 });
    res.json({ success: true, certificates });
  } catch {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* POST /api/certificates — admin only */
router.post('/', requireAuth, requireAdmin, async (req, res) => {
  const { title, issuer, issueDate, verifyUrl, imageUrl } = req.body;
  if (!title || !issuer)
    return res.status(400).json({ success: false, message: 'Title and issuer are required.' });
  try {
    const certificate = await Certificate.create({ title, issuer, issueDate, verifyUrl, imageUrl });
    res.status(201).json({ success: true, certificate });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to save certificate.' });
  }
});

/* PUT /api/certificates/:id — admin only */
router.put('/:id', requireAuth, requireAdmin, async (req, res) => {
  const { title, issuer, issueDate, verifyUrl, imageUrl } = req.body;
  if (!title || !issuer)
    return res.status(400).json({ success: false, message: 'Title and issuer are required.' });
  try {
    const certificate = await Certificate.findByIdAndUpdate(
      req.params.id,
      { title, issuer, issueDate, verifyUrl, imageUrl },
      { new: true }
    );
    if (!certificate) return res.status(404).json({ success: false, message: 'Certificate not found.' });
    res.json({ success: true, certificate });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to update certificate.' });
  }
});

/* DELETE /api/certificates/:id — admin only */
router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const deleted = await Certificate.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ success: false, message: 'Certificate not found.' });
    res.json({ success: true, message: 'Certificate deleted.' });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to delete certificate.' });
  }
});

export default router;
