
const db = require("../config/db");

// SAVE QUIZ PERFORMANCE
const saveQuizAttempt = async (req, res) => {
    let connection;

    try {
        const { subject, topic, score, total_questions } = req.body;
        const studentId = req.student.id;

        if (
            !subject ||
            !topic ||
            !Number.isInteger(score) ||
            !Number.isInteger(total_questions) ||
            total_questions <= 0 ||
            score < 0 ||
            score > total_questions
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid quiz result details"
            });
        }

        const percentage = Number(
            ((score / total_questions) * 100).toFixed(2)
        );

        connection = await db.getConnection();
        await connection.beginTransaction();

        // Find or create the topic
        const [topicRows] = await connection.execute(
            `SELECT id FROM topics
             WHERE subject = ? AND topic_name = ?
             LIMIT 1`,
            [subject.trim(), topic.trim()]
        );

        let topicId;

        if (topicRows.length > 0) {
            topicId = topicRows[0].id;
        } else {
            const [topicResult] = await connection.execute(
                `INSERT INTO topics (subject, topic_name, difficulty)
                 VALUES (?, ?, ?)`,
                [subject.trim(), topic.trim(), "Not specified"]
            );

            topicId = topicResult.insertId;
        }

        // Save individual quiz attempt
        await connection.execute(
            `INSERT INTO quiz_attempts
             (student_id, subject, topic, score,
              total_questions, percentage)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [
                studentId,
                subject.trim(),
                topic.trim(),
                score,
                total_questions,
                percentage
            ]
        );

        // Update cumulative performance
        const [performanceRows] = await connection.execute(
            `SELECT id, attempts FROM performance
             WHERE student_id = ? AND topic_id = ?
             LIMIT 1`,
            [studentId, topicId]
        );

        if (performanceRows.length > 0) {
            await connection.execute(
                `UPDATE performance
                 SET score = ?, attempts = ?
                 WHERE id = ?`,
                [
                    percentage,
                    performanceRows[0].attempts + 1,
                    performanceRows[0].id
                ]
            );
        } else {
            await connection.execute(
                `INSERT INTO performance
                 (student_id, topic_id, score, attempts)
                 VALUES (?, ?, ?, ?)`,
                [studentId, topicId, percentage, 1]
            );
        }

        await connection.commit();

        return res.status(201).json({
            success: true,
            message: "Quiz performance saved successfully",
            score,
            total_questions,
            percentage
        });

    } catch (error) {
        if (connection) {
            await connection.rollback();
        }

        console.error("Save Quiz Performance Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Could not save quiz performance"
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
};

// GET STUDENT QUIZ HISTORY
const getQuizHistory = async (req, res) => {
    try {
        const [rows] = await db.execute(
            `SELECT id, subject, topic, score,
                    total_questions, percentage, attempted_at
             FROM quiz_attempts
             WHERE student_id = ?
             ORDER BY attempted_at DESC`,
            [req.student.id]
        );

        return res.json({
            success: true,
            attempts: rows
        });

    } catch (error) {
        console.error("Quiz History Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Could not fetch quiz history"
        });
    }
};

module.exports = {
    saveQuizAttempt,
    getQuizHistory
};
