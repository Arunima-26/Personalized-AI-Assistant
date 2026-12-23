const db = require("../config/db");

const getStudentById = (req, res) => {

    const studentId = req.params.id;

    const query = `
        SELECT
            id,
            name,
            email,
            academic_level,
            course,
            learning_preference
        FROM students
        WHERE id = ?
    `;

    db.query(query, [studentId], (err, results) => {

        if (err) {
            console.error(err);

            return res.status(500).json({
                message: "Database error"
            });
        }

        if (results.length === 0) {

            return res.status(404).json({
                message: "Student not found"
            });
        }

        res.json(results[0]);
    });
};

module.exports = {
    getStudentById
};