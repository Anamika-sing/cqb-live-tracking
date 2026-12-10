require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');

(async () => {
  await mongoose.connect(process.env.MONGO_URI);

  const adminUsername = (process.env.ADMIN_USERNAME || 'admin').toLowerCase();
  if (!(await User.findOne({ username: adminUsername }))) {
    await User.create({
      name: 'Administrator',
      username: adminUsername,
      password: process.env.ADMIN_PASSWORD || 'admin123',
      role: 'admin',
    });
    console.log('Admin created:', adminUsername);
  }

  if (!(await User.findOne({ username: 'soldier1' }))) {
    await User.create({ name: 'Soldier One', username: 'soldier1', password: 'soldier123', role: 'soldier' });
    console.log('Demo soldier created: soldier1 / soldier123');
  }

  await mongoose.disconnect();
})();