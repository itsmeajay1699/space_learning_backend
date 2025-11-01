# Backend API Documentation

## Overview

Node.js/Express backend with PostgreSQL database and OpenAI integration for the Space Learning app.

## Tech Stack

- **Express.js** - Web framework
- **PostgreSQL** - Database
- **OpenAI GPT-4 Vision** - Image analysis
- **Multer** - File upload handling
- **Helmet** - Security
- **CORS** - Cross-origin requests
- **Rate Limiting** - API protection

## Key Features

### 1. Image Analysis with AI

When a student uploads an assignment photo:

1. Image is sent to OpenAI GPT-4 Vision
2. AI identifies all math problems in the image
3. For EACH problem found, AI generates 3-5 similar practice questions
4. Questions are saved to database with:
   - Question text
   - Type (MCQ, true/false, fill-in-blank)
   - Options (for MCQ)
   - Correct answer
   - Explanation
   - Stars reward (usually 10 per question)

### 2. Smart Feedback System

The system provides encouraging feedback:

**Correct Answers:**
- Random positive space-themed message
- Includes explanation if available
- Awards stars

**Incorrect Answers:**
- Supportive, non-discouraging message
- Provides explanation to learn from
- No stars deducted

### 3. Rank System

Automatically updates student rank based on total stars:
- 0-50: Space Cadet 🚀
- 51-150: Rocket Ranger 🛸
- 151-300: Star Navigator ⭐
- 301-500: Galaxy Guardian 🌌
- 501-1000: Cosmic Commander 👨‍🚀
- 1000+: Universe Master 🌟

## Environment Variables

```env
PORT=3000
NODE_ENV=development
DB_HOST=localhost
DB_PORT=5432
DB_NAME=space_learning_db
DB_USER=postgres
DB_PASSWORD=your_password
OPENAI_API_KEY=sk-...
MAX_FILE_SIZE=10485760
UPLOAD_DIR=./uploads
```

## Database Schema

### Students Table
- id (PK)
- name
- astronaut_rank
- total_stars
- total_missions_completed
- avatar_url
- created_at
- last_login

### Missions Table
- id (PK)
- student_id (FK)
- title
- subject
- difficulty
- image_url
- created_at
- completed_at
- status

### Questions Table
- id (PK)
- mission_id (FK)
- question_text
- question_type
- options (JSONB)
- correct_answer
- explanation
- stars_reward
- created_at

### Student Answers Table
- id (PK)
- student_id (FK)
- question_id (FK)
- mission_id (FK)
- student_answer
- is_correct
- stars_earned
- feedback
- answered_at

### Achievements Table
- id (PK)
- student_id (FK)
- badge_name
- badge_icon
- description
- earned_at

## API Response Format

All responses follow this format:

```json
{
  "success": true,
  "data": { ... },
  "message": "Space-themed message"
}
```

Errors:
```json
{
  "success": false,
  "error": "Error description",
  "message": "User-friendly message"
}
```

## OpenAI Integration Details

### Image Analysis Prompt

The system uses a carefully crafted prompt for GPT-4 Vision:

```
You are Captain Cosmos, a friendly astronaut helping kids learn math!
Analyze the assignment image and:
1. Identify ALL math problems/questions in the image
2. For EACH problem found, generate 3-5 similar practice questions
3. Create engaging, space-themed questions appropriate for the difficulty level
4. Make questions fun and encouraging for children
```

### Response Structure

OpenAI returns:
```json
{
  "subject": "Addition",
  "difficulty": "easy",
  "original_problems_count": 3,
  "questions": [
    {
      "original_problem": "5 + 3 = ?",
      "practice_questions": [
        {
          "question_text": "Captain Cosmos found 6 stars and then 4 more. How many stars total?",
          "question_type": "mcq",
          "options": ["8", "9", "10", "11"],
          "correct_answer": "10",
          "explanation": "When you add 6 + 4, you get 10 stars!",
          "stars_reward": 10
        },
        ...
      ]
    },
    ...
  ]
}
```

## Security Features

1. **Rate Limiting**: 100 requests per 15 minutes per IP
2. **Helmet**: Security headers
3. **File Upload Validation**:
   - Max size: 10MB
   - Allowed types: jpg, jpeg, png, gif
4. **Input Validation**: All inputs sanitized
5. **Error Handling**: Sensitive info never exposed

## Testing

### Manual Testing

1. Use `test_api.http` with REST Client extension
2. Or use Postman collection
3. Or curl commands

### Automated Testing

```bash
npm test  # Run test suite
npm run test:watch  # Watch mode
```

## Deployment Considerations

1. **Environment**: Set NODE_ENV=production
2. **Database**: Use connection pooling
3. **File Storage**: Consider S3 for production
4. **API Key**: Rotate OpenAI key regularly
5. **Rate Limiting**: Adjust based on usage
6. **Monitoring**: Add logging service
7. **Backup**: Regular database backups

## Extending the System

### Adding New Question Types

1. Update Question model
2. Add type handler in AI route
3. Update Flutter UI for new type

### Adding New Subjects

1. Extend AI prompt for subject recognition
2. Add subject-specific question templates
3. Update difficulty assessment

### Adding Voice Features

1. Add text-to-speech for questions
2. Add speech-to-text for answers
3. Store audio files in cloud storage

## Performance

- Database queries optimized with indexes
- File uploads processed asynchronously
- OpenAI calls cached when possible
- Connection pooling for database

## Monitoring

Check these regularly:
- OpenAI API usage and costs
- Database size and performance
- Upload folder size
- Error rates in logs
- API response times

---

Built with ❤️ for young learners!
