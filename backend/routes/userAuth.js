import { Router } from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

const signToken = (payload) =>
  jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '7d' });

/* ── POST /api/user/register ── */
router.post('/register', async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password)
    return res.status(400).json({ success: false, message: 'Name, email, and password are required.' });
  if (!email.toLowerCase().endsWith('@gmail.com'))
    return res.status(400).json({ success: false, message: 'Only Gmail addresses (@gmail.com) are allowed.' });
  if (password.length < 8)
    return res.status(400).json({ success: false, message: 'Password must be at least 8 characters.' });

  try {
    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists)
      return res.status(400).json({ success: false, message: 'Email is already registered.' });

    const user  = new User({ name, email, password });
    await user.save();  // pre-save hook hashes the password

    const token = signToken({ id: user._id, name: user.name, email: user.email, role: user.role });
    res.status(201).json({
      success: true,
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Registration failed.' });
  }
});

/* ── POST /api/user/login ── */
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password)
    return res.status(400).json({ success: false, message: 'Email and password are required.' });
  if (!email.toLowerCase().endsWith('@gmail.com'))
    return res.status(400).json({ success: false, message: 'Only Gmail addresses (@gmail.com) are allowed.' });

  try {
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user || !(await user.comparePassword(password)))
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });

    const token = signToken({ id: user._id, name: user.name, email: user.email, role: user.role });
    res.json({
      success: true,
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Login failed.' });
  }
});

/* ── POST /api/user/forgot-password ── */
router.post('/forgot-password', async (req, res) => {
  const { email, newPassword } = req.body;

  if (!email || !newPassword)
    return res.status(400).json({ success: false, message: 'Email and new password are required.' });
  if (newPassword.length < 8)
    return res.status(400).json({ success: false, message: 'Password must be at least 8 characters.' });

  try {
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user)
      return res.status(404).json({ success: false, message: 'No account found with this email.' });

    user.password = newPassword;  // pre-save hook will hash it
    await user.save();
    res.json({ success: true, message: 'Password reset successfully. You can now log in.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to reset password.' });
  }
});

/* ── POST /api/user/logout ── */
router.post('/logout', requireAuth, (req, res) => {
  res.json({ success: true, message: 'Logged out successfully.' });
});

/* ── GET /api/user/me ── */
router.get('/me', requireAuth, async (req, res) => {
  const user = await User.findById(req.user.id).select('-password');
  if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
  res.json({ success: true, user: { id: user._id, name: user.name, email: user.email, role: user.role } });
});

export default router;
