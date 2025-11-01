-- Space Learning App Database Schema

-- Create database
-- Run this command in PostgreSQL: CREATE DATABASE space_learning_db;

-- Users/Students table
CREATE TABLE IF NOT EXISTS students (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    phone_number VARCHAR(15) UNIQUE NOT NULL,
    astronaut_rank VARCHAR(50) DEFAULT 'Space Cadet',
    total_stars INT DEFAULT 0,
    total_missions_completed INT DEFAULT 0,
    avatar_url VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_login TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Missions (Assignments) table
CREATE TABLE IF NOT EXISTS missions (
    id SERIAL PRIMARY KEY,
    student_id INT REFERENCES students(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    subject VARCHAR(50) NOT NULL,
    difficulty VARCHAR(20) DEFAULT 'easy',
    image_url VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP,
    status VARCHAR(20) DEFAULT 'in_progress'
);

-- Questions table
CREATE TABLE IF NOT EXISTS questions (
    id SERIAL PRIMARY KEY,
    mission_id INT REFERENCES missions(id) ON DELETE CASCADE,
    question_text TEXT NOT NULL,
    question_type VARCHAR(20) NOT NULL, -- 'mcq', 'true_false', 'fill_blank', 'puzzle'
    options JSONB, -- For MCQ options
    correct_answer TEXT NOT NULL,
    explanation TEXT,
    stars_reward INT DEFAULT 10,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Student Answers table
CREATE TABLE IF NOT EXISTS student_answers (
    id SERIAL PRIMARY KEY,
    student_id INT REFERENCES students(id) ON DELETE CASCADE,
    question_id INT REFERENCES questions(id) ON DELETE CASCADE,
    mission_id INT REFERENCES missions(id) ON DELETE CASCADE,
    student_answer TEXT NOT NULL,
    is_correct BOOLEAN NOT NULL,
    stars_earned INT DEFAULT 0,
    feedback TEXT,
    answered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Achievements/Badges table
CREATE TABLE IF NOT EXISTS achievements (
    id SERIAL PRIMARY KEY,
    student_id INT REFERENCES students(id) ON DELETE CASCADE,
    badge_name VARCHAR(100) NOT NULL,
    badge_icon VARCHAR(255),
    description TEXT,
    earned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better performance
CREATE INDEX idx_students_phone ON students(phone_number);
CREATE INDEX idx_missions_student ON missions(student_id);
CREATE INDEX idx_questions_mission ON questions(mission_id);
CREATE INDEX idx_answers_student ON student_answers(student_id);
CREATE INDEX idx_achievements_student ON achievements(student_id);

-- Insert sample astronaut ranks
-- Space Cadet (0-50 stars)
-- Rocket Ranger (51-150 stars)
-- Star Navigator (151-300 stars)
-- Galaxy Guardian (301-500 stars)
-- Cosmic Commander (501-1000 stars)
-- Universe Master (1000+ stars)
