
const express = require("express");
const db = require("../config/db");
const auth = require("../middleware/auth");

const router = express.Router();

// GET STUDENT PROFILE
router.get("/me", auth, async (req, res) => {
    try {
        const [rows] = await db.execute(
            `SELECT id, name, email, academic_level, course,
             learning_preference, response_language
             FROM students WHERE id = ?`,
            [req.student.id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                message: "Student not found"
            });
        }

        res.json(rows[0]);

    } catch (error) {
        console.error("Profile Error:", error.message);

        res.status(500).json({
            message: "Could not fetch profile"
        });
    }
});

// UPDATE STUDENT PROFILE
router.put("/profile", auth, async (req, res) => {
    try {
        const {
            name,
            academic_level,
            course,
            learning_preference,
            response_language
        } = req.body;

        // Validate academic class
        const allowedClasses = Array.from(
            { length: 10 },
            (_, index) => `Class ${index + 1}`
        );

        if (
            academic_level &&
            !allowedClasses.includes(academic_level)
        ) {
            return res.status(400).json({
                message: "Please select a valid class from Class 1 to Class 10"
            });
        }

        await db.execute(
            `UPDATE students
             SET name = ?, academic_level = ?, course = ?,
                 learning_preference = ?, response_language = ?
             WHERE id = ?`,
            [
                name,
                academic_level,
                course,
                learning_preference,
                response_language || "English",
                req.student.id
            ]
        );

        res.json({
            message: "Profile updated successfully"
        });

    } catch (error) {
        console.error("Profile Update Error:", error.message);

        res.status(500).json({
            message: "Profile update failed"
        });
    }
});

// GET AVAILABLE SUBJECTS
router.get("/subjects", auth, async (req, res) => {
    try {
        const [subjects] = await db.execute(
            "SELECT * FROM subjects ORDER BY subject_name"
        );

        res.json(subjects);

    } catch (error) {
        res.status(500).json({
            message: "Could not fetch subjects"
        });
    }
});

// STUDENT DASHBOARD
router.get("/dashboard", auth, async (req, res) => {
    try {
        const [studentRows] = await db.execute(
            `SELECT name, academic_level, course,
             learning_preference
             FROM students WHERE id = ?`,
            [req.student.id]
        );

        const [documentRows] = await db.execute(
            `SELECT COUNT(*) AS total
             FROM learning_documents WHERE student_id = ?`,
            [req.student.id]
        );

        const [chatRows] = await db.execute(
            `SELECT COUNT(*) AS total
             FROM chat_history WHERE student_id = ?`,
            [req.student.id]
        );

        res.json({
            student: studentRows[0],
            totalDocuments: documentRows[0].total,
            totalChats: chatRows[0].total
        });

    } catch (error) {
        console.error("Dashboard Error:", error.message);

        res.status(500).json({
            message: "Dashboard loading failed"
        });
    }
});

module.exports = router;
