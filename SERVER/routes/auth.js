const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Location = require('../models/Location');
const { protect, allow } = require('../middleware/auth');

const router = express.Router();

const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1d' });

router.post('/login', async (req, res) => {
  const { username, password, role } = req.body;
  if (!username || !password || !role) {
    return res.status(400).json({ message: 'Username, password and role are required' });
  }

  const user = await User.findOne({ username: username.toLowerCase(), role });
  if (!user || !(await user.matchPassword(password))) {
    return res.status(401).json({ message: 'Wrong username or password' });
  }

  res.json({
    token: signToken(user),
    user: { id: user._id, name: user.name, username: user.username, role: user.role },
  });
});

router.get('/me', protect, (req, res) => res.json({ user: req.user }));

router.post('/soldiers', protect, allow('admin'), async (req, res) => {
  const { name, username, password } = req.body;
  if (!name || !username || !password) {
    return res.status(400).json({ message: 'Name, username and password are required' });
  }
  if (await User.findOne({ username: username.toLowerCase() })) {
    return res.status(409).json({ message: 'That username is already taken' });
  }
  const soldier = await User.create({ name, username, password, role: 'soldier' });
  res.status(201).json({ id: soldier._id, name: soldier.name, username: soldier.username });
});

router.delete('/soldiers/:id', protect, allow('admin'), async (req, res) => {
  await User.deleteOne({ _id: req.params.id, role: 'soldier' });
  await Location.deleteOne({ soldier: req.params.id });
  res.json({ message: 'Soldier removed' });
});

// Apna password badalna (admin aur soldier dono)
router.put('/password', protect, async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ message: 'Both passwords are required' });
  }
  if (newPassword.length < 6) {
    return res.status(400).json({ message: 'New password must be at least 6 characters' });
  }

  const user = await User.findById(req.user._id);
  if (!(await user.matchPassword(currentPassword))) {
    return res.status(401).json({ message: 'Current password is wrong' });
  }

  user.password = newPassword; // User model ise apne aap hash kar deta hai
  await user.save();
  res.json({ message: 'Password updated' });
});

module.exports = router;
