
const express = require("express");
const router = express.Router();

const {
    generateQuiz
} = require("../controllers/quizController");

const {
    saveQuizAttempt,
    getQuizHistory
} = require("../controllers/performanceController");

const auth = require("../middleware/auth");

// Generate quiz
router.post("/generate", generateQuiz);

// Save quiz performance
router.post("/save-result", auth, saveQuizAttempt);

// Get student's quiz history
router.get("/history", auth, getQuizHistory);

module.exports = router;
