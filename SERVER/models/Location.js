const mongoose = require('mongoose');

const locationSchema = new mongoose.Schema(
  {
    soldier: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    accuracy: { type: Number },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Location', locationSchema);