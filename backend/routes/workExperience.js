import { Router } from 'express';
import WorkExperience from '../models/WorkExperience.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = Router();

/* GET /api/experience — public */
router.get('/', async (req, res) => {
  try {
    const experiences = await WorkExperience.find().sort({ createdAt: -1 });
    res.json({ success: true, experiences });
  } catch {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* POST /api/experience — admin only */
router.post('/', requireAuth, requireAdmin, async (req, res) => {
  const { role, company, type, location, startDate, endDate, description, logoUrl } = req.body;
  if (!role || !company)
    return res.status(400).json({ success: false, message: 'Role and company are required.' });
  try {
    const experience = await WorkExperience.create({ role, company, type, location, startDate, endDate, description, logoUrl });
    res.status(201).json({ success: true, experience });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to save experience.' });
  }
});

/* PUT /api/experience/:id — admin only */
router.put('/:id', requireAuth, requireAdmin, async (req, res) => {
  const { role, company, type, location, startDate, endDate, description, logoUrl } = req.body;
  if (!role || !company)
    return res.status(400).json({ success: false, message: 'Role and company are required.' });
  try {
    const experience = await WorkExperience.findByIdAndUpdate(
      req.params.id,
      { role, company, type, location, startDate, endDate, description, logoUrl },
      { new: true }
    );
    if (!experience) return res.status(404).json({ success: false, message: 'Experience not found.' });
    res.json({ success: true, experience });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to update experience.' });
  }
});

/* DELETE /api/experience/:id — admin only */
router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const deleted = await WorkExperience.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ success: false, message: 'Experience not found.' });
    res.json({ success: true, message: 'Experience deleted.' });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to delete experience.' });
  }
});

export default router;
