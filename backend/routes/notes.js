const express = require('express');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');
const router = express.Router();

// POST /api/notes - Add a note to a lead
router.post('/', requireAuth, async (req, res) => {
  const { lead_id, note, follow_up_date } = req.body;
  const admin_id = req.session.adminId;

  if (!lead_id || !note) {
    return res.status(400).json({ success: false, message: 'Lead ID and note are required.' });
  }

  try {
    const [result] = await db.query(
      'INSERT INTO notes (lead_id, admin_id, note, follow_up_date) VALUES (?, ?, ?, ?)',
      [lead_id, admin_id, note, follow_up_date || null]
    );
    res.status(201).json({ success: true, message: 'Note added successfully.', id: result.insertId });
  } catch (err) {
    console.error('Add note error:', err);
    res.status(500).json({ success: false, message: 'Failed to add note.' });
  }
});

// DELETE /api/notes/:id - Delete a note
router.delete('/:id', requireAuth, async (req, res) => {
  const { id } = req.params;
  try {
    const [result] = await db.query('DELETE FROM notes WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Note not found.' });
    }
    res.json({ success: true, message: 'Note deleted.' });
  } catch (err) {
    console.error('Delete note error:', err);
    res.status(500).json({ success: false, message: 'Failed to delete note.' });
  }
});

module.exports = router;
