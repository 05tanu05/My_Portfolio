import { Router } from 'express';
import multer from 'multer';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import CV from '../models/CV.js';
import ProfileImage from '../models/ProfileImage.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits:  { fileSize: 10 * 1024 * 1024 },
});

const router = Router();

/* POST /api/settings/cv/upload — admin only */
router.post('/cv/upload', requireAuth, requireAdmin, (req, res) => {
  upload.single('cv')(req, res, async (err) => {
    if (err) return res.status(400).json({ success: false, message: err.message });
    if (!req.file)
      return res.status(400).json({ success: false, message: 'No file uploaded.' });
    if (req.file.mimetype !== 'application/pdf')
      return res.status(400).json({ success: false, message: 'Only PDF files are allowed.' });
    try {
      await CV.deleteMany({});
      await CV.create({
        data:        req.file.buffer,
        contentType: req.file.mimetype,
        filename:    req.file.originalname || 'Tanisha_Chordia_CV.pdf',
        uploadedAt:  new Date(),
      });
      res.json({ success: true, message: 'CV uploaded successfully.' });
    } catch (e) {
      console.error('CV upload error:', e);
      res.status(500).json({ success: false, message: 'Failed to save CV.' });
    }
  });
});

/* GET /api/settings/cv/exists */
router.get('/cv/exists', async (req, res) => {
  try {
    const exists = await CV.exists({});
    res.json({ success: true, exists: !!exists });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error checking CV.' });
  }
});

/* POST /api/settings/profile-image — admin only: upload/replace profile photo */
router.post('/profile-image', requireAuth, requireAdmin, (req, res) => {
  upload.single('image')(req, res, async (err) => {
    if (err) return res.status(400).json({ success: false, message: err.message });
    if (!req.file)
      return res.status(400).json({ success: false, message: 'No image uploaded.' });
    if (!req.file.mimetype.startsWith('image/'))
      return res.status(400).json({ success: false, message: 'Only image files are allowed.' });
    try {
      await ProfileImage.deleteMany({});
      await ProfileImage.create({
        data:        req.file.buffer,
        contentType: req.file.mimetype,
        uploadedAt:  new Date(),
      });
      res.json({ success: true, message: 'Profile image updated.' });
    } catch (e) {
      console.error('Profile image upload error:', e);
      res.status(500).json({ success: false, message: 'Failed to save image.' });
    }
  });
});

/* GET /api/settings/profile-image — serve the profile photo to all visitors */
router.get('/profile-image', async (req, res) => {
  try {
    const img = await ProfileImage.findOne().sort({ uploadedAt: -1 });
    if (!img) return res.status(404).json({ success: false, message: 'No profile image uploaded.' });
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', img.contentType);
    res.send(img.data);
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to retrieve image.' });
  }
});

export default router;
