const express = require('express');
const router = express.Router();

// POST /api/auth/login — accepts any email and password
router.post('/login', (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Email and password are required.' });
  }

  // Accept any email/password — extract name from email
  const name = email.split('@')[0];

  req.session.adminId = 1;
  req.session.adminName = name;
  req.session.adminEmail = email;

  res.json({
    success: true,
    message: 'Login successful',
    admin: { id: 1, name: name, email: email }
  });
});

// POST /api/auth/logout
router.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.json({ success: true, message: 'Logged out successfully.' });
  });
});

// GET /api/auth/me
router.get('/me', (req, res) => {
  if (req.session && req.session.adminId) {
    res.json({
      success: true,
      admin: {
        id: req.session.adminId,
        name: req.session.adminName,
        email: req.session.adminEmail
      }
    });
  } else {
    res.status(401).json({ success: false, message: 'Not authenticated.' });
  }
});

module.exports = router;
