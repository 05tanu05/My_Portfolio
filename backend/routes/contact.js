import { Router } from 'express';
import nodemailer from 'nodemailer';
import Contact from '../models/Contact.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = Router();

/* ── POST /api/contact  (public) ── */
router.post('/', async (req, res) => {
  const { name, email, subject, message } = req.body;

  if (!name || !email || !message)
    return res.status(400).json({ success: false, message: 'Name, email, and message are required.' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return res.status(400).json({ success: false, message: 'Invalid email address.' });

  const safe = (str, max) => String(str).replace(/<[^>]*>/g, '').trim().slice(0, max);
  const safeName    = safe(name,    100);
  const safeSubject = safe(subject || 'Portfolio Inquiry', 200);
  const safeMessage = safe(message, 2000);

  // Always save to MongoDB first
  await Contact.create({ name: safeName, email, subject: safeSubject, message: safeMessage });

  // Try to send email notification (non-blocking)
  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
    });
    await transporter.sendMail({
      from:    `"Portfolio Contact" <${process.env.EMAIL_USER}>`,
      to:      process.env.EMAIL_TO,
      subject: `[Portfolio] ${safeSubject}`,
      html: `
        <div style="font-family:sans-serif;max-width:600px;margin:0 auto">
          <h2 style="color:#6366f1;border-bottom:2px solid #6366f1;padding-bottom:8px">New message from your portfolio</h2>
          <table cellpadding="10" style="width:100%;border-collapse:collapse">
            <tr style="background:#f8f9fa"><td style="font-weight:600;width:100px">Name</td><td>${safeName}</td></tr>
            <tr><td style="font-weight:600">Email</td><td><a href="mailto:${email}">${email}</a></td></tr>
            <tr style="background:#f8f9fa"><td style="font-weight:600">Subject</td><td>${safeSubject}</td></tr>
            <tr><td style="font-weight:600;vertical-align:top">Message</td><td style="white-space:pre-wrap">${safeMessage}</td></tr>
          </table>
        </div>`,
    });
  } catch (err) {
    console.error('Email error (message still saved to DB):', err.message);
  }

  res.json({ success: true, message: "Message sent! I'll get back to you soon." });
});

/* ── GET /api/contact  (admin only) ── */
router.get('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const contacts = await Contact.find().sort({ createdAt: -1 });
    res.json({ success: true, contacts });
  } catch {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* ── PATCH /api/contact/:id/read  (admin only) ── */
router.patch('/:id/read', requireAuth, requireAdmin, async (req, res) => {
  try {
    const contact = await Contact.findByIdAndUpdate(req.params.id, { read: true }, { new: true });
    if (!contact) return res.status(404).json({ success: false, message: 'Contact not found.' });
    res.json({ success: true, contact });
  } catch {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

export default router;