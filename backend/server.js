import dotenv from 'dotenv';
import express from 'express';
import cors    from 'cors';
import path    from 'path';
import { fileURLToPath } from 'url';

import { connectDB } from './db.js';
import adminAuthRoutes from './routes/adminAuth.js';
import userAuthRoutes  from './routes/userAuth.js';
import projectRoutes   from './routes/projects.js';
import contactRoutes   from './routes/contact.js';
import settingsRoutes      from './routes/settings.js';
import certificateRoutes   from './routes/certificates.js';
import testimonialRoutes   from './routes/testimonials.js';
import CV from './models/CV.js';
import WorkExperience from './models/WorkExperience.js';
import jwt from 'jsonwebtoken';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '.env') });

const app  = express();
const PORT = process.env.PORT || 3000;

app.use(cors({ origin: '*' }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

/* CV download — always fetches the latest CV from MongoDB */
app.get('/api/cv/download', async (req, res) => {
  try {
    const cv = await CV.findOne().sort({ uploadedAt: -1 });
    if (!cv) return res.status(404).json({ success: false, message: 'No CV uploaded yet.' });
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', cv.contentType || 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${cv.filename}"`);
    res.send(cv.data);
  } catch (err) {
    console.error('CV download error:', err);
    res.status(500).json({ success: false, message: 'Failed to retrieve CV.' });
  }
});

/* Auth routes */
app.use('/api/admin', adminAuthRoutes);   // /api/admin/login  /api/admin/logout  /api/admin/me
app.use('/api/user',  userAuthRoutes);    // /api/user/register /api/user/login /api/user/logout /api/user/me

/* Resource routes */
app.use('/api/projects', projectRoutes);
app.use('/api/contact',  contactRoutes);
app.use('/api/settings',      settingsRoutes);
app.use('/api/certificates',  certificateRoutes);
app.use('/api/testimonials',  testimonialRoutes);

/* ── Work Experience (inline) ── */
function requireAdminInline(req, res, next) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  if (!token) return res.status(401).json({ success: false, message: 'No token.' });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.role !== 'admin') return res.status(403).json({ success: false, message: 'Admin only.' });
    req.user = decoded;
    next();
  } catch {
    return res.status(401).json({ success: false, message: 'Invalid token.' });
  }
}

app.get('/api/ping-experience', (req, res) => res.json({ ok: true }));

app.get('/api/experience', async (req, res) => {
  try {
    const experiences = await WorkExperience.find().sort({ createdAt: -1 });
    res.json({ success: true, experiences });
  } catch { res.status(500).json({ success: false, message: 'Server error.' }); }
});

app.post('/api/experience', requireAdminInline, async (req, res) => {
  const { role, company, type, location, startDate, endDate, description, logoUrl } = req.body;
  if (!role || !company) return res.status(400).json({ success: false, message: 'Role and company are required.' });
  try {
    const experience = await WorkExperience.create({ role, company, type, location, startDate, endDate, description, logoUrl });
    res.status(201).json({ success: true, experience });
  } catch { res.status(500).json({ success: false, message: 'Failed to save experience.' }); }
});

app.put('/api/experience/:id', requireAdminInline, async (req, res) => {
  const { role, company, type, location, startDate, endDate, description, logoUrl } = req.body;
  if (!role || !company) return res.status(400).json({ success: false, message: 'Role and company are required.' });
  try {
    const experience = await WorkExperience.findByIdAndUpdate(req.params.id,
      { role, company, type, location, startDate, endDate, description, logoUrl }, { new: true });
    if (!experience) return res.status(404).json({ success: false, message: 'Not found.' });
    res.json({ success: true, experience });
  } catch { res.status(500).json({ success: false, message: 'Failed to update.' }); }
});

app.delete('/api/experience/:id', requireAdminInline, async (req, res) => {
  try {
    const deleted = await WorkExperience.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ success: false, message: 'Not found.' });
    res.json({ success: true, message: 'Deleted.' });
  } catch { res.status(500).json({ success: false, message: 'Failed to delete.' }); }
});

/* Serve frontend — AFTER API routes so static never shadows an API path */
app.use(express.static(path.join(__dirname, '..')));

/* Fallback → index.html */
app.use((req, res, next) => {
  if (req.path.startsWith('/api')) return next();
  res.sendFile(path.join(__dirname, '..', 'index.html'));
});

/* Error handler */
app.use((err, req, res, _next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, message: 'Internal server error' });
});

connectDB().then(() => {
  app.listen(PORT, () =>
    console.log(`Server running at http://localhost:${PORT}`)
  );
});
