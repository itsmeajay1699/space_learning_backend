const express = require('express');
const router = express.Router();
const OpenAI = require('openai');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../db');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// Configure multer for image uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'assignment-' + uniqueSuffix + path.extname(file.originalname));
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
      cb(new Error('Only images are allowed!'));
    }
  }
});

// Analyze assignment image and generate questions
router.post('/analyze-assignment', upload.single('image'), async (req, res) => {
  console.log('📸 Received assignment analysis request');
  console.log('Student ID:', req.body.student_id);
  console.log('Student Name:', req.body.student_name);
  console.log('File received:', req.file ? 'Yes' : 'No');

  try {
    const { student_id, student_name } = req.body;

    if (!req.file) {
      console.error('❌ No file uploaded');
      return res.status(400).json({
        success: false,
        message: 'Houston, we need an image! Please upload your assignment.'
      });
    }

    console.log('✅ File details:', {
      filename: req.file.filename,
      size: req.file.size,
      mimetype: req.file.mimetype,
      path: req.file.path
    });

    if (!student_id || !student_name) {
      return res.status(400).json({
        success: false,
        message: 'We need to know which astronaut is on this mission!'
      });
    }

    const imagePath = req.file.path;
    const imageBuffer = fs.readFileSync(imagePath);
    const base64Image = imageBuffer.toString('base64');

    console.log('🤖 Sending request to OpenAI Vision...');

    // Use OpenAI Vision to analyze the image
    const analysisResponse = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `You are Captain Cosmos, a friendly astronaut helping kids learn math!
          Analyze the assignment image and:
          1. Identify ALL math problems/questions in the image
          2. For EACH problem found, generate 3-5 similar practice questions
          3. Create engaging, space-themed questions appropriate for the difficulty level
          4. Make questions fun and encouraging for children

          Return a JSON response with this structure:
          {
            "subject": "math topic (e.g., Addition, Multiplication, Fractions)",
            "difficulty": "easy/medium/hard",
            "original_problems_count": number,
            "questions": [
              {
                "original_problem": "the problem from the image",
                "practice_questions": [
                  {
                    "question_text": "space-themed question",
                    "question_type": "mcq/true_false/fill_blank",
                    "options": ["A", "B", "C", "D"] or null,
                    "correct_answer": "answer",
                    "explanation": "why this is correct",
                    "stars_reward": 10
                  }
                ]
              }
            ]
          }`
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `Hey Captain Cosmos! I'm ${student_name} and I need help with this assignment. Can you create fun practice questions for me?`
            },
            {
              type: "image_url",
              image_url: {
                url: `data:image/jpeg;base64,${base64Image}`
              }
            }
          ]
        }
      ],
      max_tokens: 4096,
      temperature: 0.7
    });

    const aiResponse = analysisResponse.choices[0].message.content;
    console.log('✅ Received OpenAI response');
    console.log('Response preview:', aiResponse.substring(0, 200) + '...');

    // Parse the JSON response
    let parsedResponse;
    try {
      // Try to extract JSON from the response
      const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        parsedResponse = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error('No JSON found in response');
      }
    } catch (parseError) {
      console.error('❌ Failed to parse AI response:', parseError.message);
      console.error('Raw response:', aiResponse);
      return res.status(500).json({
        success: false,
        message: 'Failed to parse AI response',
        raw_response: aiResponse
      });
    }

    console.log('📝 Creating mission in database...');

    // Create mission in database
    const missionResult = await db.query(
      'INSERT INTO missions (student_id, title, subject, difficulty, image_url, status) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
      [
        student_id,
        `${student_name}'s Space Math Mission`,
        parsedResponse.subject || 'Mathematics',
        parsedResponse.difficulty || 'medium',
        `/uploads/${req.file.filename}`,
        'in_progress'
      ]
    );

    const mission = missionResult.rows[0];
    console.log('✅ Mission created:', mission.id);

    const allQuestions = [];

    console.log('📚 Saving questions to database...');

    // Save all generated questions to database
    for (const problemSet of parsedResponse.questions) {
      for (const question of problemSet.practice_questions) {
        const questionResult = await db.query(
          'INSERT INTO questions (mission_id, question_text, question_type, options, correct_answer, explanation, stars_reward) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *',
          [
            mission.id,
            question.question_text,
            question.question_type,
            JSON.stringify(question.options),
            question.correct_answer,
            question.explanation,
            question.stars_reward || 10
          ]
        );
        allQuestions.push(questionResult.rows[0]);
      }
    }

    console.log(`✅ Saved ${allQuestions.length} questions successfully`);
    console.log('🎉 Sending success response to client');

    res.json({
      success: true,
      data: {
        mission,
        questions: allQuestions,
        analysis: {
          subject: parsedResponse.subject,
          difficulty: parsedResponse.difficulty,
          original_problems_count: parsedResponse.original_problems_count,
          total_practice_questions: allQuestions.length
        }
      },
      message: `🚀 Welcome, ${student_name}! I've analyzed your assignment and created ${allQuestions.length} cosmic challenges for you! Let's start this space adventure!`
    });

  } catch (error) {
    console.error('=== AI Analysis Error ===');
    console.error('Error Type:', error.constructor.name);
    console.error('Error Message:', error.message);
    console.error('Error Stack:', error.stack);
    if (error.response) {
      console.error('OpenAI Response Error:', error.response.data);
    }
    console.error('Student ID:', req.body.student_id);
    console.error('File Info:', req.file ? {
      filename: req.file.filename,
      size: req.file.size,
      mimetype: req.file.mimetype
    } : 'No file');
    console.error('======================');

    res.status(500).json({
      success: false,
      error: error.message,
      message: 'Mission control encountered a problem. Please try again!',
      debug: process.env.NODE_ENV === 'development' ? {
        type: error.constructor.name,
        details: error.message
      } : undefined
    });
  }
});

// Generate hint for a question
router.post('/hint', async (req, res) => {
  try {
    const { question_text, student_name } = req.body;

    if (!question_text) {
      return res.status(400).json({
        success: false,
        message: 'I need to know which question you need help with!'
      });
    }

    const hintResponse = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: "You are Captain Cosmos, a friendly astronaut helping kids learn. Give a helpful hint (not the answer!) in a fun, space-themed way."
        },
        {
          role: "user",
          content: `Hey Captain Cosmos! I'm ${student_name || 'a young astronaut'} and I'm stuck on this question: "${question_text}". Can you give me a hint?`
        }
      ],
      max_tokens: 200,
      temperature: 0.8
    });

    const hint = hintResponse.choices[0].message.content;

    res.json({
      success: true,
      data: { hint },
      message: '💡 Here\'s a cosmic hint to guide you!'
    });

  } catch (error) {
    console.error('Hint Generation Error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Generate encouraging feedback
router.post('/feedback', async (req, res) => {
  try {
    const { student_answer, correct_answer, question_text, is_correct } = req.body;

    const feedbackResponse = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: "You are Captain Cosmos. Give encouraging, space-themed feedback to children. Be supportive and educational."
        },
        {
          role: "user",
          content: `Question: ${question_text}\nStudent's answer: ${student_answer}\nCorrect answer: ${correct_answer}\nWas it correct? ${is_correct ? 'Yes' : 'No'}\n\nGive encouraging feedback!`
        }
      ],
      max_tokens: 150,
      temperature: 0.9
    });

    const feedback = feedbackResponse.choices[0].message.content;

    res.json({
      success: true,
      data: { feedback }
    });

  } catch (error) {
    console.error('Feedback Generation Error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;
