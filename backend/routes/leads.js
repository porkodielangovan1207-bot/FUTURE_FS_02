const express = require('express');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');
const router = express.Router();

// GET /api/leads - Get all leads with optional filters
router.get('/', requireAuth, async (req, res) => {
  const { status, source, search } = req.query;

  let query = `
    SELECT l.*, a.name AS assigned_name
    FROM leads l
    LEFT JOIN admins a ON l.assigned_to = a.id
    WHERE 1=1
  `;
  const params = [];

  if (status) {
    query += ' AND l.status = ?';
    params.push(status);
  }

  if (source) {
    query += ' AND l.source = ?';
    params.push(source);
  }

  if (search) {
    query += ' AND (l.name LIKE ? OR l.email LIKE ? OR l.company LIKE ?)';
    const term = `%${search}%`;
    params.push(term, term, term);
  }

  query += ' ORDER BY l.created_at DESC';

  try {
    const [rows] = await db.query(query, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('Get leads error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch leads.' });
  }
});

// GET /api/leads/stats - Analytics
router.get('/stats', requireAuth, async (req, res) => {
  try {
    const [totals] = await db.query(`
      SELECT
        COUNT(*) AS total,
        SUM(status = 'new') AS new_leads,
        SUM(status = 'contacted') AS contacted,
        SUM(status = 'qualified') AS qualified,
        SUM(status = 'converted') AS converted,
        SUM(status = 'lost') AS lost
      FROM leads
    `);

    const [bySource] = await db.query(`
      SELECT source, COUNT(*) AS count
      FROM leads
      GROUP BY source
      ORDER BY count DESC
    `);

    const [recent] = await db.query(`
      SELECT DATE(created_at) as date, COUNT(*) as count
      FROM leads
      WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
      GROUP BY DATE(created_at)
      ORDER BY date ASC
    `);

    res.json({
      success: true,
      data: {
        totals: totals[0],
        bySource,
        recentActivity: recent
      }
    });
  } catch (err) {
    console.error('Stats error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch stats.' });
  }
});

// GET /api/leads/:id - Single lead with notes
router.get('/:id', requireAuth, async (req, res) => {
  const { id } = req.params;
  try {
    const [leads] = await db.query(`
      SELECT l.*, a.name AS assigned_name
      FROM leads l
      LEFT JOIN admins a ON l.assigned_to = a.id
      WHERE l.id = ?
    `, [id]);

    if (leads.length === 0) {
      return res.status(404).json({ success: false, message: 'Lead not found.' });
    }

    const [notes] = await db.query(`
      SELECT n.*, a.name AS admin_name
      FROM notes n
      JOIN admins a ON n.admin_id = a.id
      WHERE n.lead_id = ?
      ORDER BY n.created_at DESC
    `, [id]);

    res.json({ success: true, data: { ...leads[0], notes } });
  } catch (err) {
    console.error('Get lead error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch lead.' });
  }
});

// POST /api/leads - Create new lead (public endpoint for contact forms)
router.post('/', async (req, res) => {
  const { name, email, phone, company, source, message } = req.body;

  if (!name || !email) {
    return res.status(400).json({ success: false, message: 'Name and email are required.' });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ success: false, message: 'Invalid email address.' });
  }

  try {
    const [result] = await db.query(
      'INSERT INTO leads (name, email, phone, company, source, message, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [name, email, phone || null, company || null, source || 'website', message || null, 'new']
    );
    res.status(201).json({ success: true, message: 'Lead created successfully.', id: result.insertId });
  } catch (err) {
    console.error('Create lead error:', err);
    res.status(500).json({ success: false, message: 'Failed to create lead.' });
  }
});

// PATCH /api/leads/:id/status - Update lead status
router.patch('/:id/status', requireAuth, async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  const validStatuses = ['new', 'contacted', 'qualified', 'converted', 'lost'];

  if (!validStatuses.includes(status)) {
    return res.status(400).json({ success: false, message: 'Invalid status value.' });
  }

  try {
    const [result] = await db.query('UPDATE leads SET status = ? WHERE id = ?', [status, id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Lead not found.' });
    }
    res.json({ success: true, message: 'Status updated successfully.' });
  } catch (err) {
    console.error('Update status error:', err);
    res.status(500).json({ success: false, message: 'Failed to update status.' });
  }
});

// PUT /api/leads/:id - Update full lead info
router.put('/:id', requireAuth, async (req, res) => {
  const { id } = req.params;
  const { name, email, phone, company, source, status, assigned_to } = req.body;

  try {
    const [result] = await db.query(
      'UPDATE leads SET name=?, email=?, phone=?, company=?, source=?, status=?, assigned_to=? WHERE id=?',
      [name, email, phone || null, company || null, source, status, assigned_to || null, id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Lead not found.' });
    }
    res.json({ success: true, message: 'Lead updated successfully.' });
  } catch (err) {
    console.error('Update lead error:', err);
    res.status(500).json({ success: false, message: 'Failed to update lead.' });
  }
});

// DELETE /api/leads/:id - Delete a lead
router.delete('/:id', requireAuth, async (req, res) => {
  const { id } = req.params;
  try {
    const [result] = await db.query('DELETE FROM leads WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Lead not found.' });
    }
    res.json({ success: true, message: 'Lead deleted successfully.' });
  } catch (err) {
    console.error('Delete lead error:', err);
    res.status(500).json({ success: false, message: 'Failed to delete lead.' });
  }
});

module.exports = router;
