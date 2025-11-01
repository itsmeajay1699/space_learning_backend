const express = require('express');
const router = express.Router();
const db = require('../db');
const multer = require('multer');
const path = require('path');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'mission-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10485760 },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only images are allowed for mission uploads!'));
    }
  }
});

// Get all missions for a student
router.get('/student/:studentId', async (req, res) => {
  try {
    const { studentId } = req.params;
    const result = await db.query(
      'SELECT * FROM missions WHERE student_id = $1 ORDER BY created_at DESC',
      [studentId]
    );

    res.json({
      success: true,
      data: result.rows,
      message: 'Your space missions await!'
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get mission by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const missionResult = await db.query(
      'SELECT * FROM missions WHERE id = $1',
      [id]
    );

    if (missionResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Mission not found in the cosmos!'
      });
    }

    const questionsResult = await db.query(
      'SELECT * FROM questions WHERE mission_id = $1',
      [id]
    );

    res.json({
      success: true,
      data: {
        mission: missionResult.rows[0],
        questions: questionsResult.rows
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Create new mission with image upload
router.post('/', upload.single('assignment_image'), async (req, res) => {
  try {
    const { student_id, title, subject, difficulty } = req.body;
    const image_url = req.file ? `/uploads/${req.file.filename}` : null;

    if (!student_id || !title || !subject) {
      return res.status(400).json({
        success: false,
        message: 'Mission requires student ID, title, and subject!'
      });
    }

    const result = await db.query(
      'INSERT INTO missions (student_id, title, subject, difficulty, image_url, status) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
      [student_id, title, subject, difficulty || 'easy', image_url, 'in_progress']
    );

    res.status(201).json({
      success: true,
      data: result.rows[0],
      message: '🚀 Mission created! Ready for launch!'
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Complete a mission
router.put('/:id/complete', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await db.query(
      'UPDATE missions SET status = $1, completed_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
      ['completed', id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Mission not found!'
      });
    }

    // Update student's completed missions count
    await db.query(
      'UPDATE students SET total_missions_completed = total_missions_completed + 1 WHERE id = $1',
      [result.rows[0].student_id]
    );

    res.json({
      success: true,
      data: result.rows[0],
      message: '🎉 Mission accomplished! You\'re a true space explorer!'
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Delete mission
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.query(
      'DELETE FROM missions WHERE id = $1 RETURNING *',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Mission not found!'
      });
    }

    res.json({
      success: true,
      message: 'Mission aborted successfully!'
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
