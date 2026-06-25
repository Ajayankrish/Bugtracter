const express = require('express');
const router = express.Router();
const { query } = require('../database/db');

// GET /api/bugs - Retrieve all bugs sorted by created_at descending
router.get('/', async (req, res) => {
  try {
    const bugs = await query.all('SELECT * FROM bugs ORDER BY created_at DESC');
    res.json(bugs);
  } catch (err) {
    console.error('Error fetching bugs:', err);
    res.status(500).json({ error: 'Failed to retrieve bugs' });
  }
});

// POST /api/bugs - Create a new bug
router.post('/', async (req, res) => {
  const { title, description, priority } = req.body;

  // Validation
  if (!title || typeof title !== 'string' || title.trim() === '') {
    return res.status(400).json({ error: 'Title is required' });
  }
  if (!description || typeof description !== 'string' || description.trim() === '') {
    return res.status(400).json({ error: 'Description is required' });
  }
  if (!priority || !['Low', 'Medium', 'High'].includes(priority)) {
    return res.status(400).json({ error: 'Priority must be one of: Low, Medium, High' });
  }

  try {
    const result = await query.run(
      'INSERT INTO bugs (title, description, priority, status) VALUES (?, ?, ?, ?)',
      [title.trim(), description.trim(), priority, 'Open']
    );

    // Fetch the newly created bug to return it
    const newBug = await query.get('SELECT * FROM bugs WHERE id = ?', [result.id]);
    res.status(201).json(newBug);
  } catch (err) {
    console.error('Error creating bug:', err);
    res.status(500).json({ error: 'Failed to create bug' });
  }
});

// PATCH /api/bugs/:id/close - Mark a bug as Closed
router.patch('/:id/close', async (req, res) => {
  const { id } = req.params;

  try {
    // Check if bug exists
    const bug = await query.get('SELECT * FROM bugs WHERE id = ?', [id]);
    if (!bug) {
      return res.status(404).json({ error: `Bug with ID ${id} not found` });
    }

    // Update status to Closed
    await query.run('UPDATE bugs SET status = ? WHERE id = ?', ['Closed', id]);

    // Fetch updated bug
    const updatedBug = await query.get('SELECT * FROM bugs WHERE id = ?', [id]);
    res.json(updatedBug);
  } catch (err) {
    console.error('Error closing bug:', err);
    res.status(500).json({ error: 'Failed to close bug' });
  }
});

// DELETE /api/bugs/:id - Delete a bug
router.delete('/:id', async (req, res) => {
  const { id } = req.params;

  try {
    // Check if bug exists
    const bug = await query.get('SELECT * FROM bugs WHERE id = ?', [id]);
    if (!bug) {
      return res.status(404).json({ error: `Bug with ID ${id} not found` });
    }

    // Delete bug
    await query.run('DELETE FROM bugs WHERE id = ?', [id]);
    res.json({ message: `Bug with ID ${id} deleted successfully` });
  } catch (err) {
    console.error('Error deleting bug:', err);
    res.status(500).json({ error: 'Failed to delete bug' });
  }
});

module.exports = router;
