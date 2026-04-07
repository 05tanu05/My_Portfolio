import { Router } from 'express';
import Project from '../models/Project.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = Router();

/* GET /api/projects — public */
router.get('/', async (req, res) => {
  try {
    const projects = await Project.find().sort({ createdAt: -1 });
    res.json({ success: true, projects });
  } catch {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* POST /api/projects — admin only */
router.post('/', requireAuth, requireAdmin, async (req, res) => {
  const { title, description, tags, githubUrl, liveUrl, imageUrl, category } = req.body;

  if (!title || !description)
    return res.status(400).json({ success: false, message: 'Title and description are required.' });

  try {
    const project = await Project.create({ title, description, tags, githubUrl, liveUrl, imageUrl, category });
    res.status(201).json({ success: true, project });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to save project.' });
  }
});

/* PUT /api/projects/:id — admin only */
router.put('/:id', requireAuth, requireAdmin, async (req, res) => {
  const { title, description, tags, githubUrl, liveUrl, imageUrl, category } = req.body;
  if (!title || !description)
    return res.status(400).json({ success: false, message: 'Title and description are required.' });
  try {
    const project = await Project.findByIdAndUpdate(
      req.params.id,
      { title, description, tags, githubUrl, liveUrl, imageUrl, category },
      { new: true }
    );
    if (!project) return res.status(404).json({ success: false, message: 'Project not found.' });
    res.json({ success: true, project });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to update project.' });
  }
});

/* DELETE /api/projects/:id — admin only */
router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const deleted = await Project.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ success: false, message: 'Project not found.' });
    res.json({ success: true, message: 'Project deleted.' });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to delete project.' });
  }
});

export default router;
