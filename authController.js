const bcrypt = require("bcryptjs");
const db = require("../config/db");

const registerStudent = async (req, res) => {

    try {

        const {
            name,
            email,
            password,
            academic_level,
            course,
            learning_preference
        } = req.body;

        // Check required fields
        if (
            !name ||
            !email ||
            !password ||
            !academic_level ||
            !course
        ) {

            return res.status(400).json({
                message: "Please fill all required fields"
            });

        }

        // Check if email already exists
        const checkEmailQuery =
            "SELECT id FROM students WHERE email = ?";

        db.query(
            checkEmailQuery,
            [email],
            async (err, results) => {

                if (err) {

                    console.error(err);

                    return res.status(500).json({
                        message: "Database error"
                    });

                }

                // STOP duplicate registration
                if (results.length > 0) {

                    return res.status(400).json({
                        message:
                            "This email is already registered. Please use another email."
                    });

                }

                // Hash password
                const hashedPassword =
                    await bcrypt.hash(password, 10);

                // Insert new student
                const insertQuery = `
                    INSERT INTO students
                    (
                        name,
                        email,
                        password,
                        academic_level,
                        course,
                        learning_preference
                    )
                    VALUES (?, ?, ?, ?, ?, ?)
                `;

                db.query(
                    insertQuery,
                    [
                        name,
                        email,
                        hashedPassword,
                        academic_level,
                        course,
                        learning_preference || null
                    ],
                    (err, result) => {

                        if (err) {

                            console.error(err);

                            // Handle duplicate email
                            if (err.code === "ER_DUP_ENTRY") {

                                return res.status(400).json({
                                    message:
                                        "This email is already registered."
                                });

                            }

                            return res.status(500).json({
                                message:
                                    "Registration failed"
                            });

                        }

                        return res.status(201).json({

                            message:
                                "Student registered successfully",

                            studentId:
                                result.insertId

                        });

                    }
                );

            }
        );

    } catch (error) {

        console.error(error);

        return res.status(500).json({
            message: "Server error"
        });

    }

};

module.exports = {
    registerStudent
};