const express = require('express');
const router = express.Router();
const db = require('../db');

// Get all students
router.get('/', async (req, res) => {
  try {
    const result = await db.query(
      'SELECT * FROM students ORDER BY total_stars DESC'
    );
    res.json({
      success: true,
      data: result.rows,
      message: 'All space cadets retrieved!'
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get student by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.query('SELECT * FROM students WHERE id = $1', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Space cadet not found in the galaxy!'
      });
    }

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Check if phone number exists (for login)
router.post('/check-phone', async (req, res) => {
  try {
    const { phone_number } = req.body;
    if (!phone_number) {
      return res.status(400).json({
        success: false,
        message: 'Phone number is required!'
      });
    }

    const result = await db.query(
      'SELECT * FROM students WHERE phone_number = $1',
      [phone_number]
    );

    if (result.rows.length > 0) {
      // Student exists - return their profile
      res.json({
        success: true,
        exists: true,
        data: result.rows[0],
        message: `Welcome back, ${result.rows[0].name}! 🚀`
      });
    } else {
      // New student
      res.json({
        success: true,
        exists: false,
        message: 'New student - please enter your name!'
      });
    }
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Create new student
router.post('/', async (req, res) => {
  try {
    const { name, phone_number, avatar_url } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        message: 'Every astronaut needs a name!'
      });
    }

    if (!phone_number) {
      return res.status(400).json({
        success: false,
        message: 'Phone number is required!'
      });
    }

    // Check if phone number already exists
    const existingStudent = await db.query(
      'SELECT * FROM students WHERE phone_number = $1',
      [phone_number]
    );

    if (existingStudent.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'This phone number is already registered!'
      });
    }

    const result = await db.query(
      'INSERT INTO students (name, phone_number, avatar_url) VALUES ($1, $2, $3) RETURNING *',
      [name, phone_number, avatar_url || null]
    );

    res.status(201).json({
      success: true,
      data: result.rows[0],
      message: `Welcome to space, ${name}! Your cosmic journey begins now! 🚀`
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Update student rank based on stars
router.put('/:id/rank', async (req, res) => {
  try {
    const { id } = req.params;

    const studentResult = await db.query(
      'SELECT total_stars FROM students WHERE id = $1',
      [id]
    );

    if (studentResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Space cadet not found!'
      });
    }

    const stars = studentResult.rows[0].total_stars;
    let rank = 'Space Cadet';

    if (stars >= 1000) rank = 'Universe Master';
    else if (stars >= 501) rank = 'Cosmic Commander';
    else if (stars >= 301) rank = 'Galaxy Guardian';
    else if (stars >= 151) rank = 'Star Navigator';
    else if (stars >= 51) rank = 'Rocket Ranger';

    const result = await db.query(
      'UPDATE students SET astronaut_rank = $1 WHERE id = $2 RETURNING *',
      [rank, id]
    );

    res.json({
      success: true,
      data: result.rows[0],
      message: `Congratulations! You've reached ${rank} rank! 🌟`
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Add stars to student
router.post('/:id/stars', async (req, res) => {
  try {
    const { id } = req.params;
    const { stars } = req.body;

    const result = await db.query(
      'UPDATE students SET total_stars = total_stars + $1 WHERE id = $2 RETURNING *',
      [stars, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Space cadet not found!'
      });
    }

    res.json({
      success: true,
      data: result.rows[0],
      message: `Awesome! You earned ${stars} stars! ⭐`
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get student's achievements
router.get('/:id/achievements', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.query(
      'SELECT * FROM achievements WHERE student_id = $1 ORDER BY earned_at DESC',
      [id]
    );

    res.json({
      success: true,
      data: result.rows,
      message: 'Your cosmic badges collection!'
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
