import { Router } from 'express';
import jwt from 'jsonwebtoken';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import nodemailer from 'nodemailer';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ENV_PATH  = path.join(__dirname, '../.env');

const router = Router();

const signToken = (payload) =>
  jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '7d' });

/* In-memory OTP store: { email -> { otp, expiresAt } } */
const otpStore = new Map();

function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function getAdminEmail() {
  return (process.env.ADMIN_EMAIL || '').trim().toLowerCase().replace(/^"|"$/g, '');
}

/* ── POST /api/admin/login ── */
router.post('/login', (req, res) => {
  const { email, password } = req.body;

  if (!email || !password)
    return res.status(400).json({ success: false, message: 'Email and password are required.' });

  const envEmail    = getAdminEmail();
  const envPassword = (process.env.ADMIN_PASSWORD || '').trim().replace(/^"|"$/g, '');

  if (!envEmail || !envPassword)
    return res.status(500).json({ success: false, message: 'Admin credentials not configured on server.' });

  if (email.trim().toLowerCase() !== envEmail || password.trim() !== envPassword)
    return res.status(401).json({ success: false, message: 'Invalid admin credentials.' });

  const user  = { id: 'admin', name: process.env.ADMIN_NAME || 'Admin', email: email.toLowerCase(), role: 'admin' };
  const token = signToken(user);
  res.json({ success: true, token, user });
});

/* ── POST /api/admin/send-otp ── */
router.post('/send-otp', async (req, res) => {
  const { email } = req.body;
  if (!email)
    return res.status(400).json({ success: false, message: 'Email is required.' });

  if (email.trim().toLowerCase() !== getAdminEmail())
    return res.status(403).json({ success: false, message: 'This email is not the admin email.' });

  const otp       = generateOTP();
  const expiresAt = Date.now() + 5 * 60 * 1000; // 5 minutes
  otpStore.set(getAdminEmail(), { otp, expiresAt });

  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
    });

    await transporter.sendMail({
      from:    `"My Portfolio" <${process.env.EMAIL_USER}>`,
      to:      email,
      subject: 'Admin Password Reset OTP',
      html: `
        <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:24px">
          <h2 style="color:#6366f1">Password Reset Request</h2>
          <p>Your One-Time Password (OTP) to reset the admin password is:</p>
          <div style="font-size:2.5rem;font-weight:700;letter-spacing:10px;color:#6366f1;
                      background:#f0f4ff;padding:20px;border-radius:12px;text-align:center;
                      margin:20px 0">${otp}</div>
          <p style="color:#64748b;font-size:0.9rem">This OTP expires in <strong>5 minutes</strong>.
          If you didn't request this, ignore this email.</p>
        </div>`,
    });

    res.json({ success: true, message: `OTP sent to ${email}` });
  } catch (err) {
    console.error('OTP email error:', err.message);
    otpStore.delete(getAdminEmail());
    res.status(500).json({ success: false, message: 'Failed to send OTP email. Check your Gmail App Password in .env.' });
  }
});

/* ── POST /api/admin/forgot-password ── */
router.post('/forgot-password', (req, res) => {
  const { email, otp, newPassword, confirmPassword } = req.body;

  if (!email || !otp || !newPassword || !confirmPassword)
    return res.status(400).json({ success: false, message: 'All fields are required.' });
  if (newPassword !== confirmPassword)
    return res.status(400).json({ success: false, message: 'Passwords do not match.' });
  if (newPassword.length < 8)
    return res.status(400).json({ success: false, message: 'Password must be at least 8 characters.' });

  const adminEmail = getAdminEmail();
  if (email.trim().toLowerCase() !== adminEmail)
    return res.status(403).json({ success: false, message: 'Invalid email.' });

  const stored = otpStore.get(adminEmail);
  if (!stored)
    return res.status(400).json({ success: false, message: 'No OTP found. Please request a new one.' });
  if (Date.now() > stored.expiresAt) {
    otpStore.delete(adminEmail);
    return res.status(400).json({ success: false, message: 'OTP expired. Please request a new one.' });
  }
  if (otp.trim() !== stored.otp)
    return res.status(400).json({ success: false, message: 'Incorrect OTP.' });

  try {
    otpStore.delete(adminEmail); // OTP used — remove it

    // Update in memory
    process.env.ADMIN_PASSWORD = newPassword;

    // Update .env file so it persists after server restart
    let envContent = fs.readFileSync(ENV_PATH, 'utf8');
    envContent = envContent.replace(
      /^ADMIN_PASSWORD=.*$/m,
      `ADMIN_PASSWORD="${newPassword}"`
    );
    fs.writeFileSync(ENV_PATH, envContent, 'utf8');

    res.json({ success: true, message: 'Admin password reset successfully.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to reset password.' });
  }
});

/* ── POST /api/admin/logout ── */
router.post('/logout', requireAuth, requireAdmin, (req, res) => {
  res.json({ success: true, message: 'Logged out successfully.' });
});

/* ── GET /api/admin/me ── */
router.get('/me', requireAuth, requireAdmin, (req, res) => {
  res.json({ success: true, user: req.user });
});

export default router;
