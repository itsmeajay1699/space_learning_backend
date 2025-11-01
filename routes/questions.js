const express = require('express');
const router = express.Router();
const db = require('../db');

// Get questions for a mission
router.get('/mission/:missionId', async (req, res) => {
  try {
    const { missionId } = req.params;
    const result = await db.query(
      'SELECT * FROM questions WHERE mission_id = $1 ORDER BY created_at',
      [missionId]
    );

    res.json({
      success: true,
      data: result.rows,
      message: 'Mission questions loaded! Time to explore! 🚀'
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Create a new question
router.post('/', async (req, res) => {
  try {
    const {
      mission_id,
      question_text,
      question_type,
      options,
      correct_answer,
      explanation,
      stars_reward
    } = req.body;

    if (!mission_id || !question_text || !question_type || !correct_answer) {
      return res.status(400).json({
        success: false,
        message: 'Mission control says: All question fields are required!'
      });
    }

    const result = await db.query(
      'INSERT INTO questions (mission_id, question_text, question_type, options, correct_answer, explanation, stars_reward) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *',
      [mission_id, question_text, question_type, JSON.stringify(options), correct_answer, explanation, stars_reward || 10]
    );

    res.status(201).json({
      success: true,
      data: result.rows[0],
      message: 'New challenge created for the mission!'
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Submit an answer
router.post('/answer', async (req, res) => {
  try {
    const { student_id, question_id, mission_id, student_answer } = req.body;

    if (!student_id || !question_id || !mission_id || !student_answer) {
      return res.status(400).json({
        success: false,
        message: 'All answer fields are required!'
      });
    }

    // Get the question details
    const questionResult = await db.query(
      'SELECT * FROM questions WHERE id = $1',
      [question_id]
    );

    if (questionResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Question not found in the cosmos!'
      });
    }

    const question = questionResult.rows[0];
    const isCorrect = student_answer.toLowerCase().trim() === question.correct_answer.toLowerCase().trim();
    const starsEarned = isCorrect ? question.stars_reward : 0;

    // Generate encouraging feedback
    let feedback = '';
    if (isCorrect) {
      const correctMessages = [
        '🌟 Stellar work! You nailed it!',
        '🚀 Fantastic! You\'re a true space explorer!',
        '⭐ Amazing! The stars align with your answer!',
        '🌌 Brilliant! You\'re navigating space like a pro!',
        '✨ Superb! Your knowledge is out of this world!'
      ];
      feedback = correctMessages[Math.floor(Math.random() * correctMessages.length)];
      if (question.explanation) {
        feedback += ` ${question.explanation}`;
      }
    } else {
      const encouragingMessages = [
        '🛸 Keep exploring! Every astronaut learns from mistakes.',
        '🌠 Not quite, but you\'re on the right trajectory!',
        '🔭 Good effort! Let\'s adjust our course.',
        '🌙 Close! Keep your eyes on the stars!',
        '☄️ Nice try! Even astronauts need practice!'
      ];
      feedback = encouragingMessages[Math.floor(Math.random() * encouragingMessages.length)];
      if (question.explanation) {
        feedback += ` Here's why: ${question.explanation}`;
      }
    }

    // Save the answer
    const answerResult = await db.query(
      'INSERT INTO student_answers (student_id, question_id, mission_id, student_answer, is_correct, stars_earned, feedback) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *',
      [student_id, question_id, mission_id, student_answer, isCorrect, starsEarned, feedback]
    );

    // Update student's total stars if correct
    if (isCorrect) {
      await db.query(
        'UPDATE students SET total_stars = total_stars + $1 WHERE id = $2',
        [starsEarned, student_id]
      );
    }

    res.json({
      success: true,
      data: {
        answer: answerResult.rows[0],
        isCorrect,
        starsEarned,
        feedback
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get student's answer history for a mission
router.get('/student/:studentId/mission/:missionId', async (req, res) => {
  try {
    const { studentId, missionId } = req.params;
    const result = await db.query(
      'SELECT sa.*, q.question_text FROM student_answers sa JOIN questions q ON sa.question_id = q.id WHERE sa.student_id = $1 AND sa.mission_id = $2 ORDER BY sa.answered_at',
      [studentId, missionId]
    );

    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
