const express = require('express');
const Location = require('../models/location');
const User = require('../models/User');
const { protect, allow } = require('../middleware/auth');

const router = express.Router();


// Soldier apni location bhejta hai
router.post('/', protect, allow('soldier'), async (req, res) => {
  const { lat, lng, accuracy } = req.body;
  if (typeof lat !== 'number' || typeof lng !== 'number') {
    return res.status(400).json({ message: 'lat and lng must be numbers' });
  }
  const doc = await Location.findOneAndUpdate(
    { soldier: req.user._id },
    { lat, lng, accuracy },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  // Admin ko turant bhejo
  req.app.get('io').to('admins').emit('location:update', {
    id: String(req.user._id),
    lat,
    lng,
    accuracy,
    updatedAt: doc.updatedAt,
  });

  res.json({ updatedAt: doc.updatedAt });
});

// Admin sabhi soldiers ki location dekhta hai
router.get('/', protect, allow('admin'), async (req, res) => {
  const soldiers = await User.find({ role: 'soldier' }).select('name username').lean();
  const locations = await Location.find().lean();
  const byId = new Map(locations.map((l) => [String(l.soldier), l]));

  res.json(
    soldiers.map((s) => {
      const loc = byId.get(String(s._id));
      return {
        id: s._id,
        name: s.name,
        username: s.username,
        lat: loc ? loc.lat : null,
        lng: loc ? loc.lng : null,
        accuracy: loc ? loc.accuracy : null,
        updatedAt: loc ? loc.updatedAt : null,
      };
    })
  );
});

module.exports = router;
